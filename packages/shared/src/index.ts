export enum PlatformRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum EventTypeSlug {
  WEDDING = 'WEDDING',
  BIRTHDAY = 'BIRTHDAY',
  ANNIVERSARY = 'ANNIVERSARY',
  ENGAGEMENT = 'ENGAGEMENT',
  BABY_SHOWER = 'BABY_SHOWER',
  HOUSEWARMING = 'HOUSEWARMING',
  CORPORATE_EVENT = 'CORPORATE_EVENT',
  OTHER = 'OTHER',
}

export enum EventMemberRole {
  OWNER = 'OWNER',
  COLLABORATOR = 'COLLABORATOR',
}

export enum CollaboratorPermission {
  MANAGE_GUESTS = 'MANAGE_GUESTS',
  MANAGE_FUNCTIONS = 'MANAGE_FUNCTIONS',
  MANAGE_TASKS = 'MANAGE_TASKS',
  MANAGE_WISHLIST = 'MANAGE_WISHLIST',
  VIEW_RSVP_REPORTS = 'VIEW_RSVP_REPORTS',
  MANAGE_INVITATION = 'MANAGE_INVITATION',
  MANAGE_ANNOUNCEMENTS = 'MANAGE_ANNOUNCEMENTS',
  MANAGE_SETTINGS = 'MANAGE_SETTINGS',
}

export const ALL_COLLABORATOR_PERMISSIONS = Object.values(CollaboratorPermission);

export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
  MODERATED = 'MODERATED',
}

export enum InvitationStatus {
  NOT_SENT = 'NOT_SENT',
  SENT = 'SENT',
  OPENED = 'OPENED',
  RESPONDED = 'RESPONDED',
}

export enum RsvpStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  MAYBE = 'MAYBE',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum GiftIntentType {
  INTERESTED = 'INTERESTED',
  RESERVED = 'RESERVED',
  PLEDGED = 'PLEDGED',
}

export enum PlanTier {
  FREE = 'FREE',
  PREMIUM = 'PREMIUM',
  PROFESSIONAL = 'PROFESSIONAL',
}

export type SubscriptionPlanCode =
  | 'FREE'
  | 'PREMIUM_ANNUAL'
  | 'PROFESSIONAL_ANNUAL'
  | 'SINGLE_EVENT_PASS';

export type SubscriptionBillingType = 'FREE' | 'ANNUAL' | 'ONE_TIME';
export type SubscriptionStatusType = 'ACTIVE' | 'EXPIRED';

export interface PlanLimitsConfig {
  tier: PlanTier;
  displayName: string;
  maxActiveEvents: number;
  maxHouseholdsPerEvent: number;
  maxCollaboratorsPerEvent: number;
  maxMediaStorageMb: number;
  allowPremiumThemes: boolean;
  allowCustomSlug: boolean;
  allowAdvancedReports: boolean;
}

export interface SubscriptionPlanDefinition {
  planCode: SubscriptionPlanCode;
  tier: PlanTier;
  displayName: string;
  description: string;
  priceInr: number;
  priceDisplay: string;
  billingType: SubscriptionBillingType;
  billingLabel: string;
  equivalentMonthlyInr: number | null;
  equivalentMonthlyDisplay: string | null;
  validityMonths: number | null;
  validityDays: number | null;
  recommended: boolean;
  isOneTimePass: boolean;
  ctaLabel: string;
  maxActiveEvents: number;
  maxHouseholdsPerEvent: number;
  maxCollaborators: number;
  maxMediaStorageMb: number;
  allowPremiumThemes: boolean;
  allowCustomSlug: boolean;
  allowAdvancedReports: boolean;
  features: string[];
}

export const DEFAULT_PLAN_LIMITS: Record<PlanTier, PlanLimitsConfig> = {
  [PlanTier.FREE]: {
    tier: PlanTier.FREE,
    displayName: 'Free',
    maxActiveEvents: 2,
    maxHouseholdsPerEvent: 75,
    maxCollaboratorsPerEvent: 1,
    maxMediaStorageMb: 50,
    allowPremiumThemes: false,
    allowCustomSlug: false,
    allowAdvancedReports: false,
  },
  [PlanTier.PREMIUM]: {
    tier: PlanTier.PREMIUM,
    displayName: 'Premium',
    maxActiveEvents: 10,
    maxHouseholdsPerEvent: 500,
    maxCollaboratorsPerEvent: 5,
    maxMediaStorageMb: 500,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
  },
  [PlanTier.PROFESSIONAL]: {
    tier: PlanTier.PROFESSIONAL,
    displayName: 'Professional',
    maxActiveEvents: 50,
    maxHouseholdsPerEvent: 2500,
    maxCollaboratorsPerEvent: 25,
    maxMediaStorageMb: 5000,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
  },
};

export const SUBSCRIPTION_PLAN_CATALOG: Record<SubscriptionPlanCode, SubscriptionPlanDefinition> = {
  FREE: {
    planCode: 'FREE',
    tier: PlanTier.FREE,
    displayName: 'Free',
    description: 'Ideal for intimate celebrations and getting started with Utsavly.',
    priceInr: 0,
    priceDisplay: '₹0',
    billingType: 'FREE',
    billingLabel: 'Forever Free',
    equivalentMonthlyInr: null,
    equivalentMonthlyDisplay: null,
    validityMonths: null,
    validityDays: null,
    recommended: false,
    isOneTimePass: false,
    ctaLabel: 'Get Started',
    maxActiveEvents: 2,
    maxHouseholdsPerEvent: 75,
    maxCollaborators: 1,
    maxMediaStorageMb: 50,
    allowPremiumThemes: false,
    allowCustomSlug: false,
    allowAdvancedReports: false,
    features: [
      'Up to 2 active events',
      'Up to 75 households per event',
      'Up to 1 collaborator',
      '50 MB photo storage',
      'Standard invitation themes',
      'Core RSVP tracking',
    ],
  },
  PREMIUM_ANNUAL: {
    planCode: 'PREMIUM_ANNUAL',
    tier: PlanTier.PREMIUM,
    displayName: 'Premium',
    description: 'Designed for multi-function weddings and milestone family events.',
    priceInr: 3000,
    priceDisplay: '₹3,000/year',
    billingType: 'ANNUAL',
    billingLabel: 'Billed annually',
    equivalentMonthlyInr: 250,
    equivalentMonthlyDisplay: '₹250/month when billed annually',
    validityMonths: 12,
    validityDays: 365,
    recommended: true,
    isOneTimePass: false,
    ctaLabel: 'Get Premium',
    maxActiveEvents: 10,
    maxHouseholdsPerEvent: 500,
    maxCollaborators: 5,
    maxMediaStorageMb: 500,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
    features: [
      'Up to 10 active events',
      'Up to 500 households per event',
      'Up to 5 collaborators',
      '500 MB photo storage',
      'All standard and premium themes',
      'Advanced RSVP and CSV reports',
    ],
  },
  PROFESSIONAL_ANNUAL: {
    planCode: 'PROFESSIONAL_ANNUAL',
    tier: PlanTier.PROFESSIONAL,
    displayName: 'Professional',
    description: 'Built for wedding planners, large family celebrations, and agencies.',
    priceInr: 5000,
    priceDisplay: '₹5,000/year',
    billingType: 'ANNUAL',
    billingLabel: 'Billed annually',
    equivalentMonthlyInr: 417,
    equivalentMonthlyDisplay: 'Approximately ₹417/month when billed annually',
    validityMonths: 12,
    validityDays: 365,
    recommended: false,
    isOneTimePass: false,
    ctaLabel: 'Get Professional',
    maxActiveEvents: 50,
    maxHouseholdsPerEvent: 2500,
    maxCollaborators: 25,
    maxMediaStorageMb: 5000,
    allowPremiumThemes: true,
    allowCustomSlug: true,
    allowAdvancedReports: true,
    features: [
      'Up to 50 active events',
      'Up to 2,500 households per event',
      'Up to 25 collaborators',
      '5,000 MB (5 GB) photo storage',
      'All standard and premium themes',
      'Advanced RSVP and CSV reports',
    ],
  },
  SINGLE_EVENT_PASS: {
    planCode: 'SINGLE_EVENT_PASS',
    tier: PlanTier.FREE,
    displayName: 'Single Event Pass',
    description: 'One-time celebration pass with 90-day validity and zero recurring charges.',
    priceInr: 499,
    priceDisplay: '₹499',
    billingType: 'ONE_TIME',
    billingLabel: 'One-time payment (not a recurring subscription)',
    equivalentMonthlyInr: null,
    equivalentMonthlyDisplay: 'Valid for 90 days from activation',
    validityMonths: null,
    validityDays: 90,
    recommended: false,
    isOneTimePass: true,
    ctaLabel: 'Get Event Pass',
    maxActiveEvents: 1,
    maxHouseholdsPerEvent: 75,
    maxCollaborators: 2,
    maxMediaStorageMb: 50,
    allowPremiumThemes: false,
    allowCustomSlug: false,
    allowAdvancedReports: false,
    features: [
      'One event only',
      'Valid for 90 days from activation',
      'Up to 75 households',
      'Up to 2 collaborators',
      'Standard invitation themes',
      'Core RSVP tracking',
    ],
  },
};

export function inferPlanCodeFromTier(tier?: string | null, explicitCode?: string | null): SubscriptionPlanCode {
  if (
    explicitCode === 'FREE' ||
    explicitCode === 'PREMIUM_ANNUAL' ||
    explicitCode === 'PROFESSIONAL_ANNUAL' ||
    explicitCode === 'SINGLE_EVENT_PASS'
  ) {
    // Preserve upgraded PlanTier if legacy row had default 'FREE' subscriptionPlanCode
    if (explicitCode === 'FREE' && tier === PlanTier.PREMIUM) return 'PREMIUM_ANNUAL';
    if (explicitCode === 'FREE' && tier === PlanTier.PROFESSIONAL) return 'PROFESSIONAL_ANNUAL';
    return explicitCode;
  }
  if (tier === PlanTier.PROFESSIONAL) return 'PROFESSIONAL_ANNUAL';
  if (tier === PlanTier.PREMIUM) return 'PREMIUM_ANNUAL';
  return 'FREE';
}

export function calculatePlanExpiryDate(
  planCode: SubscriptionPlanCode,
  activatedAt: Date = new Date(),
): Date | null {
  const def = SUBSCRIPTION_PLAN_CATALOG[planCode];
  if (!def) return null;
  if (def.billingType === 'FREE') return null;

  if (def.validityMonths && def.validityMonths > 0) {
    const d = new Date(activatedAt.getTime());
    const targetDay = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + def.validityMonths);
    const maxDaysInMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(targetDay, maxDaysInMonth));
    return d;
  }

  if (def.validityDays && def.validityDays > 0) {
    return new Date(activatedAt.getTime() + def.validityDays * 24 * 60 * 60 * 1000);
  }

  return null;
}

export function getAllowedUpgradePlans(
  currentPlanCode: SubscriptionPlanCode,
  isExpired: boolean,
): SubscriptionPlanCode[] {
  if (isExpired) {
    if (currentPlanCode === 'PREMIUM_ANNUAL') {
      return ['PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'];
    }
    if (currentPlanCode === 'PROFESSIONAL_ANNUAL') {
      return ['PROFESSIONAL_ANNUAL'];
    }
    if (currentPlanCode === 'SINGLE_EVENT_PASS') {
      return ['SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'];
    }
  }

  switch (currentPlanCode) {
    case 'FREE':
      return ['SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'];
    case 'SINGLE_EVENT_PASS':
      return ['PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'];
    case 'PREMIUM_ANNUAL':
      return ['PROFESSIONAL_ANNUAL'];
    case 'PROFESSIONAL_ANNUAL':
    default:
      return [];
  }
}

export const DEFAULT_WEDDING_FUNCTIONS = [
  {
    title: 'Haldi Ceremony',
    description: 'Traditional turmeric blessing ceremony with family, music, and marigold florals.',
    dressCode: 'Shades of Yellow & Ivory',
    offsetDays: 0,
    startTime: '10:00',
    endTime: '13:00',
  },
  {
    title: 'Mehendi',
    description: 'Afternoon henna celebration with folk melodies, chaat, and vibrant hues.',
    dressCode: 'Festive Green, Lime or Coral',
    offsetDays: 1,
    startTime: '14:00',
    endTime: '18:00',
  },
  {
    title: 'Sangeet Night',
    description: 'An evening of family performances, dinner, and dancing under the stars.',
    dressCode: 'Indo-Western Glam',
    offsetDays: 1,
    startTime: '19:30',
    endTime: '23:30',
  },
  {
    title: 'Wedding Ceremony',
    description: 'Baraat welcome, Jaimala, and sacred Pheras followed by celebratory lunch.',
    dressCode: 'Traditional Indian Festive',
    offsetDays: 2,
    startTime: '09:30',
    endTime: '14:00',
  },
  {
    title: 'Grand Reception',
    description: 'Formal evening reception to bless the newlyweds and dine together.',
    dressCode: 'Evening Couture / Suits & Sarees',
    offsetDays: 3,
    startTime: '19:00',
    endTime: '23:00',
  },
] as const;

export const DEFAULT_GUEST_GROUPS = [
  'Bride Family',
  'Groom Family',
  'Friends',
  'Colleagues',
  'Relatives',
  'Custom',
] as const;

export const DEFAULT_PLANNING_CATEGORIES = [
  'Venue',
  'Food & Catering',
  'Decoration',
  'Clothing',
  'Photography/Video',
  'Music/Entertainment',
  'Transport',
  'Accommodation',
  'Gifts',
  'Other',
] as const;

export type CoverImageLayout = 'full-hero' | 'portrait-hero' | 'framed' | 'background';
export type CoverAspectPreset = 'auto' | 'landscape' | 'portrait' | 'square';
export type CoverFitMode = 'fill' | 'fit';

export interface CoverImageSettings {
  originalImageUrl?: string | null;
  focalX: number;
  focalY: number;
  zoom: number;
  rotation: number;
  fitMode: CoverFitMode;
  layout: CoverImageLayout;
  aspectPreset: CoverAspectPreset;
  naturalWidth?: number | null;
  naturalHeight?: number | null;
  autoDetectedFocal?: boolean;
  detectedFaceCount?: number;
}

export const DEFAULT_COVER_IMAGE_SETTINGS: CoverImageSettings = {
  originalImageUrl: null,
  focalX: 50,
  focalY: 25,
  zoom: 1,
  rotation: 0,
  fitMode: 'fill',
  layout: 'framed',
  aspectPreset: 'auto',
  naturalWidth: null,
  naturalHeight: null,
  autoDetectedFocal: false,
  detectedFaceCount: 0,
};

export function normalizeCoverImageSettings(
  input?: Partial<CoverImageSettings> | null,
  fallbackOriginalUrl?: string | null,
): CoverImageSettings {
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const focalX =
    typeof input?.focalX === 'number' && Number.isFinite(input.focalX)
      ? clamp(input.focalX, 0, 100)
      : DEFAULT_COVER_IMAGE_SETTINGS.focalX;
  const focalY =
    typeof input?.focalY === 'number' && Number.isFinite(input.focalY)
      ? clamp(input.focalY, 0, 100)
      : DEFAULT_COVER_IMAGE_SETTINGS.focalY;
  const zoom =
    typeof input?.zoom === 'number' && Number.isFinite(input.zoom)
      ? clamp(input.zoom, 1, 3)
      : DEFAULT_COVER_IMAGE_SETTINGS.zoom;
  const rawRotation =
    typeof input?.rotation === 'number' && Number.isFinite(input.rotation)
      ? ((Math.round(input.rotation / 90) * 90) % 360 + 360) % 360
      : 0;
  const fitMode: CoverFitMode = input?.fitMode === 'fit' ? 'fit' : 'fill';
  const layout: CoverImageLayout =
    input?.layout === 'full-hero' ||
    input?.layout === 'portrait-hero' ||
    input?.layout === 'framed' ||
    input?.layout === 'background'
      ? input.layout
      : DEFAULT_COVER_IMAGE_SETTINGS.layout;
  const aspectPreset: CoverAspectPreset =
    input?.aspectPreset === 'landscape' ||
    input?.aspectPreset === 'portrait' ||
    input?.aspectPreset === 'square' ||
    input?.aspectPreset === 'auto'
      ? input.aspectPreset
      : 'auto';

  return {
    originalImageUrl: input?.originalImageUrl ?? fallbackOriginalUrl ?? null,
    focalX: Number(focalX.toFixed(2)),
    focalY: Number(focalY.toFixed(2)),
    zoom: Number(zoom.toFixed(2)),
    rotation: rawRotation,
    fitMode,
    layout,
    aspectPreset,
    naturalWidth: typeof input?.naturalWidth === 'number' ? input.naturalWidth : null,
    naturalHeight: typeof input?.naturalHeight === 'number' ? input.naturalHeight : null,
    autoDetectedFocal: Boolean(input?.autoDetectedFocal),
    detectedFaceCount: typeof input?.detectedFaceCount === 'number' ? input.detectedFaceCount : 0,
  };
}

export function resolveCoverAspectRatio(settings: CoverImageSettings): string {
  if (settings.aspectPreset === 'landscape') return '16 / 10';
  if (settings.aspectPreset === 'portrait') return '4 / 5';
  if (settings.aspectPreset === 'square') return '1 / 1';
  if (settings.layout === 'portrait-hero') return '4 / 5';
  if (settings.layout === 'full-hero') return '16 / 10';
  // For 'framed' in auto mode, honor portrait photos so upper-body/couple shots aren't aggressively cropped
  if (
    settings.naturalWidth &&
    settings.naturalHeight &&
    settings.naturalHeight > settings.naturalWidth
  ) {
    return '4 / 5';
  }
  return '4 / 3';
}
