'use client';

import React, { useState } from 'react';
import {
  CoverImageSettings,
  normalizeCoverImageSettings,
  resolveCoverAspectRatio,
} from '@utsavly/shared';

function parseAspectNumeric(ratio: string): number {
  const parts = ratio.split('/').map((p) => Number(p.trim()));
  if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
    return parts[0] / parts[1];
  }
  return 4 / 3;
}

export function CoverPhotoFrame({
  src,
  alt,
  settings,
  accentColor,
  surfaceColor,
  isMinimal = false,
  className = '',
  testId = 'invitation-cover-frame',
}: {
  src: string;
  alt: string;
  settings?: Partial<CoverImageSettings> | null;
  accentColor: string;
  surfaceColor: string;
  isMinimal?: boolean;
  className?: string;
  testId?: string;
}) {
  const normalized = normalizeCoverImageSettings(settings, src);
  const [loaded, setLoaded] = useState(false);

  const aspectRatio = resolveCoverAspectRatio(normalized);
  const numericAr = parseAspectNumeric(aspectRatio);
  const isQuarterTurn = normalized.rotation === 90 || normalized.rotation === 270;
  const rotationCompensation = isQuarterTurn
    ? normalized.fitMode === 'fit'
      ? Math.min(numericAr, 1 / numericAr)
      : Math.max(numericAr, 1 / numericAr)
    : 1;

  const effectiveScale = Number((normalized.zoom * rotationCompensation).toFixed(3));
  const objectPosition = `${normalized.focalX}% ${normalized.focalY}%`;

  const imgElement = (
    <img
      src={src}
      alt={alt}
      fetchPriority="high"
      onLoad={() => setLoaded(true)}
      data-testid="invitation-cover-image"
      data-focal-x={normalized.focalX}
      data-focal-y={normalized.focalY}
      data-zoom={normalized.zoom}
      data-rotation={normalized.rotation}
      data-layout={normalized.layout}
      data-aspect-preset={normalized.aspectPreset}
      data-fit-mode={normalized.fitMode}
      style={{
        objectFit: normalized.fitMode === 'fit' ? 'contain' : 'cover',
        objectPosition,
        transformOrigin: objectPosition,
        transform: `scale(${effectiveScale}) rotate(${normalized.rotation}deg)`,
      }}
      className={`h-full w-full transition-opacity duration-300 select-none ${
        loaded ? 'opacity-100' : 'opacity-90'
      }`}
    />
  );

  // Full-bleed background layer handled inside InvitationRenderer header
  if (normalized.layout === 'background') {
    return (
      <div
        data-testid={testId}
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: surfaceColor }}
      >
        {imgElement}
      </div>
    );
  }

  // Option C: Framed — Refined wedding card frame with gentle matte spacing
  if (normalized.layout === 'framed') {
    return (
      <div
        data-testid={testId}
        className={`mx-auto w-full max-w-lg ${
          isMinimal ? 'border p-2 sm:p-2.5' : 'rounded-2xl border-2 p-2 shadow-xl sm:p-3'
        } ${className}`}
        style={{
          borderColor: accentColor,
          backgroundColor: surfaceColor,
        }}
      >
        <div
          className={`relative w-full overflow-hidden ${isMinimal ? '' : 'rounded-xl'}`}
          style={{
            aspectRatio,
            backgroundColor: `${accentColor}14`,
          }}
        >
          {imgElement}
        </div>
      </div>
    );
  }

  // Option B: Portrait hero — Centered editorial portrait showcase
  if (normalized.layout === 'portrait-hero') {
    return (
      <div
        data-testid={testId}
        className={`mx-auto w-full max-w-[300px] overflow-hidden sm:max-w-[340px] ${
          isMinimal ? 'border p-1.5' : 'rounded-2xl border-2 shadow-xl'
        } ${className}`}
        style={{
          aspectRatio,
          borderColor: accentColor,
          backgroundColor: surfaceColor,
        }}
      >
        {imgElement}
      </div>
    );
  }

  // Option A: Full-width hero — Generous landscape presentation
  return (
    <div
      data-testid={testId}
      className={`mx-auto w-full max-w-3xl overflow-hidden ${
        isMinimal ? 'border p-1.5' : 'rounded-2xl border shadow-xl'
      } ${className}`}
      style={{
        aspectRatio,
        borderColor: accentColor,
        backgroundColor: surfaceColor,
      }}
    >
      {imgElement}
    </div>
  );
}
