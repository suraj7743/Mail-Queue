import { OtpPurpose, OtpTemplate } from './dto/sms-otp.dto';
import { SmsTextPurpose, SmsTextTemplate } from './dto/sms-text.dto';

export function renderOtpMessage(input: {
  otp: string;
  purpose: OtpPurpose;
  template: OtpTemplate;
  ttlSeconds: number;
  appName?: string;
}) {
  const app = input.appName ?? 'App';
  const mins = Math.ceil(input.ttlSeconds / 60);

  switch (input.template) {
    case 'LOGIN':
      return `${app}: Login OTP is ${input.otp}. Valid for ${mins} minutes.`;
    case 'PASSWORD_RESET':
      return `${app}: Password reset OTP is ${input.otp}. Valid for ${mins} minutes.`;
    case 'ACCOUNT_UPDATE':
      return `${app}: Account Update OTP is ${input.otp}. Valid for ${mins} minutes.`;
    default:
      return `${app}: Your OTP is ${input.otp}. Valid for ${mins} minutes.`;
  }
}

export function renderTextMessage(input: {
  template?: SmsTextTemplate;
  purpose: SmsTextPurpose;
  fallbackText?: string;
}) {
  if (input.fallbackText && input.fallbackText.trim())
    return input.fallbackText.trim();

  switch (input.template) {
    case 'SYSTEM_ALERT':
      return 'System alert: Please check the app for details.';
    case 'MAINTENANCE_NOTICE':
      return 'Maintenance notice: Service will be temporarily unavailable.';
    case 'ORDER_UPDATE':
      return 'Order update: Please check your order status in the app.';
    case 'PROMOTIONAL':
      return 'Promo: Check out our latest offers!';
    default:
      // if no template and no text, last resort
      return 'Notification from the system.';
  }
}
