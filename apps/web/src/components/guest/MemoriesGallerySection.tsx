'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Heart, X } from 'lucide-react';

export function MemoriesGallerySection({
  images,
  coupleOrHostNames,
  storyText,
  primaryColor,
  secondaryColor,
  accentColor,
  surfaceColor,
  textColor,
}: {
  images: string[];
  coupleOrHostNames: string;
  storyText?: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeIdx !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIdx === null && dialog.open) {
      dialog.close();
    }
  }, [activeIdx]);

  const validImages = images.filter(Boolean);
  if (validImages.length === 0 && !storyText) return null;

  return (
    <section id="memories-section" className="space-y-5 scroll-mt-16">
      <div className="text-center">
        <div
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ color: secondaryColor }}
        >
          <Camera className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span>Cherished Moments</span>
        </div>
        <h2 className="mt-1 font-serif text-3xl font-semibold" style={{ color: primaryColor }}>
          Our Story &amp; Memories
        </h2>
      </div>

      {storyText && (
        <div
          className="rounded-2xl border p-6 text-center shadow-card sm:p-8"
          style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}55` }}
        >
          <Heart className="mx-auto h-5 w-5" style={{ color: accentColor }} />
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed opacity-90 sm:text-base" style={{ color: textColor }}>
            {storyText}
          </p>
        </div>
      )}

      {validImages.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {validImages.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border shadow-sm transition-transform hover:scale-[1.01] focus-visible:outline-none"
              style={{ borderColor: `${accentColor}66`, backgroundColor: surfaceColor }}
              aria-label={`View memory photo ${idx + 1} for ${coupleOrHostNames}`}
            >
              <img
                src={src}
                alt={`${coupleOrHostNames} celebration moment ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setActiveIdx(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setActiveIdx(null);
        }}
        aria-label="Photo Gallery Lightbox"
        className="w-full max-w-3xl rounded-2xl border border-ivory-300 bg-ink-900 p-0 text-white shadow-2xl"
      >
        {activeIdx !== null && validImages[activeIdx] && (
          <div className="relative flex flex-col">
            <div className="flex items-center justify-between border-b border-white/15 px-4 py-3">
              <span className="text-xs font-medium text-ivory-200">
                {coupleOrHostNames} • Photo {activeIdx + 1} of {validImages.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIdx(null)}
                aria-label="Close photo viewer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative flex items-center justify-center bg-black/60 p-4">
              <img
                src={validImages[activeIdx]}
                alt={`${coupleOrHostNames} gallery photo ${activeIdx + 1}`}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
            {validImages.length > 1 && (
              <div className="flex items-center justify-between border-t border-white/15 px-4 py-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIdx((activeIdx - 1 + validImages.length) % validImages.length)
                  }
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/25 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/10"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIdx((activeIdx + 1) % validImages.length)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/25 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/10"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
