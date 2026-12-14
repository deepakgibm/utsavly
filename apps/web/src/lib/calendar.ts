import { getConfiguredAppHost } from './app-url';

export interface CalendarEventInput {
  title: string;
  startIso: string;
  endIso?: string | null;
  location?: string | null;
  details?: string | null;
}

function toIcsUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function resolveEndDate(startIso: string, endIso?: string | null): Date {
  const start = new Date(startIso);
  if (endIso) {
    const parsedEnd = new Date(endIso);
    if (!Number.isNaN(parsedEnd.getTime()) && parsedEnd > start) {
      return parsedEnd;
    }
  }
  return new Date(start.getTime() + 4 * 60 * 60 * 1000);
}

/**
 * Combines a function's date ISO string and an HH:mm start/end time into an ISO timestamp.
 */
export function combineDateAndTime(dateIso: string, timeStr?: string | null): string {
  const base = new Date(dateIso);
  if (Number.isNaN(base.getTime())) return new Date().toISOString();
  if (!timeStr) return base.toISOString();
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return base.toISOString();
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  const combined = new Date(base);
  combined.setUTCHours(hours, minutes, 0, 0);
  return combined.toISOString();
}

export function buildGoogleCalendarUrl(input: CalendarEventInput): string {
  const start = new Date(input.startIso);
  const end = resolveEndDate(input.startIso, input.endIso);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title,
    dates: `${toIcsUtcStamp(start)}/${toIcsUtcStamp(end)}`,
  });
  if (input.location) params.set('location', input.location);
  if (input.details) params.set('details', input.details);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(input: CalendarEventInput): string {
  const start = new Date(input.startIso);
  const end = resolveEndDate(input.startIso, input.endIso);
  const uidDomain = getConfiguredAppHost().split(':')[0] || 'hamarautsav.com';
  const uid = `${start.getTime()}-hamara-utsav@${uidDomain}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hamara Utsav//Guest Invitation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtcStamp(new Date())}`,
    `DTSTART:${toIcsUtcStamp(start)}`,
    `DTEND:${toIcsUtcStamp(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
  ];

  if (input.location) {
    lines.push(`LOCATION:${escapeIcsText(input.location)}`);
  }
  if (input.details) {
    lines.push(`DESCRIPTION:${escapeIcsText(input.details)}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsInvite(input: CalendarEventInput, filename = 'hamara-utsav-invitation.ics') {
  const ics = buildIcsContent(input);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
