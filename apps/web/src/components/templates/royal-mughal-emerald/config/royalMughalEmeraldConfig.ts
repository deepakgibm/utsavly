import {
  formatEventDate,
  isValidHttpUrl,
} from '@utsavly/shared';
import type {
  InvitationFunctionView,
  InvitationRenderData,
} from '@/components/themes/InvitationRenderer';

export const ROYAL_MUGHAL_EMERALD_SLUG = 'royal-mughal-emerald';

export const ROYAL_MUGHAL_EMERALD_PALETTE = {
  emerald: '#0b5d4b',
  emeraldDark: '#063b2f',
  emeraldLight: '#147a63',
  gold: '#b8892f',
  goldInk: '#7b5916',
  goldBright: '#f3d999',
  rose: '#d8a7a0',
  ivory: '#fbf7ee',
  paper: '#fffdf8',
  ink: '#2b2a26',
  mutedInk: '#585348',
};

export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function extractCoupleNames(
  coupleOrHostNames: string,
  primary?: string | null,
  secondary?: string | null,
): { first: string; second: string | null; monogram: string } {
  const cleanPrimary = primary?.trim();
  const cleanSecondary = secondary?.trim();
  if (cleanPrimary && cleanSecondary) {
    const initials = `${cleanPrimary[0] || ''}&${cleanSecondary[0] || ''}`.toUpperCase();
    return { first: cleanPrimary, second: cleanSecondary, monogram: initials };
  }

  const parts = coupleOrHostNames
    .split(/\s+(?:&|weds|and)\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const initials = `${parts[0][0] || ''}&${parts[1][0] || ''}`.toUpperCase();
    return { first: parts[0], second: parts[1], monogram: initials };
  }

  const single = coupleOrHostNames.trim() || 'Celebration';
  return {
    first: single,
    second: null,
    monogram: single.slice(0, 2).toUpperCase(),
  };
}

export function formatWeekdayInTz(iso: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: tz || 'Asia/Kolkata',
      weekday: 'long',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function formatShortDayMonthInTz(iso: string, tz: string): {
  weekday: string;
  month: string;
  day: string;
  year: string;
  full: string;
} {
  const fallbackFull = formatEventDate(iso, tz) || new Date(iso).toDateString();
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return { weekday: '', month: '', day: '', year: '', full: fallbackFull };
    }
    const zone = tz || 'Asia/Kolkata';
    return {
      weekday: new Intl.DateTimeFormat('en-IN', { timeZone: zone, weekday: 'long' }).format(d),
      month: new Intl.DateTimeFormat('en-IN', { timeZone: zone, month: 'long' }).format(d),
      day: new Intl.DateTimeFormat('en-IN', { timeZone: zone, day: 'numeric' }).format(d),
      year: new Intl.DateTimeFormat('en-IN', { timeZone: zone, year: 'numeric' }).format(d),
      full: fallbackFull,
    };
  } catch {
    return { weekday: '', month: '', day: '', year: '', full: fallbackFull };
  }
}

function formatClockTime(value: string): string {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h > 23 || m > 59) return value;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatFunctionTimeRange(
  startTime?: string | null,
  endTime?: string | null,
): string {
  if (!startTime) return '';
  const formattedStart = formatClockTime(startTime);
  if (!endTime) return formattedStart;
  return `${formattedStart} – ${formatClockTime(endTime)}`;
}

export function computeCountdown(targetIso: string): CountdownState {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { days, hours, minutes, seconds, isPast: false };
}

export function buildGoogleCalendarUrl(data: InvitationRenderData, targetIso: string): string {
  const { event, venues, design } = data;
  const start = new Date(targetIso);
  if (Number.isNaN(start.getTime())) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  }
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const toCalUtc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const locationParts = [
    venues[0]?.name || event.primaryVenueName,
    venues[0]?.addressLine,
    event.city,
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title || `${design.coupleOrHostNames} Celebration`,
    dates: `${toCalUtc(start)}/${toCalUtc(end)}`,
    details: design.headline || event.subtitle || design.invitationMessage.slice(0, 180),
    location: locationParts.join(', '),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function detectReceptionFunction(
  functions: InvitationFunctionView[],
): InvitationFunctionView | null {
  if (!functions.length) return null;
  const receptionMatch = functions.find((fn) =>
    /reception|banquet|walima|gala|grand\s+dinner/i.test(fn.title),
  );
  return receptionMatch || null;
}

export function isMainCeremonyFunction(fn: InvitationFunctionView): boolean {
  return /wedding|ceremony|phera|nikah|anand\s*karaj|muhurtham|vivaah/i.test(fn.title);
}

const SWATCH_COLOR_MAP: Array<[RegExp, string]> = [
  [/emerald|forest|pine|bottle\s*green|jade/i, '#0b5d4b'],
  [/sage|mint|pistachio|olive/i, '#7d9b85'],
  [/gold|champagne|marigold|yellow|haldi|mustard/i, '#c89b42'],
  [/ivory|cream|off[-\s]?white|white|pearl/i, '#efe8d8'],
  [/rose|blush|pink|magenta|rani|lotus/i, '#d47c87'],
  [/crimson|maroon|burgundy|wine|red|sindoor/i, '#8b2635'],
  [/royal\s*blue|navy|sapphire|cobalt/i, '#213f78'],
  [/purple|lavender|plum|violet/i, '#6b3e75'],
  [/black|charcoal|midnight|tux/i, '#2b2a26'],
];

export function resolveDressCodeSwatches(
  ...sources: Array<string | null | undefined>
): string[] {
  const combined = sources.filter(Boolean).join(' ').trim();
  if (!combined) return ['#0b5d4b', '#c89b42'];

  const swatches: string[] = [];
  for (const [pattern, hex] of SWATCH_COLOR_MAP) {
    if (pattern.test(combined) && !swatches.includes(hex)) {
      swatches.push(hex);
    }
    if (swatches.length >= 4) break;
  }
  return swatches.length > 0 ? swatches : ['#0b5d4b', '#c89b42'];
}

export function resolvePrimaryMapsUrl(data: InvitationRenderData): string | null {
  if (isValidHttpUrl(data.event.directionsUrl)) {
    return data.event.directionsUrl!.trim();
  }
  const venueUrl = data.venues.find((v) => isValidHttpUrl(v.googleMapsUrl))?.googleMapsUrl;
  return venueUrl ? venueUrl.trim() : null;
}
