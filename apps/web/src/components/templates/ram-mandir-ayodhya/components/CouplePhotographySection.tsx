'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPhotoRole, TemplateCustomConfig, TemplateGalleryItem } from '@utsavly/shared';
import {
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  useScrollReveal,
} from '../config/ramMandirConfig';
import { LotusDivider, SectionBackgroundLayers } from './NagaraArchitecture';

const ROLE_LABELS: Record<GalleryPhotoRole, string> = {
  couple: 'Couple Portrait',
  bride: 'Bride',
  groom: 'Groom',
  'pre-wedding': 'Pre-Wedding',
  gallery: 'Sacred Moment',
};

export function CouplePhotographySection({
  config,
  legacyGalleryUrls = [],
  coupleTitle,
}: {
  config: TemplateCustomConfig;
  legacyGalleryUrls?: string[];
  coupleTitle: string;
}) {
  const { colors, decorations, typography, images, galleryItems, animations, backgrounds } = config;
  const bg = backgrounds.gallery;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const combinedItems: TemplateGalleryItem[] = [
    ...(images.bridePhoto.url.trim()
      ? [
          {
            id: 'slot-bride',
            url: images.bridePhoto.url.trim(),
            caption: config.content.brideFullName || 'Bride',
            role: 'bride' as const,
            focalX: images.bridePhoto.focalX,
            focalY: images.bridePhoto.focalY,
            zoom: images.bridePhoto.zoom,
            fitMode: images.bridePhoto.fitMode,
            opacity: images.bridePhoto.opacity,
          },
        ]
      : []),
    ...(images.groomPhoto.url.trim()
      ? [
          {
            id: 'slot-groom',
            url: images.groomPhoto.url.trim(),
            caption: config.content.groomFullName || 'Groom',
            role: 'groom' as const,
            focalX: images.groomPhoto.focalX,
            focalY: images.groomPhoto.focalY,
            zoom: images.groomPhoto.zoom,
            fitMode: images.groomPhoto.fitMode,
            opacity: images.groomPhoto.opacity,
          },
        ]
      : []),
    ...(images.couplePhoto.url.trim()
      ? [
          {
            id: 'slot-couple',
            url: images.couplePhoto.url.trim(),
            caption: coupleTitle,
            role: 'couple' as const,
            focalX: images.couplePhoto.focalX,
            focalY: images.couplePhoto.focalY,
            zoom: images.couplePhoto.zoom,
            fitMode: images.couplePhoto.fitMode,
            opacity: images.couplePhoto.opacity,
          },
        ]
      : []),
    ...galleryItems,
    ...legacyGalleryUrls
      .filter((u) => u && !galleryItems.some((g) => g.url === u))
      .map((url, idx) => ({
        id: `legacy-${idx}`,
        url,
        caption: '',
        role: 'gallery' as const,
        focalX: 50,
        focalY: 35,
        zoom: 1,
        fitMode: 'fill' as const,
        opacity: 100,
      })),
  ];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeIdx !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIdx === null && dialog.open) {
      dialog.close();
    }
  }, [activeIdx]);

  // Automatically hide section if no gallery content is configured
  if (combinedItems.length === 0) return null;

  return (
    <section
      id="memories-section"
      ref={reveal.ref}
      aria-labelledby="rma-gallery-heading"
      className={`relative px-4 py-10 sm:px-6 ${reveal.className}`}
      style={resolveSectionBgContainerStyle(bg, colors.primaryBackground)}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={colors.primaryBackground}
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        <div className="text-center">
          <div
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
            style={{ color: colors.headingColor }}
          >
            <Camera className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
            <span>Sacred Portraits &amp; Memories</span>
          </div>
          <h2
            id="rma-gallery-heading"
            className="mt-1"
            style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.9)}
          >
            Couple Photography
          </h2>
          <LotusDivider
            accentColor={colors.borderColor}
            primaryColor={colors.buttonColor}
            showLotus={decorations.lotusMotifs}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {combinedItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className="group overflow-hidden rounded-2xl border-2 p-2 text-left shadow-md transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: colors.sectionBackground,
                borderColor: colors.borderColor,
              }}
              aria-label={`View ${ROLE_LABELS[item.role]} photo ${idx + 1}`}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black/5">
                <img
                  src={item.url}
                  alt={item.caption || `${coupleTitle} ${ROLE_LABELS[item.role]} photo`}
                  loading="lazy"
                  className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                  style={{
                    objectFit: item.fitMode === 'fit' ? 'contain' : 'cover',
                    objectPosition: `${item.focalX}% ${item.focalY}%`,
                    opacity: Math.min(1, Math.max(0.1, item.opacity / 100)),
                    transform: `scale(${item.zoom})`,
                  }}
                />
                <span
                  className="absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow"
                  style={{ backgroundColor: `${colors.headingColor}DD` }}
                >
                  {ROLE_LABELS[item.role]}
                </span>
              </div>
              {item.caption && (
                <p
                  className="px-2 pb-1 pt-2 text-xs font-medium"
                  style={{ color: colors.bodyTextColor }}
                >
                  {item.caption}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setActiveIdx(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setActiveIdx(null);
        }}
        aria-label="Couple Photography Lightbox"
        className="w-full max-w-3xl rounded-2xl border border-amber-700/40 bg-[#29221C] p-0 text-white shadow-2xl"
      >
        {activeIdx !== null && combinedItems[activeIdx] && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between border-b border-white/15 px-4 py-3">
              <span className="text-xs font-medium">
                {ROLE_LABELS[combinedItems[activeIdx].role]} • {activeIdx + 1} of{' '}
                {combinedItems.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIdx(null)}
                aria-label="Close gallery photo"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-black/50 p-4">
              <img
                src={combinedItems[activeIdx].url}
                alt={combinedItems[activeIdx].caption || `${coupleTitle} photograph`}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
            {combinedItems[activeIdx].caption && (
              <p className="px-4 pt-2 text-center text-sm text-amber-100">
                {combinedItems[activeIdx].caption}
              </p>
            )}
            {combinedItems.length > 1 && (
              <div className="flex items-center justify-between border-t border-white/15 px-4 py-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIdx((activeIdx - 1 + combinedItems.length) % combinedItems.length)
                  }
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/25 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/10"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIdx((activeIdx + 1) % combinedItems.length)}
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
