'use client';

import React from 'react';
import type { CardBackgroundConfig, CoverImageSettings, TemplateCustomConfig } from '@utsavly/shared';
import { CardBackgroundLayer } from '@/components/themes/CardBackgroundLayer';
import { CoverPhotoFrame } from '@/components/themes/CoverPhotoFrame';
import {
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
} from '../config/ramMandirConfig';
import {
  LotusDivider,
  MarigoldToranGarland,
  NagaraShikharaCrest,
  SandstonePillarColumn,
  SectionBackgroundLayers,
} from './NagaraArchitecture';

export function TempleHero({
  config,
  brideName,
  groomName,
  monogram,
  headline,
  subheadline,
  weddingDateLabel,
  venueName,
  city,
  coverImageUrl,
  coverImageSettings,
  householdName,
  showHouseholdWelcome,
  compact = false,
  cardBackground,
}: {
  config: TemplateCustomConfig;
  brideName: string;
  groomName: string | null;
  monogram: string;
  headline: string;
  subheadline?: string | null;
  weddingDateLabel: string;
  venueName?: string | null;
  city?: string | null;
  coverImageUrl?: string | null;
  coverImageSettings?: Partial<CoverImageSettings> | null;
  householdName?: string;
  showHouseholdWelcome?: boolean;
  compact?: boolean;
  cardBackground?: Partial<CardBackgroundConfig> | null;
}) {
  const { colors, decorations, content, typography, images, backgrounds } = config;
  const bg = backgrounds.hero;
  const effectiveHeroPhoto = coverImageUrl?.trim() || images.couplePhoto.url.trim() || '';
  const showHeroPhoto = decorations.heroShowPhoto && Boolean(effectiveHeroPhoto);
  const isBgPhotoLayout = showHeroPhoto && coverImageSettings?.layout === 'background';

  return (
    <header
      id="invitation-hero"
      className="relative overflow-hidden border-b px-3 py-8 sm:px-6 sm:py-12"
      style={{
        ...resolveSectionBgContainerStyle(bg, colors.primaryBackground),
        borderColor: `${colors.borderColor}66`,
      }}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={colors.primaryBackground}
      />

      {isBgPhotoLayout && effectiveHeroPhoto && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-25">
          <CoverPhotoFrame
            src={effectiveHeroPhoto}
            alt=""
            settings={coverImageSettings}
            accentColor={colors.borderColor}
            surfaceColor={colors.sectionBackground}
          />
        </div>
      )}

      {/* Optional Header Image & Mantra Tagline */}
      <div className="relative z-10 mx-auto max-w-4xl text-center">
        {images.headerImage.url.trim() && (
          <div className="mx-auto mb-3 max-h-20 max-w-xs overflow-hidden rounded-xl border" style={{ borderColor: colors.borderColor }}>
            <img
              src={images.headerImage.url}
              alt="Sacred wedding header banner"
              className="h-20 w-full"
              style={{
                objectFit: images.headerImage.fitMode === 'fit' ? 'contain' : 'cover',
                objectPosition: `${images.headerImage.focalX}% ${images.headerImage.focalY}%`,
              }}
            />
          </div>
        )}
        {content.headerTagline && (
          <p
            className="text-xs font-semibold tracking-[0.22em] sm:text-sm"
            style={{
              fontFamily: '"Noto Serif Devanagari", "Cormorant Garamond", serif',
              color: colors.headingColor,
            }}
          >
            {content.headerTagline}
          </p>
        )}
      </div>

      {/* Central Nagara Temple Arch + Carved Pillars */}
      <div className="relative z-10 mx-auto mt-4 flex max-w-5xl items-stretch justify-center gap-2 sm:gap-5">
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
          className="relative flex-1 overflow-hidden border-2 px-4 pb-8 pt-4 shadow-xl sm:px-10 sm:pb-10 sm:pt-6"
          style={{
            backgroundColor: `${colors.primaryBackground}F5`,
            borderColor: colors.borderColor,
            borderTopLeftRadius: decorations.templeArch ? '140px' : '24px',
            borderTopRightRadius: decorations.templeArch ? '140px' : '24px',
            borderBottomLeftRadius: '24px',
            borderBottomRightRadius: '24px',
          }}
        >
          <CardBackgroundLayer config={cardBackground} />
          {decorations.floralOrnaments && (
            <div className="relative z-10 mx-auto max-w-xl">
              <MarigoldToranGarland
                primaryColor={colors.buttonColor}
                accentColor={colors.borderColor}
              />
            </div>
          )}

          {decorations.templeArch && (
            <div className="relative z-10 mt-1 flex justify-center">
              {images.templeElementImage.url.trim() ? (
                <img
                  src={images.templeElementImage.url}
                  alt="Temple arch ornament"
                  className="h-20 w-auto object-contain sm:h-24"
                />
              ) : (
                <NagaraShikharaCrest
                  primaryColor={colors.buttonColor}
                  accentColor={colors.borderColor}
                  sandstoneColor={colors.secondaryBackground}
                  redColor={colors.headingColor}
                  className="h-20 w-auto sm:h-24"
                />
              )}
            </div>
          )}

          <div className="relative z-10 mt-2 text-center">
            {showHouseholdWelcome && householdName && (
              <p
                className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]"
                style={{ color: colors.headingColor }}
              >
                Warm Welcome, {householdName}
              </p>
            )}

            <p
              className="text-xs font-semibold uppercase tracking-[0.24em]"
              style={{ color: colors.headingColor }}
            >
              {headline || 'Shubh Vivah'}
            </p>
            {subheadline && (
              <p className="mt-1 text-xs sm:text-sm" style={{ color: colors.bodyTextColor }}>
                {subheadline}
              </p>
            )}

            <h1
              className="mt-2 break-words"
              style={resolveTypographyStyle(typography.coupleName, colors.coupleNameColor, compact ? 2.2 : 3.2)}
            >
              {groomName ? (
                <>
                  <span>{brideName}</span>
                  <span className="mx-3 font-normal" style={{ color: colors.borderColor }}>
                    &amp;
                  </span>
                  <span>{groomName}</span>
                </>
              ) : (
                brideName
              )}
            </h1>

            <LotusDivider
              accentColor={colors.borderColor}
              primaryColor={colors.buttonColor}
              showLotus={decorations.lotusMotifs}
            />

            {/* Couple Photo or Ceremonial Monogram Medallion */}
            {showHeroPhoto && effectiveHeroPhoto && !isBgPhotoLayout ? (
              <div className="mx-auto mt-4 max-w-md">
                <CoverPhotoFrame
                  src={effectiveHeroPhoto}
                  alt={`${brideName}${groomName ? ` and ${groomName}` : ''} wedding portrait`}
                  settings={coverImageSettings}
                  accentColor={colors.borderColor}
                  surfaceColor={colors.sectionBackground}
                  testId="ram-mandir-hero-photo"
                />
              </div>
            ) : (
              decorations.weddingMotifs && (
                <div
                  className="mx-auto my-3 flex h-24 w-24 items-center justify-center rounded-full border-2 shadow-inner"
                  style={{
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.borderColor,
                  }}
                >
                  {images.centerIllustrationImage.url.trim() ? (
                    <img
                      src={images.centerIllustrationImage.url}
                      alt="Wedding emblem"
                      className="h-16 w-16 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className="font-serif text-2xl font-bold"
                      style={{ color: colors.headingColor }}
                    >
                      {monogram}
                    </span>
                  )}
                </div>
              )
            )}

            <p
              className="mt-4 text-sm font-semibold uppercase tracking-[0.16em]"
              style={{ color: colors.headingColor }}
            >
              {weddingDateLabel}
            </p>
            {(venueName || city) && (
              <p className="mt-1 text-xs sm:text-sm" style={{ color: colors.bodyTextColor }}>
                {[venueName, city].filter(Boolean).join(' • ')}
              </p>
            )}
            {content.heroShortMessage && (
              <p
                className="mx-auto mt-3 max-w-xl text-sm leading-relaxed"
                style={resolveTypographyStyle(typography.body, colors.bodyTextColor, 0.95)}
              >
                {content.heroShortMessage}
              </p>
            )}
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
    </header>
  );
}
