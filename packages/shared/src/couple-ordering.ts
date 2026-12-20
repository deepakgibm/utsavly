export const INVITATION_HOST_SIDES = [
  'BRIDE_FAMILY',
  'GROOM_FAMILY',
  'BOTH_FAMILIES',
  'CUSTOM',
] as const;

export type InvitationHostSide = (typeof INVITATION_HOST_SIDES)[number];

export const INVITATION_HOST_SIDE_LABELS: Record<InvitationHostSide, string> = {
  BRIDE_FAMILY: "Bride's Family",
  GROOM_FAMILY: "Groom's Family",
  BOTH_FAMILIES: 'Both Families',
  CUSTOM: 'Custom',
};

export const COUPLE_NAME_ORDERS = ['BRIDE_FIRST', 'GROOM_FIRST'] as const;
export type CoupleNameOrder = (typeof COUPLE_NAME_ORDERS)[number];

export function normalizeInvitationHostSide(
  raw?: string | null,
): InvitationHostSide | null {
  if (!raw) return null;
  const up = raw.trim().toUpperCase();
  if ((INVITATION_HOST_SIDES as readonly string[]).includes(up)) {
    return up as InvitationHostSide;
  }
  return null;
}

export function normalizeCoupleNameOrder(raw?: string | null): CoupleNameOrder | null {
  if (!raw) return null;
  const up = raw.trim().toUpperCase();
  if (up === 'BRIDE_FIRST' || up === 'GROOM_FIRST') {
    return up;
  }
  return null;
}

/**
 * Resolves effective display order (Bride-first vs Groom-first) based on hostSide + explicit order.
 * - Bride's Family => always BRIDE_FIRST
 * - Groom's Family => always GROOM_FIRST
 * - Both Families / Custom => honors explicit order (defaulting to fallbackDefaultOrder)
 */
export function resolveEffectiveCoupleNameOrder(params: {
  hostSide?: string | null;
  coupleNameOrder?: string | null;
  fallbackOrder?: CoupleNameOrder;
}): CoupleNameOrder {
  const side = normalizeInvitationHostSide(params.hostSide);
  if (side === 'BRIDE_FAMILY') return 'BRIDE_FIRST';
  if (side === 'GROOM_FAMILY') return 'GROOM_FIRST';

  const explicit = normalizeCoupleNameOrder(params.coupleNameOrder);
  if (explicit) return explicit;
  return params.fallbackOrder ?? 'BRIDE_FIRST';
}

export function toggleCoupleNameOrder(order: CoupleNameOrder): CoupleNameOrder {
  return order === 'BRIDE_FIRST' ? 'GROOM_FIRST' : 'BRIDE_FIRST';
}

export interface OrderedCoupleNamesResult {
  firstName: string;
  secondName: string;
  combined: string;
  effectiveOrder: CoupleNameOrder;
  hostSide: InvitationHostSide | null;
}

/**
 * Formats display names cleanly without mutating underlying Bride / Groom identity fields.
 * For Events:
 *   honoreePrimaryName = Groom Name
 *   honoreeSecondaryName = Bride Name
 * If both hostSide and coupleNameOrder are null (legacy published invitations),
 * honors `preserveLegacyCoupleString` if supplied.
 */
export function resolveOrderedCoupleNames(params: {
  brideName?: string | null;
  groomName?: string | null;
  hostSide?: string | null;
  coupleNameOrder?: string | null;
  separator?: string;
  fallbackOrder?: CoupleNameOrder;
  fallbackCombined?: string | null;
  preserveLegacyWhenUnset?: boolean;
}): OrderedCoupleNamesResult {
  const bride = (params.brideName || '').trim();
  const groom = (params.groomName || '').trim();
  const sep = params.separator ?? '&';
  const hostSide = normalizeInvitationHostSide(params.hostSide);
  const explicitOrder = normalizeCoupleNameOrder(params.coupleNameOrder);

  // Preserve exact historical string for legacy untouched published invitations
  if (
    params.preserveLegacyWhenUnset &&
    !hostSide &&
    !explicitOrder &&
    params.fallbackCombined?.trim()
  ) {
    const raw = params.fallbackCombined.trim();
    const parts = raw
      .split(/\s+(?:&|weds|and|♡)\s+/i)
      .map((x) => x.trim())
      .filter(Boolean);
    return {
      firstName: parts[0] || groom || bride || raw,
      secondName: parts[1] || (parts[0] ? '' : bride),
      combined: raw,
      effectiveOrder: params.fallbackOrder ?? 'GROOM_FIRST',
      hostSide: null,
    };
  }

  const effectiveOrder = resolveEffectiveCoupleNameOrder({
    hostSide,
    coupleNameOrder: explicitOrder,
    fallbackOrder: params.fallbackOrder ?? 'BRIDE_FIRST',
  });

  if (bride && groom) {
    const firstName = effectiveOrder === 'BRIDE_FIRST' ? bride : groom;
    const secondName = effectiveOrder === 'BRIDE_FIRST' ? groom : bride;
    return {
      firstName,
      secondName,
      combined: `${firstName} ${sep} ${secondName}`,
      effectiveOrder,
      hostSide,
    };
  }

  const single = bride || groom || params.fallbackCombined?.trim() || 'Bride & Groom';
  return {
    firstName: single,
    secondName: '',
    combined: single,
    effectiveOrder,
    hostSide,
  };
}

export interface InvitationVariantSummary {
  id: string;
  eventId: string;
  variantKey: string;
  label: string;
  hostSide: InvitationHostSide;
  coupleNameOrder: CoupleNameOrder;
  overrides?: {
    headline?: string | null;
    subheadline?: string | null;
    invitationMessage?: string | null;
    familyBlessings?: string | null;
    coupleOrHostNames?: string | null;
    envelopeFamilyName?: string | null;
  };
  isDefault: boolean;
  isActive: boolean;
}

export const SAVE_THE_DATE_RSVP_STATUSES = [
  'PLANNING_TO_ATTEND',
  'TENTATIVE',
  'UNABLE_TO_ATTEND',
] as const;

export type SaveTheDateRsvpStatus = (typeof SAVE_THE_DATE_RSVP_STATUSES)[number];

export const SAVE_THE_DATE_RSVP_MODES = ['QUICK', 'COUNT', 'CUSTOM'] as const;
export type SaveTheDateRsvpMode = (typeof SAVE_THE_DATE_RSVP_MODES)[number];

export interface SaveTheDateRsvpQuestion {
  id: string;
  label: string;
  type: 'text' | 'yes_no' | 'select';
  required?: boolean;
  options?: string[];
}

export interface SaveTheDateRsvpConfig {
  mode: SaveTheDateRsvpMode;
  hideDeclineOption: boolean;
  allowPublicSubmissions: boolean;
  collectArrivalDate: boolean;
  collectMessage: boolean;
  confirmAttendingMessage: string;
  confirmTentativeMessage: string;
  confirmDeclineMessage: string;
  customQuestions: SaveTheDateRsvpQuestion[];
}

export const DEFAULT_SAVE_THE_DATE_RSVP_CONFIG: SaveTheDateRsvpConfig = {
  mode: 'COUNT',
  hideDeclineOption: false,
  allowPublicSubmissions: true,
  collectArrivalDate: false,
  collectMessage: true,
  confirmAttendingMessage:
    'Thank you for letting us know! We look forward to celebrating with you. Our formal invitation will follow soon.',
  confirmTentativeMessage:
    'Thank you for sharing your tentative plans! Our formal invitation will follow soon so you can confirm.',
  confirmDeclineMessage:
    'Thank you for letting us know. You will be missed, and we appreciate your warm wishes!',
  customQuestions: [],
};

export function normalizeSaveTheDateRsvpConfig(raw: unknown): SaveTheDateRsvpConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const mode =
    typeof src.mode === 'string' &&
    (SAVE_THE_DATE_RSVP_MODES as readonly string[]).includes(src.mode.toUpperCase())
      ? (src.mode.toUpperCase() as SaveTheDateRsvpMode)
      : DEFAULT_SAVE_THE_DATE_RSVP_CONFIG.mode;

  const rawQuestions = Array.isArray(src.customQuestions) ? src.customQuestions : [];
  const customQuestions: SaveTheDateRsvpQuestion[] = [];
  for (let idx = 0; idx < Math.min(rawQuestions.length, 6); idx += 1) {
    const q = rawQuestions[idx];
    const obj = q && typeof q === 'object' ? (q as Record<string, unknown>) : {};
    const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 140) : '';
    if (!label) continue;
    const type: SaveTheDateRsvpQuestion['type'] =
      obj.type === 'yes_no' || obj.type === 'select' ? obj.type : 'text';
    const options = Array.isArray(obj.options)
      ? obj.options
          .map((o) => (typeof o === 'string' ? o.trim().slice(0, 60) : ''))
          .filter(Boolean)
          .slice(0, 8)
      : undefined;
    customQuestions.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 48)
          : `q_${idx + 1}`,
      label,
      type,
      required: Boolean(obj.required),
      options,
    });
  }

  return {
    mode,
    hideDeclineOption: Boolean(src.hideDeclineOption),
    allowPublicSubmissions:
      src.allowPublicSubmissions === undefined ? true : Boolean(src.allowPublicSubmissions),
    collectArrivalDate: Boolean(src.collectArrivalDate),
    collectMessage: src.collectMessage === undefined ? true : Boolean(src.collectMessage),
    confirmAttendingMessage:
      typeof src.confirmAttendingMessage === 'string' && src.confirmAttendingMessage.trim()
        ? src.confirmAttendingMessage.trim().slice(0, 320)
        : DEFAULT_SAVE_THE_DATE_RSVP_CONFIG.confirmAttendingMessage,
    confirmTentativeMessage:
      typeof src.confirmTentativeMessage === 'string' && src.confirmTentativeMessage.trim()
        ? src.confirmTentativeMessage.trim().slice(0, 320)
        : DEFAULT_SAVE_THE_DATE_RSVP_CONFIG.confirmTentativeMessage,
    confirmDeclineMessage:
      typeof src.confirmDeclineMessage === 'string' && src.confirmDeclineMessage.trim()
        ? src.confirmDeclineMessage.trim().slice(0, 320)
        : DEFAULT_SAVE_THE_DATE_RSVP_CONFIG.confirmDeclineMessage,
    customQuestions,
  };
}
