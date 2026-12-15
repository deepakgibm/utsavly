'use client';

import React, { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import type { TemplateCustomConfig } from '@utsavly/shared';
import { useInvitationMusic } from '@/components/guest/BackgroundMusicProvider';
import {
  resolveContrastTextColor,
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
} from '../config/ramMandirConfig';
import {
  DiyaLamp,
  MarigoldToranGarland,
  NagaraShikharaCrest,
  RangoliCorner,
  SandstonePillarColumn,
  SectionBackgroundLayers,
  TempleBellsAccent,
} from './NagaraArchitecture';

export function OpeningTempleStage({
  config,
  brideName,
  groomName,
  monogram,
  weddingDateLabel,
  cityLabel,
  householdName,
  showHouseholdWelcome,
  compact = false,
  onEnter,
}: {
  config: TemplateCustomConfig;
  brideName: string;
  groomName: string | null;
  monogram: string;
  weddingDateLabel: string;
  cityLabel?: string | null;
  householdName?: string;
  showHouseholdWelcome?: boolean;
  compact?: boolean;
  onEnter: () => void;
}) {
  const [entering, setEntering] = useState(false);
  const { triggerStartFromInteraction } = useInvitationMusic();
  const { colors, decorations, content, animations, images, typography, backgrounds } = config;
  const bg = backgrounds.opening;
  const templeBgUrl = images.templeBackground.url.trim();

  const handleEnter = (skipDelay: boolean) => {
    triggerStartFromInteraction();
    if (skipDelay || !animations.enabled || !animations.openingReveal) {
      onEnter();
      return;
    }
    setEntering(true);
    window.setTimeout(() => {
      onEnter();
    }, 360);
  };

  return (
    <section
      aria-label="Ram Mandir Sacred Wedding Entrance"
      data-testid="ram-mandir-opening-stage"
      className={`relative flex w-full flex-col items-center justify-between overflow-hidden px-3 py-6 text-center sm:px-8 sm:py-10 ${
        compact ? 'min-h-[540px]' : 'min-h-[100dvh]'
      }`}
      style={{
        ...resolveSectionBgContainerStyle(bg, colors.primaryBackground),
        opacity: entering ? 0.35 : 1,
        transition: 'opacity 320ms ease-out',
      }}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={colors.primaryBackground}
      />

      {templeBgUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ opacity: Math.min(1, Math.max(0.05, images.templeBackground.opacity / 100)) }}
        >
          <img
            src={templeBgUrl}
            alt=""
            className="h-full w-full"
            style={{
              objectFit: images.templeBackground.fitMode === 'fit' ? 'contain' : 'cover',
              objectPosition: `${images.templeBackground.focalX}% ${images.templeBackground.focalY}%`,
              transform: `scale(${images.templeBackground.zoom})`,
            }}
          />
        </div>
      )}

      {/* Subtle floating saffron/marigold petals */}
      {animations.enabled && animations.floatingPetals && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {['12%', '30%', '52%', '74%', '88%'].map((left, idx) => (
            <span
              key={left}
              className="rma-petal absolute top-0 h-3 w-2 rounded-full opacity-55"
              style={{
                left,
                animationDelay: `${idx * 1.9}s`,
                backgroundColor: idx % 2 === 0 ? colors.buttonColor : colors.borderColor,
              }}
            />
          ))}
        </div>
      )}

      {/* Ornamental outer sandstone border */}
      {decorations.decorativeBorders && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-3xl border-2 opacity-60 sm:inset-5"
          style={{ borderColor: colors.borderColor }}
        />
      )}

      {/* Top Marigold Garland & Nagara Shikhara */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center">
        {decorations.floralOrnaments && (
          <MarigoldToranGarland
            primaryColor={colors.buttonColor}
            accentColor={colors.borderColor}
          />
        )}
        {decorations.templeArch && (
          <NagaraShikharaCrest
            primaryColor={colors.buttonColor}
            accentColor={colors.borderColor}
            sandstoneColor={colors.secondaryBackground}
            redColor={colors.headingColor}
            className="mt-1 h-20 w-auto sm:h-24"
          />
        )}
      </div>

      {/* Main Entrance Frame with Flanking Carved Pillars */}
      <div className="relative z-10 mx-auto my-4 flex w-full max-w-4xl items-stretch justify-center gap-2 sm:gap-5">
        {decorations.carvedPillars && (
          <SandstonePillarColumn
            side="left"
            sandstoneColor={colors.secondaryBackground}
            accentColor={colors.borderColor}
            primaryColor={colors.buttonColor}
            customImageUrl={images.sideDecorImage.url}
          />
        )}

        <div
          className={`rma-temple-card relative flex flex-1 flex-col items-center justify-center px-5 py-7 sm:px-10 sm:py-10 ${
            animations.enabled && animations.openingReveal ? 'rma-opening-reveal' : ''
          }`}
          style={{
            backgroundColor: `${colors.primaryBackground}F2`,
            borderColor: colors.borderColor,
          }}
        >
          {decorations.rangoliPatterns && (
            <>
              <RangoliCorner position="tl" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
              <RangoliCorner position="tr" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
              <RangoliCorner position="bl" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
              <RangoliCorner position="br" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
            </>
          )}

          {decorations.templeBells && (
            <div className="mb-1 flex items-center justify-center gap-8">
              <TempleBellsAccent accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
            </div>
          )}

          {/* Centered Wedding Monogram & Diya Glow */}
          <div className="relative my-2 flex items-center justify-center gap-4">
            {decorations.diyaGlow && (
              <DiyaLamp
                primaryColor={colors.buttonColor}
                accentColor={colors.borderColor}
                glowEnabled={animations.enabled && animations.diyaGlow}
              />
            )}
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 font-serif text-lg font-bold shadow-md sm:h-20 sm:w-20 sm:text-xl"
              style={{
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.borderColor,
                color: colors.headingColor,
              }}
            >
              {monogram}
            </div>
            {decorations.diyaGlow && (
              <DiyaLamp
                primaryColor={colors.buttonColor}
                accentColor={colors.borderColor}
                glowEnabled={animations.enabled && animations.diyaGlow}
              />
            )}
          </div>

          {content.showShloka && content.sanskritShloka?.trim() && (
            <p
              className="mt-2 max-w-md text-xs font-medium leading-relaxed sm:text-sm"
              style={{
                fontFamily: '"Noto Serif Devanagari", Georgia, serif',
                color: colors.coupleNameColor,
              }}
            >
              {content.sanskritShloka}
            </p>
          )}

          <p
            className="mt-2 text-xs font-semibold uppercase tracking-[0.22em] sm:text-sm"
            style={{ color: colors.headingColor }}
          >
            {content.openingBlurb || 'With the blessings of Shri Ram'}
          </p>

          {showHouseholdWelcome && householdName && (
            <div
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-semibold shadow-sm"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: colors.borderColor,
                color: colors.headingColor,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
              <span>Dear {householdName}</span>
            </div>
          )}

          <p
            className="mt-3 text-xs font-medium sm:text-sm"
            style={{ color: colors.bodyTextColor }}
          >
            Together with their families
          </p>

          <h2
            className="mt-2 break-words"
            style={resolveTypographyStyle(typography.coupleName, colors.coupleNameColor, compact ? 2.1 : 2.8)}
          >
            {groomName ? (
              <>
                <span>{brideName}</span>
                <span className="mx-2.5 text-2xl font-normal" style={{ color: colors.borderColor }}>
                  &amp;
                </span>
                <span>{groomName}</span>
              </>
            ) : (
              brideName
            )}
          </h2>

          <p
            className="mt-2 max-w-md text-xs sm:text-sm"
            style={{ color: colors.bodyTextColor }}
          >
            {content.openingSubBlurb || 'Request the pleasure of your gracious presence'}
          </p>

          <p
            className="mt-2 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: colors.headingColor }}
          >
            {weddingDateLabel}
            {cityLabel ? ` • ${cityLabel}` : ''}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-testid="ram-mandir-open-btn"
              onClick={() => handleEnter(false)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02]"
              style={{
                backgroundColor: colors.buttonColor,
                color: resolveContrastTextColor(colors.buttonColor),
              }}
            >
              <span>{content.openingCtaLabel || 'Enter Sacred Invitation'}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-testid="ram-mandir-skip-btn"
              onClick={() => handleEnter(true)}
              className="inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-xs font-semibold transition-colors hover:bg-white/80"
              style={{
                borderColor: colors.borderColor,
                color: colors.headingColor,
                backgroundColor: colors.sectionBackground,
              }}
            >
              Skip Intro
            </button>
          </div>
        </div>

        {decorations.carvedPillars && (
          <SandstonePillarColumn
            side="right"
            sandstoneColor={colors.secondaryBackground}
            accentColor={colors.borderColor}
            primaryColor={colors.buttonColor}
            customImageUrl={images.sideDecorImage.url}
          />
        )}
      </div>

      <div className="relative z-10 h-2" aria-hidden="true" />
    </section>
  );
}
