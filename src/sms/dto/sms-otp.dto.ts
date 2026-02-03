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
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
  @ApiPropertyOptional({
    description: 'OTP length (digits)',
    example: 4,
    minimum: 4,
    maximum: 8,
  })
  @IsOptional()
  @IsInt()
  @Min(4)
  @Max(8)
  length?: number;

  @ApiPropertyOptional({
    description: 'OTP time-to-live in seconds',
    example: 300,
    minimum: 30,
    maximum: 3600,
  })
  @IsOptional()
  @IsInt()
  @Min(30)
  @Max(3600)
  ttlSeconds?: number;
}

export class SendOtpDto {
  @ApiProperty({
    description: 'List of recipients (E.164 phone numbers)',
    type: SmsRecipientDto,
    isArray: true,
    example: [{ to: '+9779817443641' }],
  })
  @ValidateNested({ each: true })
  @IsArray()
  @Type(() => SmsRecipientDto)
  recipients!: SmsRecipientDto[];

  @ApiProperty({
    description: 'Why the OTP is being sent',
    enum: OtpPurpose,
    example: OtpPurpose.LOGIN,
    default: OtpPurpose.DEFAULT,
  })
  @IsNotEmpty()
  @IsEnum(OtpPurpose)
  purpose: OtpPurpose = OtpPurpose.DEFAULT;

  @ApiPropertyOptional({
    description: 'OTP settings (optional). Default: length=4, ttlSeconds=300',
    type: OtpSendConfigDto,
    example: { length: 4, ttlSeconds: 300 },
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => OtpSendConfigDto)
  otp?: OtpSendConfigDto;

  @ApiPropertyOptional({
    description: 'Template to use for the OTP message',
    enum: OtpTemplate,
    example: OtpTemplate.LOGIN,
    default: OtpTemplate.DEFAULT,
  })
  @IsOptional()
  @IsEnum(OtpTemplate)
  template: OtpTemplate = OtpTemplate.DEFAULT;

  @ApiPropertyOptional({
    description: 'Idempotency key to prevent duplicate sends on retries',
    example: 'service-a-login-8f3d2f9b',
  })
  @IsOptional()
  @IsString()
  requestId?: string; // idempotency key (optional)

  @ApiPropertyOptional({
    description: 'Test mode: do not hit provider (if enabled on server)',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  test?: boolean;
}

export class VerifyOtpDto {
  @ApiProperty({
    description: 'OTP reference returned by /sms/otp/send',
    example: 'b7d07f37-1d66-4c3e-86fd-9f1e7055e1a1',
  })
  @IsString()
  @IsNotEmpty()
  otpRef!: string; // uuid returned from /otp/send

  @ApiProperty({
    description: 'OTP digits (4-8 digits)',
    example: '1234',
    pattern: '^\\d{4,8}$',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{4,8}$/, { message: 'otp must be 4-8 digits' })
  otp!: string;
}
