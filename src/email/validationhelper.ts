import { BadRequestException } from '@nestjs/common';
import { TEMPLATE_REQUIREMENTS, TemplateKey } from './template.schema';

export function isEmail(str: string): boolean {
  // simple but reliable email check
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
}

export function parseVariables(maybeJson: any): Record<string, any> {
  if (!maybeJson) return {};
  if (typeof maybeJson === 'string') {
    try {
      return JSON.parse(maybeJson);
    } catch {
      throw new BadRequestException('variables must be a valid JSON string');
    }
  }
  if (typeof maybeJson === 'object') return maybeJson;
  throw new BadRequestException('variables must be an object or JSON string');
}

export function validateTemplatePayload(
  templateName: string,
  vars: Record<string, any>,
  hasInvoice: boolean,
) {
  const rule = TEMPLATE_REQUIREMENTS[templateName as TemplateKey];
  if (!rule) {
    const list = Object.keys(TEMPLATE_REQUIREMENTS).join(', ');
    throw new BadRequestException(`templateName must be one of: ${list}`);
  }

  // required keys present & non-empty
  const missing = (rule.required || []).filter((k) => {
    const v = vars[k];
    return (
      v === undefined ||
      v === null ||
      (typeof v === 'string' && v.trim() === '')
    );
  });
  if (missing.length) {
    throw new BadRequestException(
      `Missing required variables for "${templateName}": ${missing.join(', ')}`,
    );
  }

  // extra shape checks for baato-biling
  if (templateName === 'baato-biling') {
    if (!Array.isArray(vars.apiUsage) || vars.apiUsage.length === 0) {
      throw new BadRequestException(
        'variables.apiUsage must be a non-empty array',
      );
    }
    if (Number.isNaN(Number(vars.totalApiHits))) {
      throw new BadRequestException('variables.totalApiHits must be a number');
    }
  }

  if (rule.needsInvoice && !hasInvoice) {
    throw new BadRequestException(
      `Template "${templateName}" requires an invoice PDF (field: invoice).`,
    );
  }
}
