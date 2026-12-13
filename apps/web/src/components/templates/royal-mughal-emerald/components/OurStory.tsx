'use client';

import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { GoldDivider } from './MughalOrnaments';
import { ROYAL_MUGHAL_EMERALD_PALETTE } from '../config/royalMughalEmeraldConfig';

export function OurStory({
  invitationMessage,
  eventDescription,
  galleryImageUrls = [],
  coupleTitle,
  showStoryText = true,
  showGallery = true,
}: {
  invitationMessage: string;
  eventDescription?: string | null;
  galleryImageUrls?: string[];
  coupleTitle: string;
  showStoryText?: boolean;
  showGallery?: boolean;
}) {
  const photos = showGallery ? galleryImageUrls.filter(Boolean) : [];
  const [photoIdx, setPhotoIdx] = useState(0);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const swipeStartRef = useRef<number | null>(null);

  const hasText = showStoryText && Boolean(invitationMessage.trim() || eventDescription?.trim());
  if (!hasText && photos.length === 0) return null;

  const safeIdx = photos.length ? Math.min(photoIdx, photos.length - 1) : 0;
  const goPrev = () => setPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
  const goNext = () => setPhotoIdx((prev) => (prev + 1) % photos.length);

  return (
    <section
      id="our-story-section"
      aria-labelledby="rme-story-heading"
      className="px-4 py-10 sm:py-14"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p
          className="text-xs font-semibold uppercase tracking-[0.24em]"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
        >
          Heartfelt Note
        </p>
        <h2
          id="rme-story-heading"
          className="rme-serif mt-1 text-3xl font-semibold sm:text-4xl"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
        >
          Our Story &amp; Invitation
        </h2>

        {hasText && (
          <div className="rme-section-card mx-auto mt-6 max-w-2xl px-6 py-7 sm:px-9">
            <p
              className="rme-serif text-lg italic leading-relaxed sm:text-xl"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.ink }}
            >
              &ldquo;{invitationMessage}&rdquo;
            </p>
            {eventDescription && eventDescription.trim() !== invitationMessage.trim() && (
              <>
                <GoldDivider />
                <p
                  className="mx-auto max-w-xl text-sm leading-relaxed"
                  style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
                >
                  {eventDescription}
                </p>
              </>
            )}
          </div>
        )}

        {photos.length > 0 && (
          <div className="mt-8">
            <div
              className="rme-carousel-viewport"
              onPointerDown={(e) => {
                swipeStartRef.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (swipeStartRef.current === null) return;
                const dx = e.clientX - swipeStartRef.current;
                swipeStartRef.current = null;
                if (dx > 40) goPrev();
                else if (dx < -40) goNext();
              }}
              aria-roledescription="carousel"
              aria-label="Couple photo gallery"
            >
              <div className="rme-carousel-track">
                {photos.map((url, idx) => {
                  let rel = idx - safeIdx;
                  if (photos.length > 2) {
                    if (rel > photos.length / 2) rel -= photos.length;
                    if (rel < -photos.length / 2) rel += photos.length;
                  }
                  const absRel = Math.abs(rel);
                  const isActive = rel === 0;
                  const tx = rel * 190;
                  const tz = -absRel * 100;
                  const ry = rel === 0 ? 0 : rel < 0 ? 16 : -16;
                  const scale = isActive ? 1 : Math.max(0.78, 1 - absRel * 0.14);
                  const opacity = isActive || absRel === 1 ? 1 : 0;

                  return (
                    <figure
                      key={`${url}-${idx}`}
                      aria-hidden={!isActive}
                      className="rme-carousel-card overflow-hidden p-2.5"
                      style={{
                        transform: `translate3d(${tx}px, 0, ${tz}px) rotateY(${ry}deg) scale(${scale})`,
                        opacity: absRel <= 2 ? opacity : 0,
                        visibility: absRel <= 1 ? 'visible' : 'hidden',
                        zIndex: photos.length - absRel,
                        pointerEvents: isActive ? 'auto' : 'none',
                      }}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#f4ecda]">
                        <img
                          src={url}
                          alt={`${coupleTitle} memory ${idx + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        {isActive && (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(url)}
                            aria-label={`View photo ${idx + 1} full size`}
                            className="absolute bottom-3 right-3 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-[#063b2f]/85 px-3 py-1.5 text-xs font-semibold text-white shadow"
                          >
                            <Expand className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>
                        )}
                      </div>
                    </figure>
                  );
                })}
              </div>
            </div>

            {photos.length > 1 && (
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous gallery photo"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#b8892f]/60 bg-[#fffdf8] text-[#0b5d4b] shadow-sm hover:bg-[#0b5d4b] hover:text-white"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <span
                  className="text-xs font-semibold"
                  style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                >
                  {safeIdx + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next gallery photo"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#b8892f]/60 bg-[#fffdf8] text-[#0b5d4b] shadow-sm hover:bg-[#0b5d4b] hover:text-white"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full size photograph"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl border border-[#f3d999]/60 bg-[#063b2f] p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close photo viewer"
              className="absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={lightboxUrl}
              alt={`${coupleTitle} full photograph`}
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
