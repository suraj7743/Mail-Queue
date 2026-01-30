import { Module } from '@nestjs/common';
import { SmsService } from './sms.service';
import { SmsController } from './controllers/sms.controller';
import { SmsOtpStore } from './redis/redis.service';
import { ConfigModule } from '@nestjs/config';
import { QueueModule } from 'src/queue/queue.module';
import { RedisModule } from './redis/redis.module';
import { SmsProcessor } from './processor/sms.processor';
import { SparrowSmsService } from './providers/sparrow-sms.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [ConfigModule, QueueModule, RedisModule, PrismaModule],
  providers: [SmsService, SmsOtpStore, SmsProcessor, SparrowSmsService],
  controllers: [SmsController],
  exports: [SmsService],
})
export class SmsModule {}
