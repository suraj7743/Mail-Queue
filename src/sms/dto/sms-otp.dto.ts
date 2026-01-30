import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  Matches,
  ValidateNested,
  IsEnum,
  IsBoolean,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SmsRecipientDto } from './sms-text.dto';

export enum OtpPurpose {
  USER_REGISTRATION = 'USER_REGISTRATION',
  LOGIN = 'LOGIN',
  PASSWORD_RESET = 'PASSWORD_RESET',
  TRANSACTION_CONFIRMATION = 'TRANSACTION_CONFIRMATION',
  ACCOUNT_UPDATE = 'ACCOUNT_UPDATE',
  NEW_DEVICE_RECOGNITION = 'NEW_DEVICE_RECOGNITION',
  DELIVERY_VERIFICATION = 'DELIVERY_VERIFICATION',
  OTHERS = 'OTHERS',
  DEFAULT = 'DEFAULT',
}
export enum OtpTemplate {
  USER_REGISTRATION = 'USER_REGISTRATION',
  LOGIN = 'LOGIN',
  PASSWORD_RESET = 'PASSWORD_RESET',
  TRANSACTION_CONFIRMATION = 'TRANSACTION_CONFIRMATION',
  ACCOUNT_UPDATE = 'ACCOUNT_UPDATE',
  NEW_DEVICE_RECOGNITION = 'NEW_DEVICE_RECOGNITION',
  DELIVERY_VERIFICATION = 'DELIVERY_VERIFICATION',
  OTHERS = 'OTHERS',
  DEFAULT = 'DEFAULT',
}

export class OtpSendConfigDto {
  @IsOptional()
  @IsInt()
  @Min(4)
  @Max(8)
  length?: number;

  @IsOptional()
  @IsInt()
  @Min(30)
  @Max(3600)
  ttlSeconds?: number;
}

export class SendOtpDto {
  @ValidateNested({ each: true })
  @IsArray()
  @Type(() => SmsRecipientDto)
  recipients!: SmsRecipientDto[];

  @IsNotEmpty()
  @IsEnum(OtpPurpose)
  purpose: OtpPurpose = OtpPurpose.DEFAULT;

  @IsOptional()
  @ValidateNested()
  @Type(() => OtpSendConfigDto)
  otp?: OtpSendConfigDto;

  @IsOptional()
  @IsEnum(OtpTemplate)
  template: OtpTemplate = OtpTemplate.DEFAULT;

  @IsOptional()
  @IsString()
  requestId?: string; // idempotency key (optional)

  @IsOptional()
  @IsBoolean()
  test?: boolean;
}

export class VerifyOtpDto {
  @IsString()
  @IsNotEmpty()
  otpRef!: string; // uuid returned from /otp/send

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{4,8}$/, { message: 'otp must be 4-8 digits' })
  otp!: string;
}
