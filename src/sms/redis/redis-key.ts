export const smsRedisKeys = {
  otp: (clientId: string, otpRef: string) => `otp:${clientId}:${otpRef}`,
  otpAttempts: (clientId: string, otpRef: string) =>
    `otp_attempts:${clientId}:${otpRef}`,
  otpLock: (clientId: string, to: string, purpose: string) =>
    `otp_lock:${clientId}:${to}:${purpose}`,
  rateSend: (clientId: string, to: string, purpose: string) =>
    `rl:send:${clientId}:${to}:${purpose}`,
  idem: (clientId: string, requestId: string) =>
    `idem:${clientId}:${requestId}`,
};
