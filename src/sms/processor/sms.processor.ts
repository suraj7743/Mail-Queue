import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { SparrowSmsService } from '../providers/sparrow-sms.service';
import { renderOtpMessage, renderTextMessage } from '../sms-render';
import { PrismaService } from 'src/prisma/prisma.service';

@Processor('sms_queue', {
  concurrency: 5,
  limiter: { max: 60, duration: 60_000 }, // tune if needed
})
export class SmsProcessor extends WorkerHost {
  constructor(
    private readonly sparrow: SparrowSmsService,
    private prisma: PrismaService,
  ) {
    super();
    console.log('[sms-worker] processor booted');
  }
  async processText(job: Job) {
    const { messageId, to, template, purpose, text, test, clientId } =
      job.data as any;

    await this.prisma.smsMessage.update({
      where: { id: messageId },
      data: { status: 'SENDING' },
    });

    try {
      const msg = renderTextMessage({
        template,
        purpose,
        fallbackText: text,
      });

      if (test) {
        console.log('[sms:test] would send text to', to, msg);

        await this.prisma.smsMessage.update({
          where: { id: messageId },
          data: {
            status: 'SENT',
            sentAt: new Date(),
            providerResponse: { mode: 'TEST' },
          },
        });

        return { ok: true, mode: 'TEST' };
      }

      const res = await this.sparrow.sendSms({ toE164: to, message: msg });

      await this.prisma.smsMessage.update({
        where: { id: messageId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          providerResponse: res,
        },
      });

      return res;
    } catch (e: any) {
      await this.prisma.smsMessage.update({
        where: { id: messageId },
        data: {
          status: 'FAILED',
          failedAt: new Date(),
          errorMessage: String(e?.message ?? e),
        },
      });
      throw e;
    }
  }

  async processOtp(job: Job) {
    if (job.name !== 'send_otp') {
      return;
    }

    const {
      clientId,
      to,
      otp,
      purpose,
      template,
      ttlSeconds,
      test,
      messageId,
      otpRef,
      batchId,
    } = job.data as any;

    await this.prisma.smsMessage.update({
      where: { id: messageId },
      data: { status: 'SENDING' },
    });

    // In test mode, skip actual provider call to avoid cost

    try {
      const msg = renderOtpMessage({
        otp,
        purpose,
        template,
        ttlSeconds: ttlSeconds ?? 300,
        appName: clientId,
      });

      if (test) {
        await this.prisma.smsMessage.update({
          where: { id: messageId },
          data: {
            status: 'SENT',
            sentAt: new Date(),
            providerResponse: { mode: 'TEST' },
          },
        });
        return { ok: true, mode: 'TEST', to };
      }

      const res = await this.sparrow.sendSms({ toE164: to, message: msg });
      await this.prisma.smsMessage.update({
        where: { id: messageId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          providerResponse: res,
        },
      });

      // Later: update Redis message status here (SENT/FAILED) using a MessageStore

      return res;
    } catch (e: any) {
      await this.prisma.smsMessage.update({
        where: { id: messageId },
        data: {
          status: 'FAILED',
          failedAt: new Date(),
          errorMessage: String(e?.message ?? e),
        },
      });
      throw e;
    }
  }
  async process(job: Job) {
    if (job.name === 'send_otp') {
      return this.processOtp(job);
    }
    if (job.name === 'send_text') {
      return this.processText(job);
    }
    return;
  }
}
