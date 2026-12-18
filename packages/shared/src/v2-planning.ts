import type { EventTypeSlug, TaskPriority } from './index';

export enum EventOperationalStatus {
  PLANNING = 'PLANNING',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum RequirementStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  ARRANGED = 'ARRANGED',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
}

export enum EventVendorStatus {
  SHORTLISTED = 'SHORTLISTED',
  QUOTED = 'QUOTED',
  CONFIRMED = 'CONFIRMED',
  DECLINED = 'DECLINED',
  CANCELLED = 'CANCELLED',
}

export const V2_FEATURE_FLAG_KEYS = {
  CULTURAL_DECOUPLING: 'v2.culturalDecoupling',
  PLANNING_V2: 'v2.planningV2',
  MANUAL_VENDORS: 'v2.manualVendors',
  STRICT_ENTITLEMENTS: 'v2.strictEntitlements',
  CONTACT_INBOX: 'v2.contactInbox',
  BUDGET_CALCULATOR: 'v2.budgetCalculator',
  EXPENSE_LEDGER: 'v2.expenseLedger',
  LIVE_BILLING: 'v2.liveBilling',
  AGENCY_WORKSPACE: 'v2.agencyWorkspace',
  MARKETPLACE: 'v2.marketplace',
  AUTOMATION: 'v2.automation',
  AI_ASSISTANT: 'v2.aiAssistant',
} as const;

export const TRADITION_OPTIONS = [
  { code: 'NEUTRAL', label: 'Neutral / Modern Secular' },
  { code: 'HINDU', label: 'Hindu Wedding Tradition' },
  { code: 'MUSLIM', label: 'Muslim Wedding (Nikah / Walima)' },
  { code: 'CHRISTIAN', label: 'Christian Wedding Ceremony' },
  { code: 'SIKH', label: 'Sikh Wedding (Anand Karaj)' },
  { code: 'JAIN', label: 'Jain Wedding Tradition' },
  { code: 'INTERFAITH', label: 'Interfaith / Fusion Celebration' },
  { code: 'CIVIL', label: 'Civil Ceremony / Court Marriage' },
  { code: 'DESTINATION', label: 'Destination Celebration' },
] as const;

export type TraditionCode = (typeof TRADITION_OPTIONS)[number]['code'];

export const EXTENDED_TASK_CATEGORIES = [
  'Venue',
  'Decoration',
  'Catering',
  'Photography',
  'Entertainment',
  'Ceremony Arrangements',
  'Hospitality',
  'Transportation',
  'Guest Coordination',
  'Invitations',
  'Finance',
  'Technical Arrangements',
  'General Operations',
] as const;

export interface FunctionRequirementSeedItem {
  category: string;
  title: string;
  isRequired: boolean;
}

const FUNCTION_REQUIREMENTS_BY_KEY: Record<string, FunctionRequirementSeedItem[]> = {
  haldi: [
    { category: 'Venue', title: 'Outdoor/courtyard venue preparation & waterproof seating', isRequired: true },
    { category: 'Ceremony Arrangements', title: 'Haldi bowls, turmeric/sandalwood paste & floral platters', isRequired: true },
    { category: 'Decoration', title: 'Marigold & floral backdrop decoration', isRequired: true },
    { category: 'Entertainment', title: 'Sound system & daytime celebration playlist', isRequired: false },
    { category: 'Photography', title: 'Candid photography coverage', isRequired: true },
    { category: 'Catering', title: 'Welcome refreshments & daytime lunch menu', isRequired: true },
    { category: 'Guest Coordination', title: 'Floral accessories / dress-code welcome desk', isRequired: false },
    { category: 'General Operations', title: 'Post-ceremony cleanup & turnover crew', isRequired: true },
  ],
  mehendi: [
    { category: 'Ceremony Arrangements', title: 'Henna artists booking & seating bolsters', isRequired: true },
    { category: 'Decoration', title: 'Canopy drapes & floral swing/photo corner', isRequired: true },
    { category: 'Catering', title: 'High-tea snacks & chilled beverages', isRequired: true },
    { category: 'Photography', title: 'Detail & portrait photography', isRequired: true },
    { category: 'Entertainment', title: 'Folk musicians / acoustic music setup', isRequired: false },
  ],
  sangeet: [
    { category: 'Technical Arrangements', title: 'Stage rigging, truss & LED backdrop setup', isRequired: true },
    { category: 'Technical Arrangements', title: 'Professional sound system & wireless mics', isRequired: true },
    { category: 'Technical Arrangements', title: 'Stage & ambient lighting design', isRequired: true },
    { category: 'Entertainment', title: 'DJ / live band booking', isRequired: true },
    { category: 'Entertainment', title: 'Choreographer & family rehearsal schedule', isRequired: false },
    { category: 'Entertainment', title: 'Show cue sheet & performance audio tracks check', isRequired: true },
    { category: 'Photography', title: 'Photography & multi-cam videography', isRequired: true },
    { category: 'Catering', title: 'Gala dinner buffet & bar/mocktail service', isRequired: true },
    { category: 'General Operations', title: 'Technical sound-check rehearsal before doors open', isRequired: true },
  ],
  ceremony: [
    { category: 'Venue', title: 'Ceremony hall / outdoor lawn preparation', isRequired: true },
    { category: 'Ceremony Arrangements', title: 'Officiant / priest / celebrant confirmation', isRequired: true },
    { category: 'Ceremony Arrangements', title: 'Ceremonial stage / altar / mandap setup', isRequired: true },
    { category: 'Decoration', title: 'Floral aisle, stage & entrance arrangements', isRequired: true },
    { category: 'Guest Coordination', title: 'Guest seating layout & reserved family rows', isRequired: true },
    { category: 'Photography', title: 'Ceremony photography & traditional videography', isRequired: true },
    { category: 'Catering', title: 'Ceremonial feast / meal service', isRequired: true },
    { category: 'Transportation', title: 'Procession / VIP family vehicle coordination', isRequired: false },
    { category: 'Hospitality', title: 'Hospitality & elder assistance desk', isRequired: true },
  ],
  reception: [
    { category: 'Venue', title: 'Banquet hall seating & stage layout', isRequired: true },
    { category: 'Decoration', title: 'Evening floral centerpiece & lighting decor', isRequired: true },
    { category: 'Catering', title: 'Reception dinner & dessert counters', isRequired: true },
    { category: 'Photography', title: 'Couple portraits & stage photography', isRequired: true },
    { category: 'Entertainment', title: 'MC / background live instrumentalist', isRequired: false },
  ],
  generic: [
    { category: 'Venue', title: 'Confirm venue readiness & floor plan', isRequired: true },
    { category: 'Decoration', title: 'Floral / thematic decor installation', isRequired: true },
    { category: 'Catering', title: 'Confirm final guest headcount & meal menu', isRequired: true },
    { category: 'Photography', title: 'Photographer arrival & shot list brief', isRequired: true },
    { category: 'Guest Coordination', title: 'Welcome desk & signage placement', isRequired: false },
    { category: 'General Operations', title: 'Post-event pack-up & vendor sign-off', isRequired: true },
  ],
};

/**
 * Resolves neutral or function-appropriate operational requirement suggestions.
 */
export function getSuggestedRequirementsForFunction(title: string): FunctionRequirementSeedItem[] {
  const lower = title.toLowerCase();
  if (/haldi|pithi|maiyan/i.test(lower)) return FUNCTION_REQUIREMENTS_BY_KEY.haldi;
  if (/mehendi|mehndi|henna/i.test(lower)) return FUNCTION_REQUIREMENTS_BY_KEY.mehendi;
  if (/sangeet|musical|cocktail|dj|dance/i.test(lower)) return FUNCTION_REQUIREMENTS_BY_KEY.sangeet;
  if (/wedding|vivah|pheras|nikah|anand karaj|ceremony|vows|matrimony/i.test(lower)) {
    return FUNCTION_REQUIREMENTS_BY_KEY.ceremony;
  }
  if (/reception|walima|banquet|gala/i.test(lower)) return FUNCTION_REQUIREMENTS_BY_KEY.reception;
  return FUNCTION_REQUIREMENTS_BY_KEY.generic;
}

export interface ChecklistTemplateSeedDefinition {
  slug: string;
  name: string;
  eventType: EventTypeSlug | null;
  traditionCode: string | null;
  description: string;
  items: Array<{
    offsetDays: number;
    category: string;
    title: string;
    description?: string;
    priority: TaskPriority;
    functionMatchKey?: string;
  }>;
}

export const DEFAULT_CHECKLIST_TEMPLATES: ChecklistTemplateSeedDefinition[] = [
  {
    slug: 'universal-celebration-checklist',
    name: 'Universal Celebration Timeline (Neutral)',
    eventType: null,
    traditionCode: 'NEUTRAL',
    description:
      'Inclusive T-90 to Post-Event operational checklist adaptable to any celebration, culture, or gathering.',
    items: [
      { offsetDays: -90, category: 'Venue', title: 'Shortlist and confirm event venue & dates', priority: 'URGENT' as TaskPriority },
      { offsetDays: -90, category: 'General Operations', title: 'Finalize estimated guest count and celebration schedule', priority: 'HIGH' as TaskPriority },
      { offsetDays: -60, category: 'Catering', title: 'Finalize caterer, dietary options, and tasting session', priority: 'HIGH' as TaskPriority },
      { offsetDays: -60, category: 'Photography', title: 'Confirm photographer and videographer packages', priority: 'HIGH' as TaskPriority },
      { offsetDays: -60, category: 'Decoration', title: 'Approve decor moodboard and stage layout', priority: 'MEDIUM' as TaskPriority },
      { offsetDays: -30, category: 'Invitations', title: 'Publish digital invitation and send personalized household links', priority: 'HIGH' as TaskPriority },
      { offsetDays: -30, category: 'Hospitality', title: 'Confirm out-of-town accommodation blocks & arrival logistics', priority: 'MEDIUM' as TaskPriority },
      { offsetDays: -7, category: 'Guest Coordination', title: 'Lock final confirmed RSVP headcount with catering and venue', priority: 'URGENT' as TaskPriority },
      { offsetDays: -7, category: 'Technical Arrangements', title: 'Confirm sound, lighting, power backup, and run-sheet with vendors', priority: 'HIGH' as TaskPriority },
      { offsetDays: 0, category: 'General Operations', title: 'On-site vendor check-in, signage setup, and welcome desk opening', priority: 'URGENT' as TaskPriority },
      { offsetDays: 3, category: 'Finance', title: 'Complete final vendor reconciliations and post-event closure notes', priority: 'MEDIUM' as TaskPriority },
    ],
  },
  {
    slug: 'multi-function-wedding-checklist',
    name: 'Multi-Function Wedding Operations Plan',
    eventType: 'WEDDING' as EventTypeSlug,
    traditionCode: null,
    description:
      'Comprehensive multi-day wedding operations checklist covering pre-events, main ceremony, hospitality, and transport.',
    items: [
      { offsetDays: -90, category: 'Venue', title: 'Book primary ceremony & celebration venues with contingency rain plan', priority: 'URGENT' as TaskPriority },
      { offsetDays: -90, category: 'Ceremony Arrangements', title: 'Confirm ceremony officiant / priest / celebrant availability', priority: 'HIGH' as TaskPriority, functionMatchKey: 'ceremony' },
      { offsetDays: -60, category: 'Decoration', title: 'Confirm function-by-function decor themes & floral vendors', priority: 'HIGH' as TaskPriority },
      { offsetDays: -60, category: 'Entertainment', title: 'Book DJ, sound system, and optional choreographers', priority: 'MEDIUM' as TaskPriority, functionMatchKey: 'sangeet' },
      { offsetDays: -30, category: 'Invitations', title: 'Send personalized family invitations & open RSVP collection', priority: 'HIGH' as TaskPriority },
      { offsetDays: -30, category: 'Transportation', title: 'Plan airport/station pickup fleet and ceremony shuttle timings', priority: 'HIGH' as TaskPriority },
      { offsetDays: -7, category: 'Hospitality', title: 'Distribute rooming list, welcome hampers, and arrival desk roster', priority: 'HIGH' as TaskPriority },
      { offsetDays: -7, category: 'Catering', title: 'Share function-wise RSVP counts & special dietary notes with catering', priority: 'URGENT' as TaskPriority },
      { offsetDays: 0, category: 'General Operations', title: 'Execute day-of ceremony cue sheet and vendor arrival checks', priority: 'URGENT' as TaskPriority },
      { offsetDays: 2, category: 'Finance', title: 'Settle remaining vendor invoices and archive event records', priority: 'MEDIUM' as TaskPriority },
    ],
  },
];

export interface FunctionReadinessSummary {
  readinessPercent: number;
  activeTasks: number;
  completedTasks: number;
  blockedTasks: number;
  requiredItems: number;
  arrangedRequiredItems: number;
  confirmedVendors: number;
}

/**
 * Deterministic function readiness calculation (weighted tasks + required items, penalized when blocked).
 */
export function computeFunctionReadiness(input: {
  activeTasks: number;
  completedTasks: number;
  blockedTasks: number;
  requiredItems: number;
  arrangedRequiredItems: number;
  confirmedVendors: number;
}): FunctionReadinessSummary {
  const taskRatio = input.activeTasks === 0 ? 1 : input.completedTasks / input.activeTasks;
  const reqRatio = input.requiredItems === 0 ? 1 : input.arrangedRequiredItems / input.requiredItems;
  const hasAnythingTracked = input.activeTasks > 0 || input.requiredItems > 0;
  const rawScore = hasAnythingTracked
    ? 0.5 * taskRatio + 0.5 * reqRatio - (input.blockedTasks > 0 ? 0.15 : 0)
    : 0;
  const readinessPercent = Math.max(0, Math.min(100, Math.round(rawScore * 100)));
  return {
    readinessPercent,
    activeTasks: input.activeTasks,
    completedTasks: input.completedTasks,
    blockedTasks: input.blockedTasks,
    requiredItems: input.requiredItems,
    arrangedRequiredItems: input.arrangedRequiredItems,
    confirmedVendors: input.confirmedVendors,
  };
}
