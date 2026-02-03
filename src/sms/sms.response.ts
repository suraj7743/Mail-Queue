import { SmsStatus } from '@prisma/client';

export type SmsSendQueuedResponse = {
  queued: true;
  messageId: string;
  otpRef: string;
  expiresAt: string; // ISO
};

export type SmsVerifyResponse =
  | { valid: true; reason: 'OK' }
  | {
      valid: false;
      reason: 'EXPIRED' | 'INVALID_OTP' | 'LOCKED' | 'NOT_FOUND';
    };

export type SmsBatchDerivedStatus =
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'EMPTY';

export type SmsBatchCounts = Record<SmsStatus, number>;

export interface SmsBatchStatusResponse {
  found: boolean;

  batchId?: number;
  total?: number;
  done?: number;
  status?: SmsBatchDerivedStatus;

  purpose?: string;
  template?: string;
  createdAt?: Date;

  counts?: SmsBatchCounts;
}
