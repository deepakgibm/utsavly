'use client';

import React from 'react';
import type { CardBackgroundConfig, TemplateCustomConfig } from '@utsavly/shared';
import { CardBackgroundLayer } from '@/components/themes/CardBackgroundLayer';
import {
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  useScrollReveal,
} from '../config/ramMandirConfig';
import { LotusDivider, RangoliCorner, SectionBackgroundLayers } from './NagaraArchitecture';

export function InvitationMessageSection({
  config,
  brideName,
  groomName,
  familyBlessings,
  invitationMessage,
  weddingDateLabel,
  cardBackground,
}: {
  config: TemplateCustomConfig;
  brideName: string;
  groomName: string | null;
  familyBlessings?: string | null;
  invitationMessage: string;
  weddingDateLabel: string;
  cardBackground?: Partial<CardBackgroundConfig> | null;
}) {
  const { colors, decorations, content, typography, animations, backgrounds } = config;
  const bg = backgrounds.invitation;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);

  return (
    <section
      id="invitation-message-section"
      ref={reveal.ref}
      aria-labelledby="rma-invitation-heading"
      className={`relative px-4 py-10 sm:px-6 ${reveal.className}`}
      style={resolveSectionBgContainerStyle(bg, colors.primaryBackground)}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={colors.primaryBackground}
      />

      <div
        className="rma-temple-card relative z-10 mx-auto max-w-3xl overflow-hidden px-6 py-8 text-center sm:px-10 sm:py-10"
        style={{
          backgroundColor: colors.primaryBackground,
          borderColor: colors.borderColor,
        }}
      >
        <CardBackgroundLayer config={cardBackground} />
        <div className="relative z-10">
        {decorations.rangoliPatterns && (
          <>
            <RangoliCorner position="tl" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
            <RangoliCorner position="tr" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
            <RangoliCorner position="bl" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
            <RangoliCorner position="br" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
          </>
        )}

        <h2
          id="rma-invitation-heading"
          style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.9)}
        >
          {content.invitationHeading || 'An Auspicious Beginning'}
        </h2>

        {content.showShloka && content.sanskritShloka?.trim() && (
          <div
            className="mx-auto mt-3 max-w-xl rounded-2xl border px-4 py-3"
            style={{
              backgroundColor: colors.sectionBackground,
              borderColor: `${colors.borderColor}66`,
            }}
          >
            <p
              className="text-sm font-medium leading-relaxed sm:text-base"
              style={{
                fontFamily: '"Noto Serif Devanagari", Georgia, serif',
                color: colors.headingColor,
              }}
            >
              {content.sanskritShloka}
            </p>
            {content.shlokaMeaning?.trim() && (
              <p className="mt-1 text-xs italic opacity-85" style={{ color: colors.bodyTextColor }}>
                {content.shlokaMeaning}
              </p>
            )}
          </div>
        )}

        <LotusDivider
          accentColor={colors.borderColor}
          primaryColor={colors.buttonColor}
          showLotus={decorations.lotusMotifs}
        />

        <div className="mt-4 space-y-2">
          <p
            className="break-words"
            style={resolveTypographyStyle(typography.coupleName, colors.coupleNameColor, 1.75)}
          >
            {groomName ? `${brideName} & ${groomName}` : brideName}
          </p>

          {(content.brideParents || content.groomParents) && (
            <div className="mx-auto grid max-w-xl gap-3 pt-2 text-xs sm:grid-cols-2 sm:text-sm">
              {content.brideParents && (
                <div
                  className="rounded-xl border px-3 py-2.5"
                  style={{
                    backgroundColor: colors.sectionBackground,
                    borderColor: `${colors.borderColor}66`,
                  }}
                >
                  <p className="font-semibold" style={{ color: colors.headingColor }}>
                    {brideName}
                  </p>
                  <p className="mt-0.5" style={{ color: colors.bodyTextColor }}>
                    {content.brideParents}
                  </p>
                </div>
              )}
              {content.groomParents && (
                <div
                  className="rounded-xl border px-3 py-2.5"
                  style={{
                    backgroundColor: colors.sectionBackground,
                    borderColor: `${colors.borderColor}66`,
                  }}
                >
                  <p className="font-semibold" style={{ color: colors.headingColor }}>
                    {groomName || 'Groom'}
                  </p>
                  <p className="mt-0.5" style={{ color: colors.bodyTextColor }}>
                    {content.groomParents}
                  </p>
                </div>
              )}
            </div>
          )}

          {familyBlessings && (
            <p
              className="mx-auto max-w-xl pt-2 text-sm italic"
              style={{ color: colors.headingColor }}
            >
              {familyBlessings}
            </p>
          )}
        </div>

        <p
          className="mx-auto mt-4 max-w-2xl whitespace-pre-line"
          style={resolveTypographyStyle(typography.body, colors.bodyTextColor, 1)}
        >
          {invitationMessage}
        </p>

        {content.hindiInvitationText?.trim() && (
          <p
            className="mx-auto mt-4 max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed sm:text-base"
            style={{
              fontFamily: '"Noto Serif Devanagari", Georgia, serif',
              color: colors.bodyTextColor,
            }}
          >
            {content.hindiInvitationText}
          </p>
        )}

        <p
          className="mt-5 inline-block rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em]"
          style={{
            backgroundColor: colors.secondaryBackground,
            borderColor: colors.borderColor,
            color: colors.headingColor,
          }}
        >
          {weddingDateLabel}
        </p>
        </div>
      </div>
    </section>
  );
}
