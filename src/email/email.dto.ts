// src/email/email.dto.ts
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ALLOWED_TEMPLATES, TEMPLATE_REQUIREMENTS } from './template.schema';
import type { TemplateKey } from './template.schema';

@ValidatorConstraint({ name: 'TemplateVarsValidator', async: false })
export class TemplateVarsValidator implements ValidatorConstraintInterface {
  validate(_v: any, args: ValidationArguments): boolean {
    const o = args.object as SendEmailDto;
    const rule = TEMPLATE_REQUIREMENTS[o.templateName as TemplateKey];
    if (!rule) return false;

    const vars = o.variables ?? {};
    return (rule.required ?? []).every(
      (k) =>
        vars[k] !== undefined &&
        vars[k] !== null &&
        String(vars[k]).trim() !== '',
    );
  }

  defaultMessage(args: ValidationArguments): string {
    const o = args.object as SendEmailDto;
    const rule = TEMPLATE_REQUIREMENTS[o.templateName as TemplateKey];
    if (!rule) return `Invalid template name "${o.templateName}".`;
    const vars = o.variables ?? {};
    const missing = (rule.required ?? []).filter(
      (k) =>
        vars[k] === undefined ||
        vars[k] === null ||
        String(vars[k]).trim() === '',
    );
    return `Missing required variables for template "${o.templateName}": ${missing.join(', ')}`;
  }
}

export class SendEmailDto {
  @Transform(({ value }) => String(value ?? '').trim())
  @IsNotEmpty()
  recipientName!: string;

  @Transform(({ value }) =>
    String(value ?? '')
      .trim()
      .toLowerCase(),
  )
  @IsEmail()
  recipientEmail!: string;

  @IsIn(ALLOWED_TEMPLATES as unknown as string[])
  templateName!: TemplateKey;

  // Accepts object or JSON string (multipart case)
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  })
  @IsObject()
  @Validate(TemplateVarsValidator)
  variables?: Record<string, any>;
}
