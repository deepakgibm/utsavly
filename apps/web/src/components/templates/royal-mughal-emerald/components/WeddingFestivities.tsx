'use client';

import React, { useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Crown, MapPin, Navigation, Shirt } from 'lucide-react';
import { isValidHttpUrl } from '@utsavly/shared';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';
import {
  formatFunctionTimeRange,
  formatShortDayMonthInTz,
  isMainCeremonyFunction,
  resolveDressCodeSwatches,
  ROYAL_MUGHAL_EMERALD_PALETTE,
} from '../config/royalMughalEmeraldConfig';

export function WeddingFestivities({
  functions,
  timezone,
  showDressCode = true,
}: {
  functions: InvitationFunctionView[];
  timezone: string;
  showDressCode?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const swipeStartXRef = useRef<number | null>(null);

  if (!functions.length) return null;

  const safeIndex = Math.min(activeIndex, functions.length - 1);
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + functions.length) % functions.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % functions.length);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartXRef.current === null) return;
    const dx = e.clientX - swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (dx > 42) goPrev();
    else if (dx < -42) goNext();
  };

  return (
    <section
      id="celebrations-section"
      aria-labelledby="rme-festivities-heading"
      className="px-4 py-10 sm:py-14"
    >
      <div className="mx-auto max-w-4xl text-center">
        <p
          className="text-xs font-semibold uppercase tracking-[0.24em]"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
        >
          Schedule of Events
        </p>
        <h2
          id="rme-festivities-heading"
          className="rme-serif mt-1 text-3xl font-semibold sm:text-4xl"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
        >
          Wedding Festivities
        </h2>
        <p
          className="mx-auto mt-2 max-w-lg text-sm"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
        >
          {functions.length > 1
            ? 'Swipe or step through each gathering across the celebration.'
            : 'Details for the celebration gathering.'}
        </p>

        {/* 3D Coverflow Stage */}
        <div
          className="rme-carousel-viewport mt-6"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          aria-roledescription="carousel"
          aria-label="Wedding festivities cards"
        >
          <div className="rme-carousel-track">
            {functions.map((fn, idx) => {
              let rel = idx - safeIndex;
              if (functions.length > 2) {
                if (rel > functions.length / 2) rel -= functions.length;
                if (rel < -functions.length / 2) rel += functions.length;
              }
              const absRel = Math.abs(rel);
              const isActive = rel === 0;
              const isVisible = absRel <= 2;

              const tx = rel * 210;
              const tz = -absRel * 110;
              const ry = rel === 0 ? 0 : rel < 0 ? 18 : -18;
              const scale = isActive ? 1 : Math.max(0.78, 1 - absRel * 0.14);
              const opacity = isActive || absRel === 1 ? 1 : 0;

              const dateInfo = formatShortDayMonthInTz(fn.functionDate, timezone);
              const timeRange = formatFunctionTimeRange(fn.startTime, fn.endTime);
              const isMain = isMainCeremonyFunction(fn);
              const dressLabel = fn.dressCodeTitle || fn.dressCode;
              const swatches = resolveDressCodeSwatches(fn.dressCodeColors, fn.dressCode, fn.dressCodeTitle);
              const mapUrl = isValidHttpUrl(fn.googleMapsUrl) ? fn.googleMapsUrl!.trim() : null;

              return (
                <article
                  key={fn.id}
                  aria-hidden={!isActive}
                  className="rme-carousel-card p-5 text-left sm:p-6"
                  style={{
                    transform: `translate3d(${tx}px, 0, ${tz}px) rotateY(${ry}deg) scale(${scale})`,
                    opacity: isVisible ? opacity : 0,
                    visibility: isVisible && opacity > 0 ? 'visible' : 'hidden',
                    zIndex: functions.length - absRel,
                    pointerEvents: isActive ? 'auto' : 'none',
                    backgroundColor: isActive ? ROYAL_MUGHAL_EMERALD_PALETTE.paper : '#f4ecda',
                    borderColor: isMain
                      ? ROYAL_MUGHAL_EMERALD_PALETTE.emerald
                      : 'rgba(184, 137, 47, 0.52)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: isMain
                          ? ROYAL_MUGHAL_EMERALD_PALETTE.emerald
                          : 'rgba(11, 93, 75, 0.08)',
                        color: isMain ? '#fffdf8' : ROYAL_MUGHAL_EMERALD_PALETTE.emerald,
                      }}
                    >
                      {isMain && <Crown className="h-3 w-3" aria-hidden="true" />}
                      {isMain ? 'Main Ceremony' : `Event ${idx + 1} of ${functions.length}`}
                    </span>

                    <span
                      className="text-xs font-semibold"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
                    >
                      {dateInfo.weekday}
                    </span>
                  </div>

                  {fn.imageUrl && (
                    <div className="mt-3 aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#b8892f]/30 bg-[#f4ecda]">
                      <img
                        src={fn.imageUrl}
                        alt={fn.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <h3
                    className="rme-serif mt-3 text-2xl font-bold leading-snug"
                    style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                  >
                    {fn.title}
                  </h3>

                  <div
                    className="mt-2.5 space-y-1.5 text-sm"
                    style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.ink }}
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }} aria-hidden="true" />
                      <span className="font-medium">{dateInfo.full}</span>
                    </div>

                    {timeRange && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }} aria-hidden="true" />
                        <span>{timeRange}</span>
                      </div>
                    )}

                    {(fn.venueName || fn.address) && (
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }} aria-hidden="true" />
                        <span>{[fn.venueName, fn.address].filter(Boolean).join(', ')}</span>
                      </div>
                    )}
                  </div>

                  {fn.description && (
                    <p
                      className="mt-3 line-clamp-2 text-xs leading-relaxed"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
                    >
                      {fn.description}
                    </p>
                  )}

                  {showDressCode && (dressLabel || (fn.dressCodeImages && fn.dressCodeImages.length > 0)) && (
                    <div
                      className="mt-3 space-y-2 rounded-xl border px-3 py-2 text-xs"
                      style={{
                        borderColor: 'rgba(184, 137, 47, 0.35)',
                        backgroundColor: 'rgba(251, 247, 238, 0.9)',
                      }}
                    >
                      {dressLabel && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 font-medium"
                            style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.ink }}
                          >
                            <Shirt className="h-3.5 w-3.5" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }} aria-hidden="true" />
                            <span>{dressLabel}</span>
                          </span>
                          <span className="inline-flex items-center gap-1" aria-hidden="true">
                            {swatches.map((hex) => (
                              <span
                                key={hex}
                                className="h-3.5 w-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </div>
                      )}
                      {fn.dressCodeImages && fn.dressCodeImages.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {fn.dressCodeImages.slice(0, 3).map((imgUrl, imgIdx) => (
                            <img
                              key={`${imgUrl}-${imgIdx}`}
                              src={imgUrl}
                              alt={`${fn.title} attire reference ${imgIdx + 1}`}
                              className="h-12 w-12 rounded-lg border border-[#b8892f]/40 object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {fn.publishedNotes && (
                    <p
                      className="mt-2.5 text-xs italic"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
                    >
                      {fn.publishedNotes}
                    </p>
                  )}

                  {mapUrl && (
                    <div className="mt-3 pt-1">
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isActive ? 0 : -1}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold underline decoration-[#b8892f]/60 underline-offset-4"
                        style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                      >
                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Directions for this function</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        {/* Carousel Navigation & Quick Function Tabs */}
        {functions.length > 1 && (
          <div className="mt-4 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous wedding function"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#b8892f]/60 bg-[#fffdf8] text-[#0b5d4b] shadow-sm transition-colors hover:bg-[#0b5d4b] hover:text-white"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>

              <span
                className="min-w-[84px] text-xs font-semibold"
                style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
              >
                {safeIndex + 1} / {functions.length}
              </span>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next wedding function"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#b8892f]/60 bg-[#fffdf8] text-[#0b5d4b] shadow-sm transition-colors hover:bg-[#0b5d4b] hover:text-white"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {functions.map((fn, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={fn.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-pressed={selected}
                    className="min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: selected
                        ? ROYAL_MUGHAL_EMERALD_PALETTE.emerald
                        : ROYAL_MUGHAL_EMERALD_PALETTE.paper,
                      borderColor: selected
                        ? ROYAL_MUGHAL_EMERALD_PALETTE.emerald
                        : 'rgba(184, 137, 47, 0.45)',
                      color: selected ? '#fffdf8' : ROYAL_MUGHAL_EMERALD_PALETTE.ink,
                    }}
                  >
                    {fn.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
