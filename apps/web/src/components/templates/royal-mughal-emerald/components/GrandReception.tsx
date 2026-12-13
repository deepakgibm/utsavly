'use client';

import React from 'react';
import { Calendar, Clock, MapPin, Navigation, Sparkles } from 'lucide-react';
import { isValidHttpUrl } from '@utsavly/shared';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';
import {
  formatFunctionTimeRange,
  formatShortDayMonthInTz,
  ROYAL_MUGHAL_EMERALD_PALETTE,
} from '../config/royalMughalEmeraldConfig';

export function GrandReception({
  receptionFn,
  timezone,
  fallbackVenueName,
  fallbackCity,
}: {
  receptionFn: InvitationFunctionView | null;
  timezone: string;
  fallbackVenueName?: string | null;
  fallbackCity?: string | null;
}) {
  if (!receptionFn) return null;

  const dateInfo = formatShortDayMonthInTz(receptionFn.functionDate, timezone);
  const timeRange = formatFunctionTimeRange(receptionFn.startTime, receptionFn.endTime);
  const mapUrl = isValidHttpUrl(receptionFn.googleMapsUrl) ? receptionFn.googleMapsUrl!.trim() : null;
  const locationText = [
    receptionFn.venueName || fallbackVenueName,
    receptionFn.address,
    fallbackCity,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <section
      aria-labelledby="rme-reception-heading"
      className="px-4 py-10 sm:py-14"
    >
      <div className="rme-reception-card mx-auto max-w-3xl px-6 py-10 text-center sm:px-10 sm:py-12">
        <div
          className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.2em]"
          style={{
            borderColor: 'rgba(243, 217, 153, 0.55)',
            backgroundColor: 'rgba(255, 253, 248, 0.08)',
            color: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright,
          }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Royal Evening Celebration</span>
        </div>

        <h2
          id="rme-reception-heading"
          className="rme-serif mt-4 text-3xl font-semibold text-white sm:text-4xl"
        >
          {receptionFn.title}
        </h2>

        {receptionFn.description && (
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/90">
            {receptionFn.description}
          </p>
        )}

        <div className="mx-auto mt-6 grid max-w-xl gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-2xl border border-[#f3d999]/35 bg-[#063b2f]/60 p-4">
            <div
              className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright }}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>Date &amp; Time</span>
            </div>
            <p className="rme-serif mt-1.5 text-lg font-semibold text-white">
              {dateInfo.weekday ? `${dateInfo.weekday}, ${dateInfo.full}` : dateInfo.full}
            </p>
            {timeRange && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-100/90">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{timeRange}</span>
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#f3d999]/35 bg-[#063b2f]/60 p-4">
            <div
              className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright }}
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Venue</span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-white">
              {locationText || 'Venue details announced shortly'}
            </p>
            {(receptionFn.dressCodeTitle || receptionFn.dressCode) && (
              <p className="mt-1 text-xs text-amber-200/90">
                Attire: {receptionFn.dressCodeTitle || receptionFn.dressCode}
              </p>
            )}
          </div>
        </div>

        {mapUrl && (
          <div className="mt-6 flex justify-center">
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#f3d999] bg-[#fffdf8] px-6 py-2 text-sm font-semibold text-[#063b2f] shadow transition-transform hover:scale-[1.02]"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>Open Reception Directions</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
