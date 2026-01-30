import { Inject, Injectable } from '@nestjs/common';

import { REDIS } from 'src/sms/redis/redis.module';
import Redis from 'ioredis';
import { smsRedisKeys } from './redis-key';

export type storedOtp = {
  to: string;
  purpose: string;
  otpHash: string;
  expiresAtMs: number;
};

@Injectable()
export class SmsOtpStore {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}
  async getOtp(clientId: string, otpRef: string): Promise<storedOtp | null> {
    const key = smsRedisKeys.otp(clientId, otpRef);
    const raw = await this.redis.get(key);
    return raw ? JSON.parse(raw) : null;
  }
  async setOtp(
    clientId: string,
    otpRef: string,
    value: storedOtp,
    ttlSeconds: number,
  ) {
    const key = smsRedisKeys.otp(clientId, otpRef);
    await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }
  async deleteOtp(clientId: string, otpRef: string) {
    await this.redis.del(smsRedisKeys.otp(clientId, otpRef));
  }

  async incrAttempts(
    clientId: string,
    otpRef: string,
    ttlSeconds: number,
  ): Promise<number> {
    const key = smsRedisKeys.otpAttempts(clientId, otpRef);
    const n = await this.redis.incr(key);
    if (n === 1) {
      await this.redis.expire(key, ttlSeconds);
    }
    return n;
  }
  async clearAttempts(clientId: string, otpRef: string) {
    await this.redis.del(smsRedisKeys.otpAttempts(clientId, otpRef));
  }

  async isLocked(clientId: string, otpRef: string, purpose: string) {
    const key = smsRedisKeys.otpLock(clientId, otpRef, purpose);
    const valid = await this.redis.get(key);
    return valid !== null;
  }
  async lock(
    clientId: string,
    otpRef: string,
    purpose: string,
    ttlSeconds: number,
  ) {
    const key = smsRedisKeys.otpLock(clientId, otpRef, purpose);
    await this.redis.set(key, '1', 'EX', ttlSeconds);
  }
  async allowSend(
    clientId: string,
    to: string,
    purpose: string,
    max: number,
    windowSeconds: number,
  ) {
    const key = smsRedisKeys.rateSend(clientId, to, purpose);
    const n = await this.redis.incr(key);
    if (n === 1) await this.redis.expire(key, windowSeconds);
    return n <= max;
  }
}
