import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export const REDIS = Symbol('REDIS_CLIENT');

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const host = config.get<string>('REDIS_HOST', '127.0.0.1');
        const port = config.get<number>('REDIS_PORT', 6379);

        const r = new Redis({
          host,
          port,
          maxRetriesPerRequest: null,
          enableReadyCheck: false,
        });

        r.on('connect', () => console.log('[redis] connected'));
        r.on('error', (e) => console.error('[redis] error', e));

        return r;
      },
    },
  ],
  exports: [REDIS],
})
export class RedisModule {}
