// src/email/template.schema.ts
export type TemplateRule = {
  required: string[];
  needsInvoice?: boolean; // if true, /send-with-invoice must include a PDF under `invoice`
};

export const TEMPLATE_REQUIREMENTS: Record<string, TemplateRule> = {
  // === Core onboarding / auth ===
  'baato-welcome': {
    required: ['firstName', 'ctaUrl', 'ctaText'],
  },
  'baato-verify': {
    required: ['firstName', 'verifyUrl'],
  },
  'baato-onboarding': {
    required: [
      'firstName',
      'brand',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },

  // === Product guide / trust ===
  'baato-api-guide': {
    required: [
      'firstName',
      'dashboardUrl',
      'docsUrl',
      'webAppUrl',
      'mobileAppUrl',
    ],
  },
  'baato-trust': {
    required: ['firstName', 'ctaUrl'],
  },

  // === Billing ===
  // Use this template with the /send-with-invoice endpoint.
  // Adjust the required keys if your actual MJML/Handlebars expects different names.
  'baato-billing': {
    required: ['firstName', 'billingMonth', 'billingYear', 'dueDate'],
    needsInvoice: true,
  },
  // Backward-compat for earlier typo so existing callers won’t 400
  'baato-biling': {
    required: ['firstName', 'billingMonth', 'billingYear', 'dueDate'],
    needsInvoice: true,
  },

  // Non-invoice reminder
  'baato-payment-reminder': {
    required: ['firstName', 'billingMonth', 'billingYear', 'ctaUrl'],
  },

  // === Contributions / Thanks ===
  'baato-thanks-report': {
    required: [
      'firstName',
      'brand',
      'pointsEarned',
      'reportType',
      'reportLocation',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },
  'baato-thanks-place': {
    required: [
      'firstName',
      'brand',
      'placeName',
      'placeCategory',
      'placeLocation',
      'placeUrl',
      'pointsEarned',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },
  'baato-thanks-first-contribution': {
    required: [
      'firstName',
      'brand',
      'contributionType',
      'contributionDetail',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },

  // === Milestones ===
  'baato-milestone-25': {
    required: [
      'firstName',
      'brand',
      'contributionsCount',
      'showBadge',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },
  'baato-milestone-50': {
    required: [
      'firstName',
      'brand',
      'contributionsCount',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },
  'baato-milestone-75': {
    required: [
      'firstName',
      'brand',
      'contributionsCount',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },
  'baato-milestone-100': {
    required: [
      'firstName',
      'brand',
      'contributionsCount',
      'ctaUrl',
      'ctaText',
      'supportEmail',
      'year',
    ],
  },

  // === (Optional) keep this if you actually have a template named offer ===
  'baato-offer': {
    required: ['firstName'],
  },
} as const;

export type TemplateKey = keyof typeof TEMPLATE_REQUIREMENTS;
export const ALLOWED_TEMPLATES = Object.keys(
  TEMPLATE_REQUIREMENTS,
) as TemplateKey[];
