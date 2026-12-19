export enum PlatformRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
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
  MANAGE_FINANCE = 'MANAGE_FINANCE',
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
  WAITING_CONFIRMATION = 'WAITING_CONFIRMATION',
  BLOCKED = 'BLOCKED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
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
    description: 'Ideal for intimate celebrations and getting started with Hamara Utsav.',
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

export type TravelMode = 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAR' | 'OTHER';

export interface TravelGroupItem {
  id: string;
  label?: string;
  travellersCount: number;
  arrivalDate?: string;
  arrivalTime?: string;
  transportMode: TravelMode;
  departureCity?: string;
  arrivalPoint?: string;
  carrierNumber?: string;
  notes?: string;
}

import type { SacredCrestType } from './standard-theme';

export type CoupleNameFormat = 'and' | 'ampersand' | 'weds' | 'custom';
export type HostDisplayType = 'family' | 'individual' | 'custom';
export type CelebrationsBgStyle = 'default' | 'mandala' | 'floral' | 'royal-jali' | 'custom';
export type CoupleHandsMediaType = 'default' | 'image' | 'video';
export type TravelCollectionMode =
  | 'none'
  | 'arrival_date_only'
  | 'arrival_date_note'
  | 'detailed';

export interface EventGuestSectionsConfig {
  showPersonalizedWelcome: boolean;
  showGaneshBlessing: boolean;
  showCoupleHandsAnimation: boolean;
  coupleHandsMediaType: CoupleHandsMediaType;
  coupleHandsMediaUrl: string;
  coupleHandsPosterUrl: string;
  showEnvelopeAnimation: boolean;
  showMainCover: boolean;
  showCountdown: boolean;
  showFamilyDetails: boolean;
  showFunctions: boolean;
  showVenue: boolean;
  showDressCode: boolean;
  showTravel: boolean;
  showHospitality: boolean;
  showAccommodation: boolean;
  showPickupDrop: boolean;
  showGifts: boolean;
  showCoupleStory: boolean;
  showGallery: boolean;
  showContactInformation: boolean;
  hospitalityInfoMessage: string;
  coupleNameFormat: CoupleNameFormat;
  customCoupleSeparator: string;
  showEnvelopeFamilyName: boolean;
  envelopeFamilyNameText: string;
  showHostInvitationName: boolean;
  hostDisplayName: string;
  hostDisplayType: HostDisplayType;
  hostInvitePhrase: string;
  celebrationsBgStyle: CelebrationsBgStyle;
  celebrationsBgImageUrl: string;
  celebrationsBgOpacity: number;
  sacredCrest: SacredCrestType;
  showMarbleVeining: boolean;
  showCornerFlorals: boolean;
  showHangingLanterns: boolean;
  showCelebrationPetals: boolean;
}

export interface EventRsvpConfig {
  collectAttendance: true;
  showDeclineOption: boolean;
  collectAdultCount: boolean;
  collectChildCount: boolean;
  collectFunctionAttendance: boolean;
  collectTravelInfo: boolean;
  travelCollectionMode: TravelCollectionMode;
  collectArrivalDate: boolean;
  collectArrivalTime: boolean;
  collectTransportMode: boolean;
  allowedTransportModes: TravelMode[];
  collectFlightDetails: boolean;
  collectTrainDetails: boolean;
  collectBusDetails: boolean;
  collectVehicleDetails: boolean;
  collectAdditionalTravelDetails: boolean;
  collectGroupName: boolean;
  collectTravellerCount: boolean;
  allowMultipleTravelGroups: boolean;
  collectDepartureDate: boolean;
  collectDepartureTime: boolean;
  collectHospitality: boolean;
  collectAccommodation: boolean;
  collectCheckInDate: boolean;
  collectCheckOutDate: boolean;
  collectPickupRequired: boolean;
  collectDropRequired: boolean;
  collectPickupLocation: boolean;
  collectHospitalityNotes: boolean;
  collectSpecialRequests: boolean;
  collectDietaryPreferences: boolean;
  collectAdditionalNotes: boolean;
}

export interface EventGuestExperienceConfig {
  sections: EventGuestSectionsConfig;
  rsvp: EventRsvpConfig;
}

export function getDefaultGuestExperienceConfig(
  eventType?: string | null,
): EventGuestExperienceConfig {
  const isWedding = !eventType || eventType === EventTypeSlug.WEDDING;
  return {
    sections: {
      showPersonalizedWelcome: true,
      showGaneshBlessing: isWedding,
      showCoupleHandsAnimation: isWedding,
      coupleHandsMediaType: 'default',
      coupleHandsMediaUrl: '',
      coupleHandsPosterUrl: '',
      showEnvelopeAnimation: true,
      showMainCover: true,
      showCountdown: true,
      showFamilyDetails: true,
      showFunctions: true,
      showVenue: true,
      showDressCode: true,
      showTravel: false,
      showHospitality: false,
      showAccommodation: false,
      showPickupDrop: false,
      showGifts: false,
      showCoupleStory: false,
      showGallery: false,
      showContactInformation: true,
      hospitalityInfoMessage: '',
      coupleNameFormat: 'and',
      customCoupleSeparator: '',
      showEnvelopeFamilyName: false,
      envelopeFamilyNameText: '',
      showHostInvitationName: false,
      hostDisplayName: '',
      hostDisplayType: 'family',
      hostInvitePhrase: 'Cordially invites you to',
      celebrationsBgStyle: isWedding ? 'mandala' : 'default',
      celebrationsBgImageUrl: '',
      celebrationsBgOpacity: 18,
      sacredCrest: 'om',
      showMarbleVeining: true,
      showCornerFlorals: true,
      showHangingLanterns: true,
      showCelebrationPetals: true,
    },
    rsvp: {
      collectAttendance: true,
      showDeclineOption: true,
      collectAdultCount: true,
      collectChildCount: true,
      collectFunctionAttendance: true,
      collectTravelInfo: false,
      travelCollectionMode: 'none',
      collectArrivalDate: true,
      collectArrivalTime: true,
      collectTransportMode: true,
      allowedTransportModes: ['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'OTHER'],
      collectFlightDetails: false,
      collectTrainDetails: false,
      collectBusDetails: false,
      collectVehicleDetails: false,
      collectAdditionalTravelDetails: false,
      collectGroupName: false,
      collectTravellerCount: false,
      allowMultipleTravelGroups: false,
      collectDepartureDate: false,
      collectDepartureTime: false,
      collectHospitality: false,
      collectAccommodation: true,
      collectCheckInDate: false,
      collectCheckOutDate: false,
      collectPickupRequired: true,
      collectDropRequired: false,
      collectPickupLocation: false,
      collectHospitalityNotes: false,
      collectSpecialRequests: true,
      collectDietaryPreferences: true,
      collectAdditionalNotes: true,
    },
  };
}

export function normalizeGuestExperienceConfig(
  raw?: Partial<EventGuestExperienceConfig> | Record<string, unknown> | null,
  eventType?: string | null,
): EventGuestExperienceConfig {
  const defaults = getDefaultGuestExperienceConfig(eventType);
  const rawObj = (raw && typeof raw === 'object' ? raw : {}) as {
    sections?: Partial<EventGuestSectionsConfig>;
    rsvp?: Partial<EventRsvpConfig>;
  };
  const s = rawObj.sections || {};
  const r = rawObj.rsvp || {};
  const bool = (val: unknown, fb: boolean) => (typeof val === 'boolean' ? val : fb);
  const rawOpacity =
    typeof s.celebrationsBgOpacity === 'number' && Number.isFinite(s.celebrationsBgOpacity)
      ? Math.min(60, Math.max(5, Math.round(s.celebrationsBgOpacity)))
      : defaults.sections.celebrationsBgOpacity;

  const sections: EventGuestSectionsConfig = {
    showPersonalizedWelcome: bool(s.showPersonalizedWelcome, defaults.sections.showPersonalizedWelcome),
    showGaneshBlessing: bool(s.showGaneshBlessing, defaults.sections.showGaneshBlessing),
    showCoupleHandsAnimation: bool(
      s.showCoupleHandsAnimation,
      defaults.sections.showCoupleHandsAnimation,
    ),
    coupleHandsMediaType:
      s.coupleHandsMediaType === 'default' ||
      s.coupleHandsMediaType === 'image' ||
      s.coupleHandsMediaType === 'video'
        ? s.coupleHandsMediaType
        : defaults.sections.coupleHandsMediaType,
    coupleHandsMediaUrl:
      typeof s.coupleHandsMediaUrl === 'string'
        ? s.coupleHandsMediaUrl.slice(0, 500)
        : defaults.sections.coupleHandsMediaUrl,
    coupleHandsPosterUrl:
      typeof s.coupleHandsPosterUrl === 'string'
        ? s.coupleHandsPosterUrl.slice(0, 500)
        : defaults.sections.coupleHandsPosterUrl,
    showEnvelopeAnimation: bool(s.showEnvelopeAnimation, defaults.sections.showEnvelopeAnimation),
    showMainCover: bool(s.showMainCover, defaults.sections.showMainCover),
    showCountdown: bool(s.showCountdown, defaults.sections.showCountdown),
    showFamilyDetails: bool(s.showFamilyDetails, defaults.sections.showFamilyDetails),
    showFunctions: bool(s.showFunctions, defaults.sections.showFunctions),
    showVenue: bool(s.showVenue, defaults.sections.showVenue),
    showDressCode: bool(s.showDressCode, defaults.sections.showDressCode),
    showTravel: bool(s.showTravel, defaults.sections.showTravel),
    showHospitality: bool(s.showHospitality, defaults.sections.showHospitality),
    showAccommodation: bool(s.showAccommodation, defaults.sections.showAccommodation),
    showPickupDrop: bool(s.showPickupDrop, defaults.sections.showPickupDrop),
    showGifts: bool(s.showGifts, defaults.sections.showGifts),
    showCoupleStory: bool(s.showCoupleStory, defaults.sections.showCoupleStory),
    showGallery: bool(s.showGallery, defaults.sections.showGallery),
    showContactInformation: bool(s.showContactInformation, defaults.sections.showContactInformation),
    hospitalityInfoMessage:
      typeof s.hospitalityInfoMessage === 'string'
        ? s.hospitalityInfoMessage.slice(0, 600)
        : defaults.sections.hospitalityInfoMessage,
    coupleNameFormat:
      s.coupleNameFormat === 'and' ||
      s.coupleNameFormat === 'ampersand' ||
      s.coupleNameFormat === 'weds' ||
      s.coupleNameFormat === 'custom'
        ? s.coupleNameFormat
        : defaults.sections.coupleNameFormat,
    customCoupleSeparator:
      typeof s.customCoupleSeparator === 'string'
        ? s.customCoupleSeparator.slice(0, 120)
        : defaults.sections.customCoupleSeparator,
    showEnvelopeFamilyName: bool(
      s.showEnvelopeFamilyName,
      defaults.sections.showEnvelopeFamilyName,
    ),
    envelopeFamilyNameText:
      typeof s.envelopeFamilyNameText === 'string'
        ? s.envelopeFamilyNameText.slice(0, 140)
        : defaults.sections.envelopeFamilyNameText,
    showHostInvitationName: bool(
      s.showHostInvitationName,
      defaults.sections.showHostInvitationName,
    ),
    hostDisplayName:
      typeof s.hostDisplayName === 'string'
        ? s.hostDisplayName.slice(0, 160)
        : defaults.sections.hostDisplayName,
    hostDisplayType:
      s.hostDisplayType === 'family' ||
      s.hostDisplayType === 'individual' ||
      s.hostDisplayType === 'custom'
        ? s.hostDisplayType
        : defaults.sections.hostDisplayType,
    hostInvitePhrase:
      typeof s.hostInvitePhrase === 'string' && s.hostInvitePhrase.trim()
        ? s.hostInvitePhrase.slice(0, 140)
        : defaults.sections.hostInvitePhrase,
    celebrationsBgStyle:
      s.celebrationsBgStyle === 'default' ||
      s.celebrationsBgStyle === 'mandala' ||
      s.celebrationsBgStyle === 'floral' ||
      s.celebrationsBgStyle === 'royal-jali' ||
      s.celebrationsBgStyle === 'custom'
        ? s.celebrationsBgStyle
        : defaults.sections.celebrationsBgStyle,
    celebrationsBgImageUrl:
      typeof s.celebrationsBgImageUrl === 'string'
        ? s.celebrationsBgImageUrl.slice(0, 500)
        : defaults.sections.celebrationsBgImageUrl,
    celebrationsBgOpacity: rawOpacity,
    sacredCrest:
      s.sacredCrest === 'om' ||
      s.sacredCrest === 'ganesha' ||
      s.sacredCrest === 'mandala' ||
      s.sacredCrest === 'rings' ||
      s.sacredCrest === 'mono'
        ? s.sacredCrest
        : defaults.sections.sacredCrest,
    showMarbleVeining: bool(s.showMarbleVeining, defaults.sections.showMarbleVeining),
    showCornerFlorals: bool(s.showCornerFlorals, defaults.sections.showCornerFlorals),
    showHangingLanterns: bool(s.showHangingLanterns, defaults.sections.showHangingLanterns),
    showCelebrationPetals: bool(
      s.showCelebrationPetals,
      defaults.sections.showCelebrationPetals,
    ),
  };

  const explicitTravelMode =
    r.travelCollectionMode === 'none' ||
    r.travelCollectionMode === 'arrival_date_only' ||
    r.travelCollectionMode === 'arrival_date_note' ||
    r.travelCollectionMode === 'detailed'
      ? r.travelCollectionMode
      : undefined;

  const inferredCollectTravel = bool(r.collectTravelInfo, defaults.rsvp.collectTravelInfo);
  const travelCollectionMode: TravelCollectionMode =
    explicitTravelMode ?? (inferredCollectTravel ? 'detailed' : 'none');

  const ALL_TRAVEL_MODES: TravelMode[] = ['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'OTHER'];
  const allowedTransportModes: TravelMode[] = Array.isArray(r.allowedTransportModes)
    ? Array.from(
        new Set(
          r.allowedTransportModes.filter((m): m is TravelMode =>
            ALL_TRAVEL_MODES.includes(m as TravelMode),
          ),
        ),
      )
    : defaults.rsvp.allowedTransportModes;

  const rsvp: EventRsvpConfig = {
    collectAttendance: true,
    showDeclineOption: bool(r.showDeclineOption, defaults.rsvp.showDeclineOption),
    collectAdultCount: bool(r.collectAdultCount, defaults.rsvp.collectAdultCount),
    collectChildCount: bool(r.collectChildCount, defaults.rsvp.collectChildCount),
    collectFunctionAttendance: bool(r.collectFunctionAttendance, defaults.rsvp.collectFunctionAttendance),
    collectTravelInfo: travelCollectionMode !== 'none',
    travelCollectionMode,
    collectArrivalDate: bool(r.collectArrivalDate, defaults.rsvp.collectArrivalDate),
    collectArrivalTime: bool(r.collectArrivalTime, defaults.rsvp.collectArrivalTime),
    collectTransportMode: bool(r.collectTransportMode, defaults.rsvp.collectTransportMode),
    allowedTransportModes,
    collectFlightDetails: bool(r.collectFlightDetails, defaults.rsvp.collectFlightDetails),
    collectTrainDetails: bool(r.collectTrainDetails, defaults.rsvp.collectTrainDetails),
    collectBusDetails: bool(r.collectBusDetails, defaults.rsvp.collectBusDetails),
    collectVehicleDetails: bool(r.collectVehicleDetails, defaults.rsvp.collectVehicleDetails),
    collectAdditionalTravelDetails: bool(
      r.collectAdditionalTravelDetails,
      defaults.rsvp.collectAdditionalTravelDetails,
    ),
    collectGroupName: bool(r.collectGroupName, defaults.rsvp.collectGroupName),
    collectTravellerCount: bool(r.collectTravellerCount, defaults.rsvp.collectTravellerCount),
    allowMultipleTravelGroups: bool(r.allowMultipleTravelGroups, defaults.rsvp.allowMultipleTravelGroups),
    collectDepartureDate: bool(r.collectDepartureDate, defaults.rsvp.collectDepartureDate),
    collectDepartureTime: bool(r.collectDepartureTime, defaults.rsvp.collectDepartureTime),
    collectHospitality: bool(r.collectHospitality, defaults.rsvp.collectHospitality),
    collectAccommodation: bool(r.collectAccommodation, defaults.rsvp.collectAccommodation),
    collectCheckInDate: bool(r.collectCheckInDate, defaults.rsvp.collectCheckInDate),
    collectCheckOutDate: bool(r.collectCheckOutDate, defaults.rsvp.collectCheckOutDate),
    collectPickupRequired: bool(r.collectPickupRequired, defaults.rsvp.collectPickupRequired),
    collectDropRequired: bool(r.collectDropRequired, defaults.rsvp.collectDropRequired),
    collectPickupLocation: bool(r.collectPickupLocation, defaults.rsvp.collectPickupLocation),
    collectHospitalityNotes: bool(r.collectHospitalityNotes, defaults.rsvp.collectHospitalityNotes),
    collectSpecialRequests: bool(r.collectSpecialRequests, defaults.rsvp.collectSpecialRequests),
    collectDietaryPreferences: bool(r.collectDietaryPreferences, defaults.rsvp.collectDietaryPreferences),
    collectAdditionalNotes: bool(r.collectAdditionalNotes, defaults.rsvp.collectAdditionalNotes),
  };

  return { sections, rsvp };
}

export function getEffectiveGuestConfig(
  cfg: EventGuestExperienceConfig,
): EventGuestExperienceConfig {
  const mode: TravelCollectionMode =
    cfg.rsvp.travelCollectionMode || (cfg.rsvp.collectTravelInfo ? 'detailed' : 'none');
  const travelOn = mode !== 'none' && cfg.rsvp.collectTravelInfo;
  const isDetailedTravel = mode === 'detailed' && travelOn;
  const hospOn = cfg.rsvp.collectHospitality;
  const transportOn = isDetailedTravel && cfg.rsvp.collectTransportMode;

  return {
    sections: {
      ...cfg.sections,
      showTravel: cfg.sections.showTravel && travelOn,
      showAccommodation: cfg.sections.showAccommodation && hospOn,
      showPickupDrop: cfg.sections.showPickupDrop && hospOn,
    },
    rsvp: {
      ...cfg.rsvp,
      collectTravelInfo: travelOn,
      travelCollectionMode: travelOn ? mode : 'none',
      collectArrivalDate:
        travelOn &&
        (mode === 'arrival_date_only' ||
          mode === 'arrival_date_note' ||
          cfg.rsvp.collectArrivalDate),
      collectArrivalTime: isDetailedTravel && cfg.rsvp.collectArrivalTime,
      collectTransportMode: transportOn,
      allowedTransportModes: transportOn ? cfg.rsvp.allowedTransportModes : [],
      collectFlightDetails: transportOn && cfg.rsvp.collectFlightDetails,
      collectTrainDetails: transportOn && cfg.rsvp.collectTrainDetails,
      collectBusDetails: transportOn && cfg.rsvp.collectBusDetails,
      collectVehicleDetails: transportOn && cfg.rsvp.collectVehicleDetails,
      collectAdditionalTravelDetails:
        travelOn &&
        (mode === 'arrival_date_note' ||
          (isDetailedTravel && cfg.rsvp.collectAdditionalTravelDetails)),
      allowMultipleTravelGroups: isDetailedTravel && cfg.rsvp.allowMultipleTravelGroups,
      collectGroupName:
        isDetailedTravel && cfg.rsvp.allowMultipleTravelGroups
          ? cfg.rsvp.collectGroupName
          : isDetailedTravel && cfg.rsvp.collectGroupName,
      collectTravellerCount: isDetailedTravel && cfg.rsvp.collectTravellerCount,
      collectDepartureDate: isDetailedTravel && cfg.rsvp.collectDepartureDate,
      collectDepartureTime: isDetailedTravel && cfg.rsvp.collectDepartureTime,
      collectAccommodation: hospOn && cfg.rsvp.collectAccommodation,
      collectCheckInDate: hospOn && cfg.rsvp.collectAccommodation && cfg.rsvp.collectCheckInDate,
      collectCheckOutDate: hospOn && cfg.rsvp.collectAccommodation && cfg.rsvp.collectCheckOutDate,
      collectPickupRequired: hospOn && cfg.rsvp.collectPickupRequired,
      collectDropRequired: hospOn && cfg.rsvp.collectDropRequired,
      collectPickupLocation: hospOn && cfg.rsvp.collectPickupLocation,
      collectHospitalityNotes: hospOn && cfg.rsvp.collectHospitalityNotes,
      collectSpecialRequests: hospOn && cfg.rsvp.collectSpecialRequests,
    },
  };
}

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

export const RESERVED_EVENT_SLUGS = new Set([
  'about',
  'admin',
  'api',
  'auth',
  'billing',
  'budget-calculator',
  'client-portal',
  'contact',
  'dashboard',
  'demo',
  'event-types',
  'events',
  'favicon.ico',
  'features',
  'guests',
  'health',
  'help',
  'how-it-works',
  'icons',
  'images',
  'invite',
  'login',
  'manifest.webmanifest',
  'marketplace',
  'offline.html',
  'partners',
  'preview',
  'pricing',
  'privacy',
  'professionals',
  'provider',
  'providers',
  'public',
  'register',
  'request-demo',
  'robots.txt',
  'rsvp',
  'settings',
  'sitemap.xml',
  'solutions',
  'static',
  'support',
  'sw.js',
  'templates',
  'terms',
  'uploads',
  '_next',
]);

export function normalizeCustomSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
}

export function suggestEventSlug(params: {
  primaryName?: string | null;
  secondaryName?: string | null;
  title?: string | null;
}): string {
  const compact = (val?: string | null) =>
    (val || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  const first = compact(params.primaryName);
  const second = compact(params.secondaryName);

  let candidate = '';
  if (first && second) {
    candidate = `${first}${second}`;
  } else if (first) {
    candidate = first;
  } else {
    candidate = normalizeCustomSlug(params.title || 'celebration');
  }

  candidate = normalizeCustomSlug(candidate);
  if (candidate.length < 3 || RESERVED_EVENT_SLUGS.has(candidate)) {
    candidate = normalizeCustomSlug(`${candidate || 'celebration'}-invite`);
  }
  return candidate.slice(0, 52) || 'celebration-invite';
}

export function isValidEventSlug(slug: string): boolean {
  if (!slug || slug.length < 3 || slug.length > 60) return false;
  if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])?$/.test(slug)) return false;
  return !RESERVED_EVENT_SLUGS.has(slug);
}

export function normalizeHouseholdBaseSlug(householdName: string): string {
  const cleaned = normalizeCustomSlug(householdName).slice(0, 36).replace(/-+$/g, '');
  return cleaned.length >= 2 ? cleaned : 'guest';
}

export function formatEnvelopeCoupleNames(params: {
  primaryName?: string | null;
  secondaryName?: string | null;
  coupleOrHostNames: string;
  format?: CoupleNameFormat;
  customText?: string | null;
}): { displayText: string; first: string; second: string | null } {
  const rawNames = (params.coupleOrHostNames || '').trim();
  const splitParts = rawNames
    .split(/\s+(?:&|weds|and)\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const first =
    params.primaryName?.trim() || (splitParts.length >= 1 ? splitParts[0] : rawNames);
  const second =
    params.secondaryName?.trim() || (splitParts.length >= 2 ? splitParts[1] : null);

  const fmt: CoupleNameFormat = params.format || 'and';
  const custom = (params.customText || '').trim();

  if (fmt === 'custom' && custom) {
    if (!second || (first && custom.toLowerCase().includes(first.toLowerCase()))) {
      return { displayText: custom, first, second };
    }
    return { displayText: `${first} ${custom} ${second}`, first, second };
  }

  if (!second) {
    return { displayText: rawNames || first, first, second: null };
  }

  if (fmt === 'ampersand') {
    return { displayText: `${first} & ${second}`, first, second };
  }
  if (fmt === 'weds') {
    return { displayText: `${first} weds ${second}`, first, second };
  }
  return { displayText: `${first} and ${second}`, first, second };
}

export function isValidHttpUrl(raw?: string | null): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function formatEventDate(iso?: string | null, timeZone = 'Asia/Kolkata'): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timeZone || 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return parsed.toDateString();
  }
}

export * from './standard-theme';
export * from './template-config';
export * from './card-background';
export * from './hindu-wedding-designer';
export * from './envelope-studio';
export * from './cinematic-hero';
export * from './background-music';
export * from './brand';
export * from './v2-planning';
export * from './v2-budget';
export * from './v2-billing';
export * from './v2-agency';
export * from './v2-marketplace';
export * from './v2-automation';
export * from './v2-leads';

