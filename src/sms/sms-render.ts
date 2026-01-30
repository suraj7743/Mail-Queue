import { OtpPurpose, OtpTemplate } from './dto/sms-otp.dto';

export function renderOtpMessage(input: {
  otp: string;
  purpose: OtpPurpose;
  template: OtpTemplate;
  ttlSeconds: number;
  appName?: string;
}) {
  const app = input.appName ?? 'App';
  const mins = Math.ceil(input.ttlSeconds / 60);

  return `${app}: Your OTP is ${input.otp}. Valid for ${mins} minutes.`;
}
