'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, ChevronDown } from 'lucide-react';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';
import {
  buildGoogleCalendarUrl,
  computeCountdown,
  CountdownState,
  formatShortDayMonthInTz,
  ROYAL_MUGHAL_EMERALD_PALETTE,
} from '../config/royalMughalEmeraldConfig';
import { PetalBurst } from './MughalOrnaments';

export function SaveTheDate({
  data,
  effectiveMainEventDate,
  compact = false,
  enablePetals = true,
}: {
  data: InvitationRenderData;
  effectiveMainEventDate: string;
  compact?: boolean;
  enablePetals?: boolean;
}) {
  const [revealed, setRevealed] = useState<boolean>(() => {
    if (compact) return true;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return false;
  });
  const [dragOffset, setDragOffset] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const dragStartYRef = useRef<number | null>(null);

  const [countdown, setCountdown] = useState<CountdownState>(() =>
    computeCountdown(effectiveMainEventDate),
  );

  useEffect(() => {
    setCountdown(computeCountdown(effectiveMainEventDate));
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(effectiveMainEventDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [effectiveMainEventDate]);

  const unrollScroll = () => {
    if (!revealed) {
      setRevealed(true);
      setBurstKey((k) => k + 1);
    }
    setDragOffset(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (revealed) return;
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartYRef.current === null || revealed) return;
    const delta = Math.max(0, Math.min(72, e.clientY - dragStartYRef.current));
    setDragOffset(delta);
    if (delta >= 42) {
      dragStartYRef.current = null;
      unrollScroll();
    }
  };

  const handlePointerUp = () => {
    if (dragStartYRef.current !== null && dragOffset < 10 && !revealed) {
      unrollScroll();
    }
    dragStartYRef.current = null;
    setDragOffset(0);
  };

  const dateParts = formatShortDayMonthInTz(effectiveMainEventDate, data.event.timezone);
  const calendarUrl = buildGoogleCalendarUrl(data, effectiveMainEventDate);

  return (
    <section
      id="rme-save-the-date"
      aria-labelledby="rme-save-date-heading"
      className="relative px-4 py-10 sm:py-14"
    >
      <PetalBurst triggerKey={burstKey} enabled={enablePetals} />

      <div className="mx-auto max-w-2xl text-center">
        <p
          className="text-xs font-semibold uppercase tracking-[0.24em]"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
        >
          Mark The Moment
        </p>
        <h2
          id="rme-save-date-heading"
          className="rme-serif mt-1 text-3xl font-semibold sm:text-4xl"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
        >
          Save the Date
        </h2>

        <div className="mt-6">
          <div className="rme-scroll-rod" aria-hidden="true" />

          <div
            className="rme-parchment-roll"
            style={{
              maxHeight: revealed ? '620px' : `${Math.max(88, 88 + dragOffset)}px`,
            }}
          >
            {!revealed ? (
              <div className="px-5 py-5 text-center">
                <p
                  className="rme-serif text-lg italic"
                  style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
                >
                  Pull or tap the royal tassel to unroll the ceremony date
                </p>
              </div>
            ) : (
              <div className="px-5 py-7 sm:px-8 sm:py-9">
                {dateParts.weekday && (
                  <p
                    className="text-xs font-semibold uppercase tracking-[0.22em]"
                    style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
                  >
                    {dateParts.weekday}
                  </p>
                )}

                <p
                  className="rme-serif mt-1 text-2xl font-bold sm:text-3xl"
                  style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                >
                  {dateParts.full}
                </p>

                {(data.venues[0]?.name || data.event.primaryVenueName || data.event.city) && (
                  <p
                    className="mt-1.5 text-sm font-medium"
                    style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
                  >
                    {[
                      data.venues[0]?.name || data.event.primaryVenueName,
                      data.event.city,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}

                {!countdown.isPast && (
                  <div
                    className="mx-auto mt-6 grid max-w-sm grid-cols-4 gap-2 sm:gap-3"
                    aria-label="Countdown to the main ceremony"
                  >
                    {[
                      { label: 'Days', value: countdown.days },
                      { label: 'Hours', value: countdown.hours },
                      { label: 'Min', value: countdown.minutes },
                      { label: 'Sec', value: countdown.seconds },
                    ].map((item) => (
                      <div key={item.label} className="rme-countdown-box">
                        <div
                          className="rme-serif text-xl font-bold sm:text-2xl"
                          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                        >
                          {String(item.value).padStart(2, '0')}
                        </div>
                        <div
                          className="text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
                        >
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6 flex justify-center">
                  <a
                    href={calendarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rme-btn-primary"
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Add to Calendar</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {!revealed && (
            <button
              type="button"
              onClick={unrollScroll}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-expanded={revealed}
              data-testid="royal-emerald-pull-scroll-btn"
              className="rme-tassel-handle mx-auto"
              style={{ transform: `translateY(${dragOffset * 0.45}px)` }}
            >
              <span
                className="h-6 w-0.5"
                style={{ backgroundColor: ROYAL_MUGHAL_EMERALD_PALETTE.gold }}
                aria-hidden="true"
              />
              <span
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-5 py-2 text-xs font-semibold shadow-md"
                style={{
                  backgroundColor: ROYAL_MUGHAL_EMERALD_PALETTE.emerald,
                  borderColor: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright,
                  color: '#fffdf8',
                }}
              >
                <span>Pull to Reveal Date</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
