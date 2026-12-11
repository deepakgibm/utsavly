'use client';

import React, { useEffect, useState } from 'react';
import type { CoupleHandsMediaType } from '@utsavly/shared';

const DEFAULT_COUPLE_HANDS_IMAGE = '/images/couple-hands.jpg';

/**
 * Photorealistic Indian wedding hands close-up with cinematic gentle reveal.
 * Supports:
 * - Default high-resolution wedding photography with subtle fade-in & slow scale hold
 * - Optional admin-uploaded cinematic MP4/WebM video clip (muted, inline, static poster, reduced-motion safe)
 * - Fixed 16:9 responsive container to eliminate any layout shift (CLS = 0)
 */
export function CoupleHandsJoiningAnimation({
  mediaType = 'default',
  mediaUrl = '',
  posterUrl = '',
  primaryColor,
  accentColor,
}: {
  mediaType?: CoupleHandsMediaType;
  mediaUrl?: string;
  posterUrl?: string;
  primaryColor: string;
  secondaryColor?: string;
  accentColor: string;
}) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const trimmedUrl = (mediaUrl || '').trim();
  const isCustomVideo = mediaType === 'video' && Boolean(trimmedUrl);
  const resolvedPoster = (posterUrl || '').trim() || DEFAULT_COUPLE_HANDS_IMAGE;
  const resolvedImage =
    mediaType === 'image' && trimmedUrl ? trimmedUrl : DEFAULT_COUPLE_HANDS_IMAGE;

  const isWebm = trimmedUrl.toLowerCase().includes('.webm');

  return (
    <figure
      className="relative mx-auto my-3 w-full max-w-[290px] overflow-hidden rounded-2xl border shadow-lg sm:max-w-[330px]"
      style={{
        aspectRatio: '16 / 9',
        borderColor: `${accentColor}77`,
        backgroundColor: '#F3EAE0',
        boxShadow: `0 12px 28px -12px ${primaryColor}45`,
      }}
    >
      {isCustomVideo && !prefersReducedMotion ? (
        <video
          key={trimmedUrl}
          autoPlay
          muted
          playsInline
          preload="metadata"
          poster={resolvedPoster}
          aria-label="Cinematic wedding clip of the bride and groom's hands joining"
          className="h-full w-full object-cover object-center"
        >
          {isWebm && <source src={trimmedUrl} type="video/webm" />}
          <source src={trimmedUrl} type={isWebm ? 'video/webm' : 'video/mp4'} />
          <img
            src={resolvedPoster}
            alt="Close-up wedding photograph of the bride and groom's hands gently holding together"
            className="h-full w-full object-cover object-center"
          />
        </video>
      ) : (
        <img
          src={isCustomVideo ? resolvedPoster : resolvedImage}
          alt="Close-up wedding photograph of the bride and groom's hands gently holding together"
          className="utsavly-hands-photo-reveal h-full w-full object-cover object-center"
        />
      )}

      {/* Subtle warm golden edge vignette to blend harmoniously into the invitation parchment */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 24px rgba(36, 24, 27, 0.14)',
          borderRadius: 'inherit',
        }}
      />
    </figure>
  );
}
