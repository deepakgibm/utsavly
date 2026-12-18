import type { EventTypeSlug } from './index';

export enum BudgetServiceTier {
  BUDGET = 'BUDGET',
  STANDARD = 'STANDARD',
  PREMIUM = 'PREMIUM',
  LUXURY = 'LUXURY',
}

export enum RateUnitType {
  PER_GUEST = 'PER_GUEST',
  PER_GUEST_PER_DAY = 'PER_GUEST_PER_DAY',
  PER_ROOM_NIGHT = 'PER_ROOM_NIGHT',
  PER_FUNCTION = 'PER_FUNCTION',
  PER_DAY = 'PER_DAY',
  FLAT_EVENT = 'FLAT_EVENT',
}

export enum FinancialScope {
  EVENT = 'EVENT',
  FUNCTION = 'FUNCTION',
}

export enum ExpenseStatus {
  PLANNED = 'PLANNED',
  QUOTED = 'QUOTED',
  COMMITTED = 'COMMITTED',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
}

export enum PaymentRecordType {
  DEPOSIT = 'DEPOSIT',
  MILESTONE = 'MILESTONE',
  BALANCE = 'BALANCE',
  REFUND = 'REFUND',
  ADJUSTMENT = 'ADJUSTMENT',
}

export enum PaymentMethod {
  UPI = 'UPI',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CARD = 'CARD',
  CASH = 'CASH',
  CHEQUE = 'CHEQUE',
  OTHER = 'OTHER',
}

export enum PaymentRecordStatus {
  RECORDED = 'RECORDED',
  VOIDED = 'VOIDED',
}

export type RateSourceKind =
  | 'CITY_MATCH'
  | 'STATE_FALLBACK'
  | 'NATIONAL_FALLBACK'
  | 'CUSTOM_OVERRIDE'
  | 'MISSING_RATE';

/**
 * Pure integer minor-unit (paise/cents) helpers to guarantee deterministic financial math.
 */
export function toMinorUnits(amount: number | string | null | undefined): number {
  if (amount === null || amount === undefined || amount === '') return 0;
  const num = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100);
}

export function fromMinorUnits(minor: number): number {
  return Math.round(minor) / 100;
}

export function multiplyPercentMinor(baseMinor: number, percent: number): number {
  if (!Number.isFinite(baseMinor) || !Number.isFinite(percent) || percent <= 0) return 0;
  // Half-up rounding on integer basis points (percent * 100) without shifting exact integers
  const bps = Math.round(percent * 100);
  return Math.floor((baseMinor * bps + 5000) / 10000);
}

export function multiplyQuantityRateMinor(quantity: number, unitRate: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitRate) || quantity <= 0 || unitRate <= 0) {
    return 0;
  }
  const unitMinor = toMinorUnits(unitRate);
  return Math.round((quantity * unitMinor) + Number.EPSILON);
}

export interface BudgetRateCardEntry {
  id?: string;
  country: string;
  state?: string | null;
  city?: string | null;
  currency: string;
  eventType?: EventTypeSlug | null;
  category: string;
  itemKey: string;
  label: string;
  serviceTier: BudgetServiceTier;
  scopeType: FinancialScope;
  unitType: RateUnitType;
  minRate: number;
  typicalRate: number;
  maxRate: number;
  sourceLabel: string;
  sourceUpdatedAt?: string | Date;
  notes?: string | null;
  isActive?: boolean;
}

export interface CalculatorFunctionInput {
  eventFunctionId?: string | null;
  title: string;
  guestCount?: number | null;
  mealsEnabled?: boolean;
  venueEnabled?: boolean;
  decorEnabled?: boolean;
  entertainmentEnabled?: boolean;
}

export interface CalculatorLineOverrideInput {
  itemKey: string;
  eventFunctionId?: string | null;
  functionTitle?: string | null;
  isIncluded?: boolean;
  customUnitRate?: number | null;
  customQuantity?: number | null;
}

export interface BudgetEstimateRequestInput {
  country: string;
  state?: string | null;
  city?: string | null;
  currency: string;
  serviceTier: BudgetServiceTier;
  eventType?: EventTypeSlug | null;
  daysCount: number;
  guestCount: number;
  roomsCount?: number;
  nightsCount?: number;
  includeAccommodation?: boolean;
  includeTransport?: boolean;
  includePhotoVideo?: boolean;
  includeEventWideAttire?: boolean;
  contingencyPercent?: number;
  taxPercent?: number;
  functions: CalculatorFunctionInput[];
  overrides?: CalculatorLineOverrideInput[];
}

export interface CalculatedBudgetLine {
  rateCardId?: string | null;
  eventFunctionId?: string | null;
  functionTitle?: string | null;
  scopeType: FinancialScope;
  category: string;
  itemKey: string;
  label: string;
  unitType: RateUnitType;
  quantity: number;
  rateSourceKind: RateSourceKind;
  rateSourceLabel: string | null;
  rateSnapshotAt: string | null;
  unitRateMin: number;
  unitRateTypical: number;
  unitRateMax: number;
  customUnitRate: number | null;
  lineTotalMin: number;
  lineTotalTypical: number;
  lineTotalMax: number;
  isIncluded: boolean;
}

export interface CalculatedBudgetResult {
  country: string;
  state: string | null;
  city: string | null;
  currency: string;
  serviceTier: BudgetServiceTier;
  daysCount: number;
  guestCount: number;
  roomsCount: number;
  nightsCount: number;
  contingencyPercent: number;
  taxPercent: number;
  subtotalMin: number;
  subtotalTypical: number;
  subtotalMax: number;
  contingencyAmount: number;
  taxAmount: number;
  totalMin: number;
  totalTypical: number;
  totalMax: number;
  perGuestTypical: number | null;
  perDayTypical: number | null;
  categoryBreakdown: Array<{ category: string; min: number; typical: number; max: number }>;
  functionBreakdown: Array<{ functionTitle: string; eventFunctionId?: string | null; min: number; typical: number; max: number }>;
  assumptionsUsed: string[];
  missingRatesCount: number;
  lines: CalculatedBudgetLine[];
}

const norm = (val?: string | null) => (val || '').trim().toLowerCase();

export function resolveRateCardMatch(
  cards: BudgetRateCardEntry[],
  criteria: {
    country: string;
    state?: string | null;
    city?: string | null;
    currency: string;
    serviceTier: BudgetServiceTier;
    itemKey: string;
  },
): { card: BudgetRateCardEntry | null; sourceKind: RateSourceKind } {
  const pool = cards.filter(
    (c) =>
      c.isActive !== false &&
      c.itemKey === criteria.itemKey &&
      c.serviceTier === criteria.serviceTier &&
      norm(c.currency) === norm(criteria.currency) &&
      norm(c.country) === norm(criteria.country),
  );

  const cityNorm = norm(criteria.city);
  const stateNorm = norm(criteria.state);

  if (cityNorm) {
    const cityMatch = pool.find(
      (c) => norm(c.city) === cityNorm && (!stateNorm || !c.state || norm(c.state) === stateNorm),
    );
    if (cityMatch) return { card: cityMatch, sourceKind: 'CITY_MATCH' };
  }

  if (stateNorm) {
    const stateMatch = pool.find((c) => !norm(c.city) && norm(c.state) === stateNorm);
    if (stateMatch) return { card: stateMatch, sourceKind: 'STATE_FALLBACK' };
  }

  const nationalMatch = pool.find((c) => !norm(c.city) && !norm(c.state));
  if (nationalMatch) return { card: nationalMatch, sourceKind: 'NATIONAL_FALLBACK' };

  return { card: null, sourceKind: 'MISSING_RATE' };
}

export interface CatalogSpec {
  itemKey: string;
  label: string;
  category: string;
  scopeType: FinancialScope;
  unitType: RateUnitType;
}

export const CALCULATOR_CATALOG_ITEMS: CatalogSpec[] = [
  {
    itemKey: 'venue_function_rental',
    label: 'Ceremony / Function Venue Hire',
    category: 'Venue',
    scopeType: FinancialScope.FUNCTION,
    unitType: RateUnitType.PER_FUNCTION,
  },
  {
    itemKey: 'catering_plate',
    label: 'Catering & Beverage Service',
    category: 'Catering',
    scopeType: FinancialScope.FUNCTION,
    unitType: RateUnitType.PER_GUEST,
  },
  {
    itemKey: 'decor_function',
    label: 'Floral, Stage & Ambient Decor',
    category: 'Decoration',
    scopeType: FinancialScope.FUNCTION,
    unitType: RateUnitType.PER_FUNCTION,
  },
  {
    itemKey: 'entertainment_av',
    label: 'DJ, Sound, Lighting & Entertainment',
    category: 'Entertainment',
    scopeType: FinancialScope.FUNCTION,
    unitType: RateUnitType.PER_FUNCTION,
  },
  {
    itemKey: 'photography_event_package',
    label: 'Shared Event-Wide Photography & Film Package',
    category: 'Photography',
    scopeType: FinancialScope.EVENT,
    unitType: RateUnitType.PER_DAY,
  },
  {
    itemKey: 'accommodation_rooms',
    label: 'Guest Rooms & Hospitality Block',
    category: 'Accommodation',
    scopeType: FinancialScope.EVENT,
    unitType: RateUnitType.PER_ROOM_NIGHT,
  },
  {
    itemKey: 'transport_logistics',
    label: 'Airport Pickups & Local Fleet Logistics',
    category: 'Transportation',
    scopeType: FinancialScope.EVENT,
    unitType: RateUnitType.PER_DAY,
  },
  {
    itemKey: 'invitations_branding',
    label: 'Digital & Print Invitations / Stationery',
    category: 'Invitations',
    scopeType: FinancialScope.EVENT,
    unitType: RateUnitType.FLAT_EVENT,
  },
];

export function calculateBudgetEstimate(
  input: BudgetEstimateRequestInput,
  rateCards: BudgetRateCardEntry[],
): CalculatedBudgetResult {
  const daysCount = Math.max(1, Math.floor(input.daysCount || 1));
  const guestCount = Math.max(0, Math.floor(input.guestCount || 0));
  const roomsCount = Math.max(0, Math.floor(input.roomsCount || 0));
  const nightsCount = Math.max(0, Math.floor(input.nightsCount || 0));
  const contingencyPercent = Math.min(50, Math.max(0, Number(input.contingencyPercent ?? 10)));
  const taxPercent = Math.min(40, Math.max(0, Number(input.taxPercent ?? 0)));
  const overrides = input.overrides || [];

  const functions =
    input.functions.length > 0
      ? input.functions
      : [{ eventFunctionId: null, title: 'Main Celebration', guestCount }];

  const findOverride = (itemKey: string, fn?: CalculatorFunctionInput) =>
    overrides.find(
      (o) =>
        o.itemKey === itemKey &&
        ((!fn && !o.eventFunctionId && !o.functionTitle) ||
          (fn &&
            ((fn.eventFunctionId && o.eventFunctionId === fn.eventFunctionId) ||
              (!o.eventFunctionId && norm(o.functionTitle) === norm(fn.title))))),
    );

  const lines: CalculatedBudgetLine[] = [];
  const assumptions = new Set<string>();
  let missingRatesCount = 0;

  const pushLine = (spec: CatalogSpec, defaultQty: number, fn?: CalculatorFunctionInput) => {
    const ov = findOverride(spec.itemKey, fn);
    const isIncluded = ov?.isIncluded ?? true;
    const qty =
      ov?.customQuantity !== undefined && ov.customQuantity !== null
        ? Math.max(0, Number(ov.customQuantity))
        : defaultQty;

    const match = resolveRateCardMatch(rateCards, {
      country: input.country || 'IN',
      state: input.state,
      city: input.city,
      currency: input.currency || 'INR',
      serviceTier: input.serviceTier || BudgetServiceTier.STANDARD,
      itemKey: spec.itemKey,
    });

    let sourceKind = match.sourceKind;
    const minRate = match.card ? match.card.minRate : 0;
    const typicalRate = match.card ? match.card.typicalRate : 0;
    const maxRate = match.card ? match.card.maxRate : 0;
    const customRate =
      ov?.customUnitRate !== undefined && ov.customUnitRate !== null
        ? Math.max(0, Number(ov.customUnitRate))
        : null;

    if (customRate !== null) {
      sourceKind = 'CUSTOM_OVERRIDE';
    } else if (sourceKind === 'MISSING_RATE') {
      if (isIncluded && qty > 0) missingRatesCount += 1;
      assumptions.add(
        `No benchmark card found for "${spec.label}" in ${input.city || input.country} (${input.currency}); enter a custom override if required.`,
      );
    } else if (sourceKind === 'STATE_FALLBACK') {
      assumptions.add(
        `City rate unavailable for ${input.city || 'selected city'}; using ${input.state || ''} state benchmark for ${spec.label}.`,
      );
    } else if (sourceKind === 'NATIONAL_FALLBACK') {
      assumptions.add(
        `City rate unavailable for ${input.city || 'selected city'}; using national benchmark for ${spec.label}.`,
      );
    }

    const effMin = customRate !== null ? customRate : minRate;
    const effTyp = customRate !== null ? customRate : typicalRate;
    const effMax = customRate !== null ? customRate : maxRate;

    const lineMinMinor = isIncluded ? multiplyQuantityRateMinor(qty, effMin) : 0;
    const lineTypMinor = isIncluded ? multiplyQuantityRateMinor(qty, effTyp) : 0;
    const lineMaxMinor = isIncluded ? multiplyQuantityRateMinor(qty, effMax) : 0;

    lines.push({
      rateCardId: match.card?.id || null,
      eventFunctionId: fn?.eventFunctionId || null,
      functionTitle: fn ? fn.title : null,
      scopeType: spec.scopeType,
      category: spec.category,
      itemKey: spec.itemKey,
      label: fn ? `${fn.title} — ${spec.label}` : spec.label,
      unitType: spec.unitType,
      quantity: qty,
      rateSourceKind: sourceKind,
      rateSourceLabel: match.card?.sourceLabel || (customRate !== null ? 'Custom Organizer Input' : null),
      rateSnapshotAt: match.card?.sourceUpdatedAt
        ? new Date(match.card.sourceUpdatedAt).toISOString()
        : null,
      unitRateMin: fromMinorUnits(toMinorUnits(minRate)),
      unitRateTypical: fromMinorUnits(toMinorUnits(typicalRate)),
      unitRateMax: fromMinorUnits(toMinorUnits(maxRate)),
      customUnitRate: customRate !== null ? fromMinorUnits(toMinorUnits(customRate)) : null,
      lineTotalMin: fromMinorUnits(lineMinMinor),
      lineTotalTypical: fromMinorUnits(lineTypMinor),
      lineTotalMax: fromMinorUnits(lineMaxMinor),
      isIncluded,
    });
  };

  // Function-scoped lines (each function individually sized; never double-counts event-wide packages)
  for (const fn of functions) {
    const fnGuests =
      fn.guestCount !== undefined && fn.guestCount !== null
        ? Math.max(0, Math.floor(fn.guestCount))
        : guestCount;
    if (fn.venueEnabled !== false) {
      pushLine(CALCULATOR_CATALOG_ITEMS[0], 1, fn);
    }
    if (fn.mealsEnabled !== false) {
      pushLine(CALCULATOR_CATALOG_ITEMS[1], fnGuests, fn);
    }
    if (fn.decorEnabled !== false) {
      pushLine(CALCULATOR_CATALOG_ITEMS[2], 1, fn);
    }
    if (fn.entertainmentEnabled !== false) {
      pushLine(CALCULATOR_CATALOG_ITEMS[3], 1, fn);
    }
  }

  // Event-wide shared packages (counted ONCE per event regardless of function count)
  if (input.includePhotoVideo !== false) {
    pushLine(CALCULATOR_CATALOG_ITEMS[4], daysCount);
  }
  if (input.includeAccommodation !== false && roomsCount * nightsCount > 0) {
    pushLine(CALCULATOR_CATALOG_ITEMS[5], roomsCount * nightsCount);
  }
  if (input.includeTransport !== false) {
    pushLine(CALCULATOR_CATALOG_ITEMS[6], daysCount);
  }
  if (input.includeEventWideAttire !== false) {
    pushLine(CALCULATOR_CATALOG_ITEMS[7], 1);
  }

  if (guestCount === 0) {
    assumptions.add('Guest count is 0: per-guest line items evaluate to 0.00 cleanly.');
  }
  assumptions.add(
    `Contingency (${contingencyPercent}%) and optional tax (${taxPercent}%) apply directly to the base subtotal (contingency is untaxed).`,
  );

  let subMinMinor = 0;
  let subTypMinor = 0;
  let subMaxMinor = 0;

  const catMap = new Map<string, { min: number; typ: number; max: number }>();
  const fnMap = new Map<string, { eventFunctionId?: string | null; min: number; typ: number; max: number }>();

  for (const line of lines) {
    if (!line.isIncluded) continue;
    const minM = toMinorUnits(line.lineTotalMin);
    const typM = toMinorUnits(line.lineTotalTypical);
    const maxM = toMinorUnits(line.lineTotalMax);

    subMinMinor += minM;
    subTypMinor += typM;
    subMaxMinor += maxM;

    const c = catMap.get(line.category) || { min: 0, typ: 0, max: 0 };
    c.min += minM;
    c.typ += typM;
    c.max += maxM;
    catMap.set(line.category, c);

    const fnKey = line.scopeType === FinancialScope.FUNCTION && line.functionTitle
      ? line.functionTitle
      : 'Shared Event-Wide Services';
    const f = fnMap.get(fnKey) || { eventFunctionId: line.eventFunctionId, min: 0, typ: 0, max: 0 };
    f.min += minM;
    f.typ += typM;
    f.max += maxM;
    fnMap.set(fnKey, f);
  }

  const contMinMinor = multiplyPercentMinor(subMinMinor, contingencyPercent);
  const contTypMinor = multiplyPercentMinor(subTypMinor, contingencyPercent);
  const contMaxMinor = multiplyPercentMinor(subMaxMinor, contingencyPercent);

  const taxMinMinor = multiplyPercentMinor(subMinMinor, taxPercent);
  const taxTypMinor = multiplyPercentMinor(subTypMinor, taxPercent);
  const taxMaxMinor = multiplyPercentMinor(subMaxMinor, taxPercent);

  const totMinMinor = subMinMinor + contMinMinor + taxMinMinor;
  const totTypMinor = subTypMinor + contTypMinor + taxTypMinor;
  const totMaxMinor = subMaxMinor + contMaxMinor + taxMaxMinor;

  return {
    country: input.country || 'IN',
    state: input.state || null,
    city: input.city || null,
    currency: (input.currency || 'INR').toUpperCase(),
    serviceTier: input.serviceTier || BudgetServiceTier.STANDARD,
    daysCount,
    guestCount,
    roomsCount,
    nightsCount,
    contingencyPercent,
    taxPercent,
    subtotalMin: fromMinorUnits(subMinMinor),
    subtotalTypical: fromMinorUnits(subTypMinor),
    subtotalMax: fromMinorUnits(subMaxMinor),
    contingencyAmount: fromMinorUnits(contTypMinor),
    taxAmount: fromMinorUnits(taxTypMinor),
    totalMin: fromMinorUnits(totMinMinor),
    totalTypical: fromMinorUnits(totTypMinor),
    totalMax: fromMinorUnits(totMaxMinor),
    perGuestTypical: guestCount > 0 ? fromMinorUnits(Math.round(totTypMinor / guestCount)) : null,
    perDayTypical: fromMinorUnits(Math.round(totTypMinor / daysCount)),
    categoryBreakdown: Array.from(catMap.entries()).map(([category, v]) => ({
      category,
      min: fromMinorUnits(v.min),
      typical: fromMinorUnits(v.typ),
      max: fromMinorUnits(v.max),
    })),
    functionBreakdown: Array.from(fnMap.entries()).map(([functionTitle, v]) => ({
      functionTitle,
      eventFunctionId: v.eventFunctionId || null,
      min: fromMinorUnits(v.min),
      typical: fromMinorUnits(v.typ),
      max: fromMinorUnits(v.max),
    })),
    assumptionsUsed: Array.from(assumptions),
    missingRatesCount,
    lines,
  };
}

/**
 * Deterministic expense reconciliation: handles partial payments, refunds, voided entries, overpayments, and cancelled sunk costs.
 */
export function computeExpenseReconciliation(input: {
  status: ExpenseStatus;
  plannedAmount: number;
  estimatedAmount: number;
  quotedAmount?: number | null;
  agreedAmount?: number | null;
  payments: Array<{
    paymentType: PaymentRecordType;
    status: PaymentRecordStatus;
    amount: number;
  }>;
}): {
  committedAmount: number;
  netPaid: number;
  outstanding: number;
  overpaidAmount: number;
  sunkPaidOnCancelled: number;
  suggestedStatus: ExpenseStatus;
} {
  let paidInMinor = 0;
  let refundMinor = 0;

  for (const p of input.payments) {
    if (p.status !== PaymentRecordStatus.RECORDED) continue;
    const amt = Math.max(0, toMinorUnits(p.amount));
    if (p.paymentType === PaymentRecordType.REFUND) {
      refundMinor += amt;
    } else {
      paidInMinor += amt;
    }
  }

  const netPaidMinor = paidInMinor - refundMinor;
  if (input.status === ExpenseStatus.CANCELLED) {
    return {
      committedAmount: 0,
      netPaid: fromMinorUnits(netPaidMinor),
      outstanding: 0,
      overpaidAmount: 0,
      sunkPaidOnCancelled: netPaidMinor > 0 ? fromMinorUnits(netPaidMinor) : 0,
      suggestedStatus: ExpenseStatus.CANCELLED,
    };
  }

  const isCommittedState =
    input.status === ExpenseStatus.COMMITTED ||
    input.status === ExpenseStatus.PARTIALLY_PAID ||
    input.status === ExpenseStatus.PAID;

  const targetMinor =
    input.agreedAmount !== null && input.agreedAmount !== undefined
      ? toMinorUnits(input.agreedAmount)
      : input.quotedAmount !== null && input.quotedAmount !== undefined
        ? toMinorUnits(input.quotedAmount)
        : toMinorUnits(input.estimatedAmount);

  const committedMinor = isCommittedState ? targetMinor : 0;
  const outstandingMinor = committedMinor > 0 ? Math.max(0, committedMinor - netPaidMinor) : 0;
  const overpaidMinor = committedMinor > 0 ? Math.max(0, netPaidMinor - committedMinor) : 0;

  let suggestedStatus = input.status;
  if (isCommittedState && committedMinor > 0) {
    if (netPaidMinor >= committedMinor) {
      suggestedStatus = ExpenseStatus.PAID;
    } else if (netPaidMinor > 0) {
      suggestedStatus = ExpenseStatus.PARTIALLY_PAID;
    } else {
      suggestedStatus = ExpenseStatus.COMMITTED;
    }
  }

  return {
    committedAmount: fromMinorUnits(committedMinor),
    netPaid: fromMinorUnits(netPaidMinor),
    outstanding: fromMinorUnits(outstandingMinor),
    overpaidAmount: fromMinorUnits(overpaidMinor),
    sunkPaidOnCancelled: 0,
    suggestedStatus,
  };
}

/**
 * Initial reference benchmark catalog for India across National Fallback & key cities.
 * Tagged "Hamara Utsav Benchmark Catalog" — admins can manage or adjust in /super-admin/rate-cards.
 */
function buildTierCards(
  country: string,
  state: string | null,
  city: string | null,
  tier: BudgetServiceTier,
  rates: Record<string, [number, number, number]>,
): BudgetRateCardEntry[] {
  return CALCULATOR_CATALOG_ITEMS.filter((spec) => rates[spec.itemKey]).map((spec) => {
    const [minRate, typicalRate, maxRate] = rates[spec.itemKey];
    return {
      country,
      state,
      city,
      currency: 'INR',
      category: spec.category,
      itemKey: spec.itemKey,
      label: spec.label,
      serviceTier: tier,
      scopeType: spec.scopeType,
      unitType: spec.unitType,
      minRate,
      typicalRate,
      maxRate,
      sourceLabel: 'Hamara Utsav Benchmark Catalog',
      isActive: true,
    };
  });
}

export const DEFAULT_BUDGET_RATE_CARDS: BudgetRateCardEntry[] = [
  // National India Fallbacks (city: null, state: null)
  ...buildTierCards('IN', null, null, BudgetServiceTier.BUDGET, {
    venue_function_rental: [35000, 60000, 95000],
    catering_plate: [650, 900, 1200],
    decor_function: [25000, 45000, 75000],
    entertainment_av: [15000, 28000, 45000],
    photography_event_package: [25000, 40000, 60000],
    accommodation_rooms: [2800, 4200, 6000],
    transport_logistics: [8000, 15000, 25000],
    invitations_branding: [2500, 6000, 12000],
  }),
  ...buildTierCards('IN', null, null, BudgetServiceTier.STANDARD, {
    venue_function_rental: [90000, 150000, 220000],
    catering_plate: [1100, 1500, 2000],
    decor_function: [60000, 100000, 160000],
    entertainment_av: [30000, 55000, 85000],
    photography_event_package: [45000, 75000, 110000],
    accommodation_rooms: [4500, 7000, 10000],
    transport_logistics: [15000, 28000, 45000],
    invitations_branding: [8000, 18000, 35000],
  }),
  ...buildTierCards('IN', null, null, BudgetServiceTier.PREMIUM, {
    venue_function_rental: [220000, 350000, 550000],
    catering_plate: [2000, 2800, 3800],
    decor_function: [150000, 250000, 400000],
    entertainment_av: [75000, 130000, 220000],
    photography_event_package: [90000, 145000, 220000],
    accommodation_rooms: [8500, 13000, 19000],
    transport_logistics: [30000, 55000, 90000],
    invitations_branding: [25000, 50000, 85000],
  }),
  ...buildTierCards('IN', null, null, BudgetServiceTier.LUXURY, {
    venue_function_rental: [500000, 850000, 1400000],
    catering_plate: [3800, 5200, 7500],
    decor_function: [350000, 600000, 1000000],
    entertainment_av: [180000, 320000, 550000],
    photography_event_package: [180000, 280000, 450000],
    accommodation_rooms: [18000, 28000, 45000],
    transport_logistics: [65000, 110000, 180000],
    invitations_branding: [60000, 120000, 220000],
  }),
  // Jaipur & Udaipur City Benchmarks (Standard + Premium)
  ...buildTierCards('IN', 'Rajasthan', 'Jaipur', BudgetServiceTier.STANDARD, {
    venue_function_rental: [120000, 190000, 280000],
    catering_plate: [1300, 1750, 2300],
    decor_function: [80000, 135000, 200000],
    entertainment_av: [40000, 65000, 95000],
    photography_event_package: [55000, 85000, 125000],
    accommodation_rooms: [6000, 9000, 13000],
    transport_logistics: [20000, 35000, 55000],
    invitations_branding: [10000, 22000, 40000],
  }),
  ...buildTierCards('IN', 'Rajasthan', 'Udaipur', BudgetServiceTier.LUXURY, {
    venue_function_rental: [650000, 1100000, 1800000],
    catering_plate: [4500, 6200, 9000],
    decor_function: [450000, 750000, 1250000],
    entertainment_av: [220000, 380000, 650000],
    photography_event_package: [220000, 340000, 520000],
    accommodation_rooms: [24000, 36000, 58000],
    transport_logistics: [80000, 135000, 210000],
    invitations_branding: [75000, 140000, 260000],
  }),
  // Mumbai City Benchmarks (Standard + Premium)
  ...buildTierCards('IN', 'Maharashtra', 'Mumbai', BudgetServiceTier.STANDARD, {
    venue_function_rental: [160000, 240000, 350000],
    catering_plate: [1500, 2000, 2600],
    decor_function: [90000, 150000, 220000],
    entertainment_av: [45000, 75000, 110000],
    photography_event_package: [60000, 95000, 140000],
    accommodation_rooms: [7500, 11000, 16000],
    transport_logistics: [22000, 40000, 65000],
    invitations_branding: [12000, 25000, 45000],
  }),
  ...buildTierCards('IN', 'Maharashtra', 'Mumbai', BudgetServiceTier.PREMIUM, {
    venue_function_rental: [320000, 500000, 750000],
    catering_plate: [2500, 3400, 4600],
    decor_function: [200000, 320000, 500000],
    entertainment_av: [95000, 160000, 260000],
    photography_event_package: [110000, 175000, 260000],
    accommodation_rooms: [12000, 18000, 26000],
    transport_logistics: [40000, 70000, 110000],
    invitations_branding: [30000, 60000, 100000],
  }),
];
