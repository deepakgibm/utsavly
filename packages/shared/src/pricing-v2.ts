export type PricingBillingType = 'FREE' | 'ONE_TIME' | 'ANNUAL';

export type AddonType =
  | 'HOUSEHOLDS'
  | 'STORAGE_MB'
  | 'COLLABORATORS'
  | 'EVENTS'
  | 'CUSTOM_DOMAIN'
  | 'DESIGN_PACK'
  | 'SAVE_THE_DATE';

export interface VersionedPricingPlanSeed {
  code: string;
  basePlanCode: 'FREE' | 'SINGLE_EVENT_PASS' | 'PREMIUM_ANNUAL' | 'PROFESSIONAL_ANNUAL';
  version: number;
  tier: 'FREE' | 'PREMIUM' | 'PROFESSIONAL';
  displayName: string;
  subtitle: string;
  description: string;
  priceInr: number;
  billingType: PricingBillingType;
  billingLabel: string;
  validityDays: number | null;
  validityMonths: number | null;
  maxActiveEvents: number;
  maxHouseholdsPerEvent: number;
  maxCollaborators: number;
  maxMediaStorageMb: number;
  allowPremiumThemes: boolean;
  allowCustomSlug: boolean;
  allowAdvancedReports: boolean;
  allowCustomBranding: boolean;
  allowSaveTheDate: boolean;
  isRecommended: boolean;
  isGrandfathered: boolean;
  isPublic: boolean;
  isActive: boolean;
  ctaLabel: string;
  features: string[];
  sortOrder: number;
}

export interface PricingAddonSeed {
  code: string;
  displayName: string;
  description: string;
  priceInr: number;
  addonType: AddonType;
  grantAmount: number;
  applicablePlans: string[];
  validityDays: number | null;
  isActive: boolean;
  sortOrder: number;
}

export const VERSIONED_PRICING_PLANS: VersionedPricingPlanSeed[] = [
  {
    code: 'free_v1',
    basePlanCode: 'FREE',
    version: 1,
    tier: 'FREE',
    displayName: 'Free',
    subtitle: 'Forever free',
    description: 'Ideal for trying Utsavly and small celebrations.',
    priceInr: 0,
    billingType: 'FREE',
    billingLabel: 'Forever Free',
    validityDays: null,
    validityMonths: null,
    maxActiveEvents: 1,
    maxHouseholdsPerEvent: 30,
    maxCollaborators: 1,
    maxMediaStorageMb: 50,
    allowPremiumThemes: false,
    allowCustomSlug: false,
    allowAdvancedReports: false,
    allowCustomBranding: false,
    allowSaveTheDate: true,
    isRecommended: false,
    isGrandfathered: false,
    isPublic: true,
    isActive: true,
    ctaLabel: 'Get Started',
    features: [
      '1 active event',
      '30 households per event',
      '1 collaborator',
      '50 MB photo storage',
      'Standard invitation templates',
      'Basic RSVP tracking',
      'Basic guest management',
      'Basic event dashboard',
      'Utsavly branding',
    ],
    sortOrder: 1,
  },
  {
    code: 'single_event_v1',
    basePlanCode: 'SINGLE_EVENT_PASS',
    version: 1,
    tier: 'FREE',
    displayName: 'Single Event – Essential',
    subtitle: '90-day validity after activation',
    description: 'For families organising one wedding or celebration with zero recurring charges.',
    priceInr: 499,
    billingType: 'ONE_TIME',
    billingLabel: 'One-time payment • 90-day validity',
    validityDays: 90,
    validityMonths: null,
    maxActiveEvents: 1,
    maxHouseholdsPerEvent: 100,
    maxCollaborators: 2,
    maxMediaStorageMb: 500,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: false,
    allowCustomBranding: false,
    allowSaveTheDate: true,
    isRecommended: false,
    isGrandfathered: false,
    isPublic: true,
    isActive: true,
    ctaLabel: 'Buy Event Pass',
    features: [
      '1 event',
      '100 households',
      '2 collaborators',
      '500 MB photo storage',
      'Premium invitation templates',
      'Save the Date + Wedding Invitation',
      'RSVP tracking',
      'Guest list export',
      'Standard analytics',
      'Custom invitation URL',
      'No recurring charges',
    ],
    sortOrder: 2,
  },
  {
    code: 'premium_v2',
    basePlanCode: 'PREMIUM_ANNUAL',
    version: 2,
    tier: 'PREMIUM',
    displayName: 'Premium – Celebration',
    subtitle: '12-month validity',
    description: 'For families managing multiple wedding functions and celebrations.',
    priceInr: 1499,
    billingType: 'ONE_TIME',
    billingLabel: 'One-time payment • 12-month validity',
    validityDays: 365,
    validityMonths: 12,
    maxActiveEvents: 5,
    maxHouseholdsPerEvent: 500,
    maxCollaborators: 5,
    maxMediaStorageMb: 2048,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
    allowCustomBranding: false,
    allowSaveTheDate: true,
    isRecommended: true,
    isGrandfathered: false,
    isPublic: true,
    isActive: true,
    ctaLabel: 'Get Premium',
    features: [
      'Up to 5 active events',
      '500 households per event',
      '5 collaborators',
      '2 GB photo storage',
      'All premium templates',
      'Save the Date and wedding invitations',
      'Advanced RSVP management',
      'Household-wise invitations',
      'Excel / CSV exports',
      'Event analytics',
      'Custom invitation URL',
      'Priority support',
    ],
    sortOrder: 3,
  },
  {
    code: 'professional_v2',
    basePlanCode: 'PROFESSIONAL_ANNUAL',
    version: 2,
    tier: 'PROFESSIONAL',
    displayName: 'Professional – Planner',
    subtitle: 'Annual • Manual renewal',
    description: 'For wedding planners, event organisers, and agencies.',
    priceInr: 4999,
    billingType: 'ANNUAL',
    billingLabel: 'Annual (365 days) • Manual renewal',
    validityDays: 365,
    validityMonths: 12,
    maxActiveEvents: 25,
    maxHouseholdsPerEvent: 2500,
    maxCollaborators: 15,
    maxMediaStorageMb: 10240,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
    allowCustomBranding: true,
    allowSaveTheDate: true,
    isRecommended: false,
    isGrandfathered: false,
    isPublic: true,
    isActive: true,
    ctaLabel: 'Get Professional',
    features: [
      'Up to 25 active events',
      '2,500 households per event',
      '15 collaborators',
      '10 GB photo storage',
      'All templates and premium designs',
      'Advanced RSVP and guest management',
      'Multiple event dashboards',
      'Advanced reports and exports',
      'Custom branding options',
      'Priority support',
    ],
    sortOrder: 4,
  },
  // Grandfathered v1 plans (hidden from public pricing, preserved for existing customers)
  {
    code: 'premium_v1',
    basePlanCode: 'PREMIUM_ANNUAL',
    version: 1,
    tier: 'PREMIUM',
    displayName: 'Premium (Legacy v1)',
    subtitle: 'Grandfathered plan',
    description: 'Original ₹3,000/year Premium entitlement preserved for existing customers.',
    priceInr: 3000,
    billingType: 'ANNUAL',
    billingLabel: 'Legacy Annual Plan (Grandfathered)',
    validityDays: 365,
    validityMonths: 12,
    maxActiveEvents: 10,
    maxHouseholdsPerEvent: 500,
    maxCollaborators: 5,
    maxMediaStorageMb: 500,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
    allowCustomBranding: false,
    allowSaveTheDate: true,
    isRecommended: false,
    isGrandfathered: true,
    isPublic: false,
    isActive: true,
    ctaLabel: 'Legacy Plan',
    features: [
      'Up to 10 active events',
      'Up to 500 households per event',
      '5 collaborators',
      '500 MB photo storage',
      'All standard and premium themes',
      'Advanced RSVP and CSV reports',
    ],
    sortOrder: 90,
  },
  {
    code: 'professional_v1',
    basePlanCode: 'PROFESSIONAL_ANNUAL',
    version: 1,
    tier: 'PROFESSIONAL',
    displayName: 'Professional (Legacy v1)',
    subtitle: 'Grandfathered plan',
    description: 'Original ₹5,000/year Professional entitlement preserved for existing customers.',
    priceInr: 5000,
    billingType: 'ANNUAL',
    billingLabel: 'Legacy Annual Plan (Grandfathered)',
    validityDays: 365,
    validityMonths: 12,
    maxActiveEvents: 50,
    maxHouseholdsPerEvent: 2500,
    maxCollaborators: 25,
    maxMediaStorageMb: 5000,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
    allowCustomBranding: true,
    allowSaveTheDate: true,
    isRecommended: false,
    isGrandfathered: true,
    isPublic: false,
    isActive: true,
    ctaLabel: 'Legacy Plan',
    features: [
      'Up to 50 active events',
      'Up to 2,500 households per event',
      '25 collaborators',
      '5 GB photo storage',
      'All standard and premium themes',
      'Advanced RSVP and CSV reports',
    ],
    sortOrder: 91,
  },
];

export const PRICING_ADDONS_SEED: PricingAddonSeed[] = [
  {
    code: 'extra_households_100',
    displayName: 'Additional 100 Households',
    description: 'Add 100 more guest households per event to your active plan.',
    priceInr: 199,
    addonType: 'HOUSEHOLDS',
    grantAmount: 100,
    applicablePlans: ['FREE', 'SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'],
    validityDays: null,
    isActive: true,
    sortOrder: 1,
  },
  {
    code: 'extra_storage_500mb',
    displayName: 'Additional 500 MB Storage',
    description: 'Expand photo and media storage capacity by 500 MB.',
    priceInr: 149,
    addonType: 'STORAGE_MB',
    grantAmount: 500,
    applicablePlans: ['FREE', 'SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'],
    validityDays: null,
    isActive: true,
    sortOrder: 2,
  },
  {
    code: 'custom_domain_1y',
    displayName: 'Custom Domain (1 Year)',
    description: 'Connect your own custom celebration domain for 12 months (manual DNS setup assistance included).',
    priceInr: 799,
    addonType: 'CUSTOM_DOMAIN',
    grantAmount: 1,
    applicablePlans: ['SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'],
    validityDays: 365,
    isActive: true,
    sortOrder: 3,
  },
  {
    code: 'extra_collaborators_5',
    displayName: 'Additional Collaborator Pack (5)',
    description: 'Invite 5 additional family members or planners to help manage events.',
    priceInr: 299,
    addonType: 'COLLABORATORS',
    grantAmount: 5,
    applicablePlans: ['SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'],
    validityDays: null,
    isActive: true,
    sortOrder: 4,
  },
  {
    code: 'premium_design_pack',
    displayName: 'Premium Invitation Design',
    description: 'Unlock bespoke premium template styling for your celebration.',
    priceInr: 299,
    addonType: 'DESIGN_PACK',
    grantAmount: 1,
    applicablePlans: ['FREE', 'SINGLE_EVENT_PASS'],
    validityDays: null,
    isActive: true,
    sortOrder: 5,
  },
  {
    code: 'standalone_save_the_date',
    displayName: 'Save the Date Standalone',
    description: 'Standalone Save the Date publishing and high-resolution export pack.',
    priceInr: 299,
    addonType: 'SAVE_THE_DATE',
    grantAmount: 1,
    applicablePlans: ['FREE'],
    validityDays: 90,
    isActive: true,
    sortOrder: 6,
  },
  {
    code: 'extra_event_premium',
    displayName: 'Additional Event (Premium)',
    description: 'Add 1 extra active event slot on top of your Premium Celebration package.',
    priceInr: 299,
    addonType: 'EVENTS',
    grantAmount: 1,
    applicablePlans: ['PREMIUM_ANNUAL'],
    validityDays: null,
    isActive: true,
    sortOrder: 7,
  },
];

export interface PriceBreakdown {
  baseAmountPaise: number;
  taxableAmountPaise: number;
  gstRatePercent: number;
  gstAmountPaise: number;
  totalAmountPaise: number;
  gstInclusive: boolean;
  currency: 'INR';
  displayTotalInr: string;
}

export function formatInrFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Computes integer-paise taxable value, GST amount, and payable total.
 * Supports both GST-inclusive (price already contains tax) and GST-exclusive (tax added on top).
 * When gstEnabled is false or gstRatePercent <= 0, gstAmountPaise is 0.
 */
export function calculatePriceBreakdown(params: {
  unitPriceInr: number;
  quantity?: number;
  gstEnabled?: boolean;
  gstRatePercent?: number;
  gstInclusive?: boolean;
}): PriceBreakdown {
  const quantity = Math.max(1, Math.floor(params.quantity ?? 1));
  const baseAmountPaise = Math.round(params.unitPriceInr * 100) * quantity;
  const gstEnabled = Boolean(params.gstEnabled);
  const gstRatePercent = gstEnabled ? Math.max(0, Number(params.gstRatePercent ?? 0)) : 0;
  const gstInclusive = params.gstInclusive !== false;

  if (!gstEnabled || gstRatePercent <= 0) {
    return {
      baseAmountPaise,
      taxableAmountPaise: baseAmountPaise,
      gstRatePercent: 0,
      gstAmountPaise: 0,
      totalAmountPaise: baseAmountPaise,
      gstInclusive,
      currency: 'INR',
      displayTotalInr: formatInrFromPaise(baseAmountPaise),
    };
  }

  if (gstInclusive) {
    const taxableAmountPaise = Math.round(baseAmountPaise / (1 + gstRatePercent / 100));
    const gstAmountPaise = baseAmountPaise - taxableAmountPaise;
    return {
      baseAmountPaise,
      taxableAmountPaise,
      gstRatePercent,
      gstAmountPaise,
      totalAmountPaise: baseAmountPaise,
      gstInclusive: true,
      currency: 'INR',
      displayTotalInr: formatInrFromPaise(baseAmountPaise),
    };
  }

  const gstAmountPaise = Math.round(baseAmountPaise * (gstRatePercent / 100));
  const totalAmountPaise = baseAmountPaise + gstAmountPaise;
  return {
    baseAmountPaise,
    taxableAmountPaise: baseAmountPaise,
    gstRatePercent,
    gstAmountPaise,
    totalAmountPaise,
    gstInclusive: false,
    currency: 'INR',
    displayTotalInr: formatInrFromPaise(totalAmountPaise),
  };
}
