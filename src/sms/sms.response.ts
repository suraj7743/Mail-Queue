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
