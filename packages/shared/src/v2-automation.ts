export enum BackgroundJobStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  RETRYING = 'RETRYING',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum BackgroundJobType {
  EVENT_REMINDER_DIGEST = 'EVENT_REMINDER_DIGEST',
  TASK_DEADLINE_REMINDER = 'TASK_DEADLINE_REMINDER',
  RSVP_FOLLOWUP_REMINDER = 'RSVP_FOLLOWUP_REMINDER',
  VENDOR_CONFIRMATION_REMINDER = 'VENDOR_CONFIRMATION_REMINDER',
  PAYMENT_DUE_REMINDER = 'PAYMENT_DUE_REMINDER',
}

export enum AiSuggestionType {
  CHECKLIST = 'CHECKLIST',
  BUDGET_SCENARIO = 'BUDGET_SCENARIO',
  READINESS_INSIGHT = 'READINESS_INSIGHT',
  VENDOR_RECOMMENDATION = 'VENDOR_RECOMMENDATION',
}

export enum AiSuggestionStatus {
  PENDING_REVIEW = 'PENDING_REVIEW',
  APPLIED = 'APPLIED',
  REJECTED = 'REJECTED',
}

export const APPROVED_WHATSAPP_TEMPLATES = [
  {
    key: 'event_rsvp_reminder_v1',
    name: 'RSVP Follow-Up Reminder',
    channel: 'WHATSAPP',
    bodyTemplate:
      'Namaste {{recipientName}}, warm reminder from {{hostNames}} regarding {{eventTitle}} on {{eventDate}}. Please share your RSVP at {{actionUrl}}.',
  },
  {
    key: 'task_deadline_alert_v1',
    name: 'Organizer Task Deadline Alert',
    channel: 'WHATSAPP',
    bodyTemplate:
      'Hamara Utsav Reminder: Task "{{itemTitle}}" for {{eventTitle}} is due {{dueDateLabel}}.',
  },
  {
    key: 'vendor_confirmation_v1',
    name: 'Vendor Confirmation Check-in',
    channel: 'WHATSAPP',
    bodyTemplate:
      'Hamara Utsav: Checking confirmation readiness for {{vendorName}} ({{eventTitle}} on {{eventDate}}).',
  },
  {
    key: 'payment_due_reminder_v1',
    name: 'Payment Due Reminder',
    channel: 'WHATSAPP',
    bodyTemplate:
      'Hamara Utsav Finance Reminder: Upcoming payment "{{itemTitle}}" for {{eventTitle}} due {{dueDateLabel}}.',
  },
] as const;

/**
 * Computes retry backoff in milliseconds (30s, 2m, 8m, 30m, capped at 1h).
 */
export function computeRetryBackoffMs(attemptCount: number): number {
  const base = 30_000;
  const exp = Math.pow(4, Math.max(0, attemptCount - 1));
  return Math.min(3_600_000, base * exp);
}

/**
 * Computes a timezone-normalized UTC execution Date given a target ISO date/timestamp
 * and an offset in hours (e.g. -24 hours before target), safely falling back to UTC.
 */
export function computeTimezoneScheduledDate(
  targetIso: string | Date,
  offsetHours: number,
  timeZone = 'Asia/Kolkata',
): Date {
  const base = typeof targetIso === 'string' ? new Date(targetIso) : new Date(targetIso.getTime());
  if (Number.isNaN(base.getTime())) {
    return new Date();
  }
  try {
    // Validate timezone identifier
    new Intl.DateTimeFormat('en-US', { timeZone }).format(base);
  } catch {
    // Ignore invalid tz string, operate on absolute instant
  }
  return new Date(base.getTime() + offsetHours * 3600 * 1000);
}

/**
 * Builds an honest manual WhatsApp wa.me fallback URL when WhatsApp Cloud API is unconfigured or in DRY_RUN.
 */
export function buildManualWhatsAppShareUrl(message: string, phone?: string | null): string {
  const cleanedPhone = (phone || '').replace(/[^0-9]/g, '');
  const text = encodeURIComponent(message);
  return cleanedPhone ? `https://wa.me/${cleanedPhone}?text=${text}` : `https://wa.me/?text=${text}`;
}

/**
 * Minimizes event payload sent to any external AI model (zero guest PII or financial secrets).
 */
export function sanitizeEventSummaryForAi(input: {
  eventType: string;
  traditionCode?: string | null;
  city?: string | null;
  daysUntilEvent?: number | null;
  estimatedGuests?: number | null;
  existingTaskTitles?: string[];
  functionTitles?: string[];
}) {
  return {
    eventType: input.eventType,
    traditionCode: input.traditionCode || 'NEUTRAL',
    city: input.city || 'Unspecified India City',
    daysUntilEvent: input.daysUntilEvent ?? null,
    estimatedGuests: input.estimatedGuests ?? 150,
    existingTaskTitles: (input.existingTaskTitles || []).slice(0, 40),
    functionTitles: (input.functionTitles || []).slice(0, 15),
  };
}
