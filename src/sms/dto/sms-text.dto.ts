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
  @IsString()
  @IsNotEmpty()
  to!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  text?: string;
}

export class SendTextSmsDto {
  @ValidateNested({ each: true })
  @IsArray()
  @Type(() => SmsRecipientDto)
  recipients!: SmsRecipientDto[];

  @IsEnum(SmsTextPurpose)
  purpose: SmsTextPurpose = SmsTextPurpose.GENERAL;

  @IsOptional()
  @IsEnum(SmsTextTemplate)
  template?: SmsTextTemplate = SmsTextTemplate.DEFAULT;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  text?: string;

  @IsOptional()
  @IsString()
  requestId?: string; // make it optional for idempotency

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
