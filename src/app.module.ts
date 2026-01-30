import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { EmailModule } from './email/email.module';
import { SmsModule } from './sms/sms.module';
import { RedisModule } from './sms/redis/redis.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),
        GMAIL_USER: Joi.string().email().required(),
        GOOGLE_CLIENT_ID: Joi.string().required(),
        GOOGLE_CLIENT_SECRET: Joi.string().required(),
        GOOGLE_REFRESH_TOKEN: Joi.string().required(),

        SENDER_NAME: Joi.string().default('Baato'),
        REDIS_HOST: Joi.string().default('127.0.0.1'),
        REDIS_PORT: Joi.number().default(6379),
        SPARROW_TOKEN: Joi.string().required().allow(''), // Required to exist in .env, but can be empty
        SPARROW_FROM: Joi.string().optional().allow('', null).default(''), // Best for optional env vars

        SMS_TEST_CLIENTS: Joi.string().optional().allow('', null),
        SMS_TEST_NUMBERS: Joi.string().optional().allow('', null),
        SMS_TEST_MODE: Joi.boolean().default(false),

        SMS_DEFAULT_OTP_LENGTH: Joi.string().optional().default(6),
        SMS_DEFAULT_OTP_TTL_SECONDS: Joi.string().optional().default(300),
        SMS_DEFAULT_MAX_VERIFY_ATTEMPTS: Joi.string().optional().default(5),
        SMS_DEFAULT_LOCKOUT_SECONDS: Joi.string().optional().default(600),
        SMS_CLIENT_ID: Joi.string(),
        SMS_X_API_KEY: Joi.string(),
        SMS_API_URL: Joi.string().uri().required(),
        SMS_API_TOKEN: Joi.string().required(),
        SMS_FROM_IDENTIFIER: Joi.string().required(),
      }),
    }),
    PrismaModule,
    EmailModule,
    SmsModule,
    RedisModule,
  ],
  controllers: [],
})
export class AppModule {}
