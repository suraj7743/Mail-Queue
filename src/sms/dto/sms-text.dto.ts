import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum SmsTextPurpose {
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  MAINTENANCE_NOTICE = 'MAINTENANCE_NOTICE',
  ORDER_UPDATE = 'ORDER_UPDATE',
  PROMOTIONAL = 'PROMOTIONAL',
  GENERAL = 'GENERAL',
}

export enum SmsTextTemplate {
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  MAINTENANCE_NOTICE = 'MAINTENANCE_NOTICE',
  ORDER_UPDATE = 'ORDER_UPDATE',
  PROMOTIONAL = 'PROMOTIONAL',
  DEFAULT = 'DEFAULT',
}

export class SmsRecipientDto {
  @ApiProperty({
    description: 'Recipient phone number in E.164 format',
    example: '+9779817443641',
  })
  @IsString()
  @IsNotEmpty()
  to!: string;

  @ApiPropertyOptional({
    description: 'Optional custom text (mostly used for text SMS, not OTP)',
    example: 'Hello from Baato',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  text?: string;
}

export class SendTextSmsDto {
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
    enum: SmsTextPurpose,
    example: SmsTextPurpose.GENERAL,
    default: SmsTextPurpose.GENERAL,
  })
  @IsEnum(SmsTextPurpose)
  purpose: SmsTextPurpose = SmsTextPurpose.GENERAL;

  @ApiPropertyOptional({
    description: 'Template to use for the OTP message',
    enum: SmsTextTemplate,
    example: SmsTextTemplate.DEFAULT,
    default: SmsTextTemplate.DEFAULT,
  })
  @IsOptional()
  @IsEnum(SmsTextTemplate)
  template?: SmsTextTemplate = SmsTextTemplate.DEFAULT;

  @ApiPropertyOptional({
    description: 'Optional custom text (mostly used for text SMS, not OTP)',
    example: 'Hello from Baato',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  text?: string;

  @ApiPropertyOptional({
    description: 'Idempotency key to prevent duplicate sends on retries',
    example: 'service-a-login-8f3d2f9b',
  })
  @IsOptional()
  @IsString()
  requestId?: string; // make it optional for idempotency

  @ApiPropertyOptional({
    description: 'Test mode: do not hit provider (if enabled on server)',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  test?: boolean;
}

//need this in service layer

// if (!dto.template && !dto.text) {
//   throw new BadRequestException('Either template or text is required');
// }

// if (dto.template && dto.text) {
//   throw new BadRequestException('Provide either template or text, not both');
// }
