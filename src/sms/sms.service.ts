import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { OtpPurpose, SendOtpDto, VerifyOtpDto } from './dto/sms-otp.dto';
import { randomUUID, createHash, createHmac, timingSafeEqual } from 'crypto';
import { SmsOtpStore } from './redis/redis.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { SendTextSmsDto } from './dto/sms-text.dto';

import { SmsBatchDerivedStatus, SmsBatchStatusResponse } from './sms.response';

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

  private getAllowedClientIds() {
    const raw = this.config.get<string>('SMS_CLIENT_ID') ?? '';
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  private deriveApiKey(clientId: string) {
    const secret = this.config.get<string>('SMS_MASTER_SECRET');
    if (!secret) throw new Error('SMS_MASTER_SECRET missing');

    const mac = createHmac('sha256', secret).update(clientId).digest(); // Buffer
    // base64url (stable, header-safe)
    return mac
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  verifyClientId(apiKey: string, clientId: string) {
    const cid = (clientId ?? '').trim();
    if (!cid) throw new ForbiddenException('Missing x-client-id');

    const allowed = this.getAllowedClientIds();
    if (!allowed.includes(cid)) {
      throw new ForbiddenException('Invalid x-client-id');
    }

    if (!apiKey) throw new UnauthorizedException('Missing x-api-key');

    const expected = this.deriveApiKey(cid);

    // constant-time compare
    const a = Buffer.from(apiKey);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid x-api-key');
    }

    return cid;
  }

  async sendOtp(clientId: string, body: SendOtpDto) {
    if (!body.recipients?.length) {
      throw new BadRequestException('receipents is required');
    }
    const otpLength = body.otp?.length ?? 4;
    const ttlSeconds = body.otp?.ttlSeconds ?? 300; // default 5 min expiry time
    const isBulk = body.recipients?.length > 1 ? true : false;

    let batchId: number | null = null;

    if (isBulk) {
      const batch = await this.prisma.smsBatch.create({
        data: {
          clientId,
          kind: 'OTP',
          purpose: body.purpose,
          template: body.template,
          requestId: body.requestId ?? null,
          totalRecipients: body.recipients.length,
        },
      });
      batchId = batch.id;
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
      const expiresAtMs = Date.now() + ttlSeconds * 1000;
      const message = await this.prisma.smsMessage.create({
        data: {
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
      const messageId = message.id;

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

  async sendText(clientId: string, dto: SendTextSmsDto) {
    if (!dto.recipients?.length) {
      throw new BadRequestException('recipients is required');
    }

    // template XOR text rule
    // if (dto.text && !dto.template) {
    //   throw new BadRequestException('Either template or text is required');
    // }
    // if (dto.template && dto.text) {
    //   throw new BadRequestException(
    //     'Provide either template or text, not both',
    //   );
    // }
    const isBulk = dto.recipients.length > 1;
    let batchId: number | null = null;

    if (isBulk) {
      const batch = await this.prisma.smsBatch.create({
        data: {
          clientId,
          kind: 'TEXT',
          purpose: dto.purpose,
          template: dto.template ?? null,
          requestId: dto.requestId ?? null,
          totalRecipients: dto.recipients.length,
        },
      });
      batchId = batch.id;
    }

    const results: any[] = [];

    for (const r of dto.recipients) {
      const to = this.normalizePhone(r.to);

      // final message decision:
      // - if dto.text exists, it is the base message
      // - allow per-recipient override r.text if present
      const text = (r.text ?? dto.text ?? '').trim();

      const message = await this.prisma.smsMessage.create({
        data: {
          batchId: batchId ?? null,
          clientId,
          toPhone: to,
          kind: 'TEXT',
          purpose: dto.purpose,
          template: dto.template ?? null,
          requestId: dto.requestId ? `${dto.requestId}:${to}` : null,
          status: 'QUEUED',
          provider: 'SPARROW',
          queuedAt: new Date(),
          textPreview: text ? text.slice(0, 120) : `[template:${dto.template}]`,
          meta: { test: !!dto.test },
        },
      });
      const messageId = message.id;

      await this.myQueue.add(
        'send_text',
        {
          clientId,
          batchId,
          messageId,
          to,
          purpose: dto.purpose,
          template: dto.template,
          text, // may be empty when template-based
          test: !!dto.test,
        },
        { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
      );

      results.push({ to, messageId });
    }

    return isBulk
      ? { queued: true, batchId, total: results.length, results }
      : { queued: true, ...results[0] };
  }

  async getFailedJobsOfQueue() {
    const jobs = await this.myQueue.getJobs(['failed'], 0, 10);
    console.log(jobs);
    return jobs.map((j) => ({
      id: j.id,
      name: j.name,
      failedReason: j.failedReason,
      stacktrace: j.stacktrace,
      data: j.data,
      timestamp: j.timestamp,
    }));
  }
  async getStatusCountsOfQueue() {
    const counts = await this.myQueue.getJobCounts();
    return counts;
  }

  async verifyOtp(clientId: string, dto: VerifyOtpDto) {
    const otpRef = dto.otpRef;
    const otp = dto.otp;

    const stored = await this.otpStore.getOtp(clientId, otpRef);
    if (!stored) {
      return { valid: false, reason: 'NOT_FOUND' };
    }
    // expiry check
    const now = Date.now();
    if (now > stored.expiresAtMs) {
      // cleanup
      await this.otpStore.deleteOtp(clientId, otpRef);
      await this.otpStore.clearAttempts(clientId, otpRef);
      return { valid: false, reason: 'EXPIRED' };
    }

    // remaining TTL for attempts/lock keys
    const remainingSeconds = Math.max(
      1,
      Math.ceil((stored.expiresAtMs - now) / 1000),
    );

    // lock check
    const locked = await this.otpStore.isLocked(
      clientId,
      otpRef,
      stored.purpose,
    );
    if (locked) {
      return { valid: false, reason: 'LOCKED' };
    }

    // hash compare (constant-time)
    const computed = this.hashOtp(otp);
    const ok =
      computed.length === stored.otpHash.length &&
      timingSafeEqual(Buffer.from(computed), Buffer.from(stored.otpHash));

    if (!ok) {
      const attempts = await this.otpStore.incrAttempts(
        clientId,
        otpRef,
        remainingSeconds,
      );

      const maxAttempts =
        this.config.get<number>('SMS_DEFAULT_MAX_VERIFY_ATTEMPTS') ?? 5;
      if (attempts >= maxAttempts) {
        await this.otpStore.lock(
          clientId,
          otpRef,
          stored.purpose,
          remainingSeconds,
        );
        return { valid: false, reason: 'TOO_MANY_ATTEMPTS' };
      }

      return {
        valid: false,
        reason: 'INVALID_OTP',
        attemptsLeft: maxAttempts - attempts,
      };
    }

    // success: consume OTP
    await this.otpStore.deleteOtp(clientId, otpRef);
    await this.otpStore.clearAttempts(clientId, otpRef);

    return { valid: true, reason: 'OK' };
  }
  async getMessageStatus(clientId: string, messageId: number) {
    const msg = await this.prisma.smsMessage.findFirst({
      where: { id: messageId, clientId },
      select: {
        id: true,
        batchId: true,
        toPhone: true,
        kind: true,
        purpose: true,
        template: true,
        status: true,
        queuedAt: true,
        sentAt: true,
        failedAt: true,
        errorMessage: true,
        createdAt: true,
      },
    });

    if (!msg) return { found: false };

    return {
      found: true,
      messageId: msg.id,
      batchId: msg.batchId,
      to: msg.toPhone,
      kind: msg.kind,
      purpose: msg.purpose,
      template: msg.template,
      status: msg.status,
      createdAt: msg.createdAt,
      queuedAt: msg.queuedAt,
      sentAt: msg.sentAt,
      failedAt: msg.failedAt,
      errorMessage: msg.errorMessage,
    };
  }
  async getBatchStatus(
    clientId: string,
    batchId: number,
  ): Promise<SmsBatchStatusResponse> {
    const batch = await this.prisma.smsBatch.findFirst({
      where: { id: batchId, clientId },
      select: {
        id: true,
        totalRecipients: true,
        createdAt: true,
        purpose: true,
        template: true,
      },
    });
    if (!batch) return { found: false };
    const grouped = await this.prisma.smsMessage.groupBy({
      by: ['status'],
      where: { clientId, batchId },
      _count: { status: true },
    });
    const counts = { QUEUED: 0, SENDING: 0, SENT: 0, FAILED: 0, SUCCESS: 0 };
    for (const g of grouped) counts[g.status] = g._count.status;

    const done = counts.SENT + counts.FAILED + counts.SUCCESS;
    const total = batch.totalRecipients;

    let status: SmsBatchDerivedStatus = 'RUNNING';
    if (total <= 0) status = 'EMPTY';
    else if (done >= total) status = counts.SENT > 0 ? 'COMPLETED' : 'FAILED';

    return {
      found: true,
      batchId: batch.id,
      total,
      done,
      status,
      purpose: batch.purpose,
      template: batch.template ?? undefined,
      createdAt: batch.createdAt,
      counts,
    };
  }
  async markMessageSuccess(clientId: string, messageId: number) {
    // Fetch minimal info for proper reasoning / response
    const msg = await this.prisma.smsMessage.findFirst({
      where: { id: messageId, clientId },
      select: { id: true, kind: true, status: true },
    });

    if (!msg) return { found: false as const };

    if (msg.kind === 'TEXT') {
      return {
        found: true as const,
        ignored: true as const,
        reason: 'TEXT_MESSAGE' as const,
      };
    }

    if (msg.status !== 'SENT') {
      return {
        found: true as const,
        updated: false as const,
        status: msg.status,
        reason: 'ONLY_SENT_CAN_BECOME_SUCCESS' as const,
      };
    }

    const res = await this.prisma.smsMessage.updateMany({
      where: { id: messageId, clientId, status: 'SENT' },
      data: {
        status: 'SUCCESS',

        failedAt: null,
        errorMessage: null,
      },
    });

    // If 0 updated, someone else changed status between read and write
    if (res.count === 0) {
      const latest = await this.prisma.smsMessage.findFirst({
        where: { id: messageId, clientId },
        select: { status: true },
      });
      return {
        found: true as const,
        updated: false as const,
        status: latest?.status,
        reason: 'STATUS_CHANGED_CONCURRENTLY' as const,
      };
    }

    return { found: true as const, updated: true as const, messageId };
  }
  async markBatchSuccess(clientId: string, batchId: number) {
    const batch = await this.prisma.smsBatch.findFirst({
      where: { id: batchId, clientId },
      select: { id: true, kind: true },
    });

    if (!batch) return { found: false };

    if (batch.kind === 'OTP') {
      return { found: true, ignored: true, reason: 'OTP_KIND' };
    }

    const res = await this.prisma.smsMessage.updateMany({
      where: { batchId, clientId, kind: 'TEXT', status: { not: 'SENT' } },
      data: {
        status: 'SUCCESS',
        sentAt: new Date(),
        failedAt: null,
        errorMessage: null,
      },
    });

    return { found: true, updatedCount: res.count };
  }
}
