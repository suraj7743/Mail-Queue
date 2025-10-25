import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule,
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? '127.0.0.1',
        port: Number(process.env.REDIS_PORT ?? 6379),
        // BullMQ needs these two:
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      },
    }),
    BullModule.registerQueue({
      name: 'email_queue',
    }),
  ],
  exports: [BullModule],
})
export class QueueModule {}
