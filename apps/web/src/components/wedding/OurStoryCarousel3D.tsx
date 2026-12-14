'use client';

import React, { useRef, useState } from 'react';
import type {
  HinduPalettePreset,
  OurStoryPhotoItem,
  OurStorySectionConfig,
} from '@utsavly/shared';
import { CalendarHeart, Camera, ChevronLeft, ChevronRight, Heart } from 'lucide-react';

function getCircularOffset(idx: number, activeIdx: number, total: number): number {
  if (total <= 1) return 0;
  let diff = idx - activeIdx;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export function OurStoryCarousel3D({
  ourStory,
  fallbackGalleryUrls = [],
  palette,
  editablePlaceholder = false,
}: {
  ourStory?: OurStorySectionConfig;
  fallbackGalleryUrls?: string[];
  palette: HinduPalettePreset;
  editablePlaceholder?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const items: OurStoryPhotoItem[] =
    ourStory?.items && ourStory.items.length > 0
      ? ourStory.items.filter((i) => Boolean(i.imageUrl?.trim()))
      : (fallbackGalleryUrls || [])
          .filter(Boolean)
          .map((url, i) => ({
            id: `legacy-gallery-${i}`,
            imageUrl: url,
            caption: '',
            milestoneDate: '',
            description: '',
          }));

  const enabled = ourStory?.enabled ?? true;
  const hasStoryText = Boolean(ourStory?.storyText?.trim());
  if (!enabled && !editablePlaceholder) return null;
  if (items.length === 0 && !hasStoryText && !editablePlaceholder) return null;

  const total = items.length;
  const safeActive = total > 0 ? ((activeIndex % total) + total) % total : 0;

  const stepBy = (delta: number) => {
    if (total <= 1) return;
    const unit = delta > 0 ? 1 : -1;
    setActiveIndex((prev) => (prev + unit + total) % total);
  };

  return (
    <section
      id="our-story-section"
      data-testid="our-story-3d-carousel"
      className="mx-auto w-full max-w-4xl px-3 py-2 sm:px-6"
    >
      {/* Header */}
      <div className="mb-5 text-center">
        <p
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.24em]"
          style={{ color: palette.primary, backgroundColor: `${palette.surface}d8` }}
        >
          <Heart className="h-3.5 w-3.5" style={{ color: palette.accent }} />
          <span>{ourStory?.subheading || 'Cherished Moments Together'}</span>
        </p>
        <h2
          className="mt-1 font-serif text-2xl font-bold sm:text-3xl"
          style={{ color: palette.primary }}
        >
          {ourStory?.heading || 'Our Story'}
        </h2>
        {hasStoryText && (
          <p
            className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed opacity-85 sm:text-sm"
            style={{ color: palette.text }}
          >
            {ourStory?.storyText}
          </p>
        )}
      </div>

      {/* Empty Designer Placeholder */}
      {total === 0 ? (
        <div
          className="mx-auto flex max-w-sm flex-col items-center rounded-t-[160px] rounded-b-3xl border-2 border-dashed px-6 py-12 text-center shadow-sm"
          style={{
            borderColor: palette.border,
            backgroundColor: `${palette.surface}e8`,
          }}
        >
          <Camera className="h-8 w-8 opacity-65" style={{ color: palette.accent }} />
          <p className="mt-3 font-serif text-lg font-semibold" style={{ color: palette.primary }}>
            Add Couple Story Photographs
          </p>
          <p className="mt-1 text-xs opacity-75" style={{ color: palette.text }}>
            Upload photographs with milestone dates and captions in the Our Story panel of Card Designer. Published weddings without photos hide this carousel automatically.
          </p>
        </div>
      ) : (
        <>
          {/* 3D Mughal Arch Photo Stage */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Our Story Photo Carousel"
            onPointerDown={(e) => {
              if (total <= 1) return;
              dragStartRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              if (!dragStartRef.current || total <= 1) return;
              const dx = e.clientX - dragStartRef.current.x;
              const dy = e.clientY - dragStartRef.current.y;
              dragStartRef.current = null;
              if (Math.abs(dx) >= 34 && Math.abs(dx) > Math.abs(dy)) {
                stepBy(dx < 0 ? 1 : -1);
              }
            }}
            onPointerCancel={() => {
              dragStartRef.current = null;
            }}
            className="relative mx-auto flex min-h-[420px] touch-pan-y items-center justify-center overflow-hidden px-2 sm:min-h-[460px]"
            style={{ perspective: '1400px' }}
          >
            {items.map((item, idx) => {
              const offset = getCircularOffset(idx, safeActive, total);
              const effectiveOffset = total === 2 && idx !== safeActive ? (idx > safeActive ? 1 : -1) : offset;
              const absOff = Math.abs(effectiveOffset);
              const isCenter = idx === safeActive;
              const visibleInStack = absOff <= 1 || total <= 3;

              return (
                <article
                  key={item.id}
                  data-story-slide={idx}
                  data-active={isCenter ? 'true' : 'false'}
                  aria-hidden={!isCenter}
                  onClick={() => {
                    if (!isCenter && total > 1) setActiveIndex(idx);
                  }}
                  className="absolute w-[254px] max-w-[76vw] cursor-grab transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:cursor-grabbing sm:w-[320px]"
                  style={{
                    transform: `translate3d(${effectiveOffset * 72}%, 0, ${isCenter ? 0 : -95}px) scale(${isCenter ? 1 : 0.82}) rotateY(${effectiveOffset * -17}deg)`,
                    zIndex: isCenter ? 30 : Math.max(10, 20 - Math.round(absOff * 5)),
                    opacity: visibleInStack ? (isCenter ? 1 : 0.72) : 0,
                    filter: isCenter ? 'none' : 'blur(0.5px)',
                    pointerEvents: visibleInStack ? 'auto' : 'none',
                  }}
                >
                  {/* Golden Mughal Arch Frame */}
                  <div
                    className="relative overflow-hidden rounded-t-[170px] rounded-b-3xl border-2 p-2.5 shadow-2xl"
                    style={{
                      backgroundColor: palette.surface,
                      borderColor: palette.accent,
                      boxShadow: isCenter
                        ? '0 22px 48px rgba(45, 22, 12, 0.25), inset 0 0 0 2px rgba(212, 175, 55, 0.4)'
                        : '0 10px 24px rgba(45, 22, 12, 0.16)',
                    }}
                  >
                    {/* Arch image viewport */}
                    <div
                      className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[155px] rounded-b-2xl border"
                      style={{ borderColor: `${palette.accent}99` }}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.caption || 'Couple story photograph'}
                        loading="lazy"
                        className="h-full w-full object-cover select-none"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent"
                      />
                      {item.milestoneDate && (
                        <span
                          className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/50 bg-black/55 px-3 py-0.5 text-[11px] font-medium whitespace-nowrap text-amber-100 backdrop-blur-xs"
                        >
                          <CalendarHeart className="h-3 w-3 text-amber-300" />
                          {item.milestoneDate}
                        </span>
                      )}
                    </div>

                    {/* Caption & Description */}
                    {(item.caption || item.description) && (
                      <div className="px-2 pt-3 pb-1 text-center">
                        {item.caption && (
                          <h3
                            className="font-serif text-lg font-semibold leading-snug"
                            style={{ color: palette.primary }}
                          >
                            {item.caption}
                          </h3>
                        )}
                        {item.description && (
                          <p
                            className="mt-1 text-xs leading-relaxed opacity-80"
                            style={{ color: palette.text }}
                          >
                            {item.description}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepBy(-1)}
                  aria-label="Previous story photograph"
                  className="absolute top-1/2 left-1 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-white/90 shadow-lg backdrop-blur-sm transition hover:scale-105 sm:left-3"
                  style={{ borderColor: palette.border, color: palette.primary }}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepBy(1)}
                  aria-label="Next story photograph"
                  className="absolute top-1/2 right-1 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-white/90 shadow-lg backdrop-blur-sm transition hover:scale-105 sm:right-3"
                  style={{ borderColor: palette.border, color: palette.primary }}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Pagination */}
          {total > 1 && (
            <div className="mt-2 flex items-center justify-center gap-2">
              {items.map((item, idx) => {
                const active = idx === safeActive;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View story photo ${idx + 1} of ${total}`}
                    className="h-2.5 rounded-full transition-all duration-300"
                    style={{
                      width: active ? '24px' : '10px',
                      backgroundColor: active ? palette.primary : `${palette.accent}55`,
                    }}
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
