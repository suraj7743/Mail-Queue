import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { OtpPurpose, SendOtpDto } from './dto/sms-otp.dto';
import { randomUUID, createHash } from 'crypto';
import { SmsOtpStore } from './redis/redis.service';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class SmsService {
  constructor(
    @InjectQueue('sms_queue') private myQueue: Queue,
    private config: ConfigService,
    private otpStore: SmsOtpStore,
    private prisma: PrismaService,
  ) {}
  private normalizePhone(to: string) {
    const s = String(to ?? '').trim();
    if (!s) throw new BadRequestException('recipient.to is required');
    if (!/^\+?\d{10,15}$/.test(s))
      throw new BadRequestException(`Invalid phone: ${to}`);
    return s.startsWith('+') ? s : `+${s}`;
  }
  private generateOtp(length: number) {
    let out = '';
    for (let i = 0; i < length; i++) out += Math.floor(Math.random() * 10);
    return out;
  }
  private hashOtp(otp: string) {
    return createHash('sha256').update(otp).digest('hex');
  }

  verifyClientId(apiKey: string, clientId: string) {
    const expected_x_api_key = this.config.get<string>('SMS_X_API_KEY');
    if (!apiKey || apiKey !== expected_x_api_key) {
      throw new UnauthorizedException('Invalid x-api-key');
    }
    const raw_client_id = this.config.get<string>('SMS_CLIENT_ID') ?? '';
    const allowed = raw_client_id
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!clientId || !allowed.includes(clientId)) {
      throw new ForbiddenException('Invalid x-client-id');
    }
    return clientId;
  }

  async sendOtp(clientId: string, body: SendOtpDto) {
    if (!body.recipients?.length) {
      throw new BadRequestException('receipents is required');
    }
    const otpLength = body.otp?.length ?? 4;
    const ttlSeconds = body.otp?.ttlSeconds ?? 300; // default 5 min expiry time
    const isBulk = body.recipients?.length > 1 ? true : false;
    const batchId = isBulk ? randomUUID() : undefined;

    if (batchId) {
      await this.prisma.smsBatch.create({
        data: {
          id: batchId,
          clientId,
          kind: 'OTP',
          purpose: body.purpose,
          template: body.template,
          requestId: body.requestId ?? null,
          totalRecipients: body.recipients.length,
        },
      });
    }
    const results: any[] = [];

    const maxPerWindow = this.config.get<number>('SMS_MAX_WINDOW') ?? 3;
    const windowSeconds = 10 * 60; // per 10 minutes

    for (const r of body.recipients) {
      const to = this.normalizePhone(r.to);

      const allowed = await this.otpStore.allowSend(
        clientId,
        to,
        body.purpose,
        maxPerWindow,
        windowSeconds,
      );
      if (!allowed) {
        results.push({
          to,
          queued: false,
          reason: 'RATE_LIMITED',
        });
        continue; //continue sending if there more receipents in the bulk
      }
      const otp = this.generateOtp(otpLength);
      const otpRef = randomUUID();
      const messageId = randomUUID();
      const expiresAtMs = Date.now() + ttlSeconds * 1000;
      await this.prisma.smsMessage.create({
        data: {
          id: messageId,
          batchId: batchId ?? null,
          clientId,
          toPhone: to,
          kind: 'OTP',
          purpose: body.purpose,
          template: body.template ?? null,
          requestId: body.requestId ? `${body.requestId}:${to}` : null, // optional
          status: 'QUEUED',
          provider: 'SPARROW',
          otpRef,
          expiresAt: new Date(expiresAtMs),
          queuedAt: new Date(),
          textPreview: body.test ? `[TEST] OTP to ${to}` : `OTP to ${to}`, // optional
          meta: {
            test: !!body.test,
            otpLength,
            ttlSeconds,
          },
        },
      });

      //perform redis set for each id in the for loop either for one or for in bulk
      await this.otpStore.setOtp(
        clientId,
        otpRef,
        {
          to,
          purpose: body.purpose,
          otpHash: this.hashOtp(otp),
          expiresAtMs,
        },
        ttlSeconds,
      );
      //and add each jog in the queue jobs

      await this.myQueue.add(
        'send_otp',
        {
          clientId,
          batchId,
          messageId,
          otpRef,
          to,
          purpose: body.purpose,
          template: body.template,
          otp,
          text: r.text ?? '',
          test: !!body.test,
        },
        { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
      );
      const row: any = {
        to,
        messageId,
        otpRef,
        expiresAt: new Date(expiresAtMs).toISOString(),
      };
      if (body.test) {
        row.testOtp = otp;
      }
      results.push(row);
    }
    return isBulk
      ? { queued: true, batchId, total: results.length, results }
      : { queued: true, ...results[0] };
  }

  async getMessageStatus(clientId: string, messageId: string) {
    const msg = await this.prisma.smsMessage.findFirst({
      where: { id: messageId, clientId },
    });
    if (!msg) return { found: false };
    return {
      found: true,
      messageId: msg.id,
      status: msg.status,
      to: msg.toPhone,
      createdAt: msg.createdAt,
      sentAt: msg.sentAt,
      failedAt: msg.failedAt,
      errorMessage: msg.errorMessage,
    };
  }
  async getFailedJobs() {
    const jobs = await this.myQueue.getJobs(['failed'], 0, 10);
    return jobs.map((j) => ({
      id: j.id,
      name: j.name,
      failedReason: j.failedReason,
      stacktrace: j.stacktrace,
      data: j.data,
      timestamp: j.timestamp,
    }));
  }
  async getStatusCount() {
    const counts = await this.myQueue.getJobCounts();
    return counts;
  }
}
//later on single unique api-key per client id using my master key from the env

// private getAllowedClientIds() {
//   const raw = this.config.get<string>('SMS_CLIENT_ID') ?? '';
//   return raw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
// }

// private deriveApiKey(clientId: string) {
//   const secret = this.config.get<string>('SMS_MASTER_SECRET');
//   if (!secret) throw new Error('SMS_MASTER_SECRET missing');

//   const mac = createHmac('sha256', secret).update(clientId).digest(); // Buffer
//   // base64url
//   return mac.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
// }

// verifyClient(apiKey: string, clientId: string) {
//   const cid = (clientId ?? '').trim().toLowerCase();
//   if (!cid) throw new ForbiddenException('Missing x-client-id');

//   const allowed = this.getAllowedClientIds();
//   if (!allowed.includes(cid)) throw new ForbiddenException('Invalid x-client-id');

//   const expected = this.deriveApiKey(cid);
//   if (!apiKey) throw new UnauthorizedException('Missing x-api-key');

//   const a = Buffer.from(apiKey);
//   const b = Buffer.from(expected);

//   // avoid timing attacks and length mismatch issues
//   if (a.length !== b.length || !timingSafeEqual(a, b)) {
//     throw new UnauthorizedException('Invalid x-api-key');
//   }

//   return cid;
// }
