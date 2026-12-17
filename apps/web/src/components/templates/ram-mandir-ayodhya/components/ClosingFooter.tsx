'use client';

import React from 'react';
import { Mail, Phone } from 'lucide-react';
import type { TemplateCustomConfig } from '@utsavly/shared';
import { PoweredByFooter } from '@/components/guest/PoweredByFooter';
import {
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  useScrollReveal,
} from '../config/ramMandirConfig';
import {
  DiyaLamp,
  LotusDivider,
  MarigoldToranGarland,
  SectionBackgroundLayers,
} from './NagaraArchitecture';

export function ClosingFooter({
  config,
  monogram,
  signOffNames,
  coverImageUrl,
  guestContactPhone,
  guestContactEmail,
  showContacts,
}: {
  config: TemplateCustomConfig;
  monogram: string;
  signOffNames: string;
  coverImageUrl?: string | null;
  guestContactPhone?: string | null;
  guestContactEmail?: string | null;
  showContacts: boolean;
}) {
  const { colors, decorations, content, typography, images, animations, backgrounds } = config;
  const bg = backgrounds.footer;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);
  const footerBgFallback = colors.foreground;
  const coupleThumb = images.footerImage.url.trim() || images.couplePhoto.url.trim() || coverImageUrl?.trim() || '';

  return (
    <footer
      ref={reveal.ref}
      className={`relative overflow-hidden border-t-4 px-4 py-12 text-center text-[#F9F3E7] sm:px-8 ${reveal.className}`}
      style={{
        ...resolveSectionBgContainerStyle(bg, footerBgFallback),
        borderColor: colors.borderColor,
      }}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={footerBgFallback}
      />

      <div className="relative z-10 mx-auto max-w-3xl">
        {decorations.floralOrnaments && (
          <div className="mx-auto mb-4 max-w-xl">
            <MarigoldToranGarland
              primaryColor={colors.buttonColor}
              accentColor={colors.borderColor}
            />
          </div>
        )}

        <div className="flex items-center justify-center gap-4">
          {decorations.diyaGlow && (
            <DiyaLamp
              primaryColor={colors.buttonColor}
              accentColor={colors.borderColor}
              glowEnabled={animations.enabled && animations.diyaGlow}
            />
          )}

          {decorations.footerShowCouplePhoto && coupleThumb ? (
            <div
              className="h-20 w-20 overflow-hidden rounded-full border-2 shadow-lg"
              style={{ borderColor: colors.borderColor }}
            >
              <img src={coupleThumb} alt={signOffNames} className="h-full w-full object-cover" />
            </div>
          ) : (
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 font-serif text-lg font-bold shadow-md"
              style={{
                backgroundColor: colors.headingColor,
                borderColor: colors.borderColor,
                color: '#F9F3E7',
              }}
            >
              {monogram}
            </div>
          )}

          {decorations.diyaGlow && (
            <DiyaLamp
              primaryColor={colors.buttonColor}
              accentColor={colors.borderColor}
              glowEnabled={animations.enabled && animations.diyaGlow}
            />
          )}
        </div>

        <p
          className="mx-auto mt-5 max-w-xl leading-relaxed text-[#F9F3E7]"
          style={resolveTypographyStyle(typography.body, '#F9F3E7', 1)}
        >
          {content.closingMessage ||
            'With the blessings of the Almighty and the love of our families, we look forward to celebrating this special occasion with you.'}
        </p>

        <LotusDivider
          accentColor={colors.borderColor}
          primaryColor={colors.buttonColor}
          showLotus={decorations.lotusMotifs}
        />

        <p
          className="font-serif text-2xl font-semibold text-[#F1E5D0]"
          style={{ fontFamily: `"${typography.coupleName.fontFamily}", Georgia, serif` }}
        >
          {signOffNames}
        </p>

        {showContacts && (guestContactPhone || guestContactEmail) && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs">
            {guestContactPhone && (
              <a
                href={`tel:${guestContactPhone}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-[#F9F3E7] hover:bg-white/10"
                style={{ borderColor: colors.borderColor }}
              >
                <Phone className="h-3.5 w-3.5" style={{ color: colors.borderColor }} />
                {guestContactPhone}
              </a>
            )}
            {guestContactEmail && (
              <a
                href={`mailto:${guestContactEmail}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-[#F9F3E7] hover:bg-white/10"
                style={{ borderColor: colors.borderColor }}
              >
                <Mail className="h-3.5 w-3.5" style={{ color: colors.borderColor }} />
                {guestContactEmail}
              </a>
            )}
          </div>
        )}

        <PoweredByFooter
          textColor="#F1E5D0"
          accentColor={colors.borderColor}
          className="mt-7 border-t border-white/15 pt-4"
        />
      </div>
    </footer>
  );
}
