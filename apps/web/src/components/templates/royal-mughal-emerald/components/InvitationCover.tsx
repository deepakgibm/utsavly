'use client';

import React from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import type { CardBackgroundConfig, CoverImageSettings, SacredCrestType } from '@utsavly/shared';
import { CardBackgroundLayer } from '@/components/themes/CardBackgroundLayer';
import { CoverPhotoFrame } from '@/components/themes/CoverPhotoFrame';
import { CornerFlorals, GoldDivider, HangingLanterns, SacredCrest } from './MughalOrnaments';
import { ROYAL_MUGHAL_EMERALD_PALETTE } from '../config/royalMughalEmeraldConfig';

function AnimatedLetters({ text, baseDelay = 0 }: { text: string; baseDelay?: number }) {
  return (
    <span aria-hidden="true">
      {Array.from(text).map((ch, idx) => (
        <span
          key={`${idx}-${ch}`}
          className="rme-letter-in"
          style={{ animationDelay: `${baseDelay + idx * 35}ms` }}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </span>
  );
}

export function InvitationCover({
  first,
  second,
  eventTitle,
  familyBlessings,
  subheadline,
  headline,
  formattedMainEventDate,
  venueName,
  city,
  coverImageUrl,
  coverImageSettings,
  householdName,
  showFamilyDetails = true,
  compact = false,
  nextSectionId = 'rme-save-the-date',
  cardBackground,
  customTextColor,
  sacredCrest = 'om',
  monogram = 'A & A',
  showCornerFlorals = true,
  showHangingLanterns = true,
  hostInvitationName,
  hostInvitePhrase,
}: {
  first: string;
  second: string | null;
  eventTitle: string;
  familyBlessings?: string | null;
  subheadline?: string | null;
  headline: string;
  formattedMainEventDate: string;
  venueName?: string | null;
  city?: string | null;
  coverImageUrl?: string | null;
  coverImageSettings?: Partial<CoverImageSettings> | null;
  householdName?: string;
  showFamilyDetails?: boolean;
  compact?: boolean;
  nextSectionId?: string;
  cardBackground?: Partial<CardBackgroundConfig> | null;
  customTextColor?: string;
  sacredCrest?: SacredCrestType;
  monogram?: string;
  showCornerFlorals?: boolean;
  showHangingLanterns?: boolean;
  hostInvitationName?: string;
  hostInvitePhrase?: string;
}) {
  const fullAccessibleTitle = second ? `${first} & ${second}` : first || eventTitle;

  return (
    <header
      id="invitation-hero"
      className="rme-hero-section rme-backdrop-wash"
      aria-label="Wedding Invitation Cover"
    >
      {showCornerFlorals && <CornerFlorals />}
      {showHangingLanterns && <HangingLanterns compact={compact} />}

      <div className="rme-arch-card" style={customTextColor ? { color: customTextColor } : undefined}>
        <CardBackgroundLayer config={cardBackground} />
        <div className="relative z-10">
        <div className="mx-auto mb-3 flex justify-center">
          <SacredCrest crest={sacredCrest} monogram={monogram} className="h-16 w-16 sm:h-20 sm:w-20" />
        </div>

        <p
          className="text-xs font-semibold uppercase tracking-[0.26em]"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
        >
          {subheadline?.trim() || 'Shubh Aamantran • Together with their families'}
        </p>

        {hostInvitationName && (
          <div className="mt-3 space-y-0.5 text-center">
            <p className="rme-serif text-lg font-semibold" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}>
              {hostInvitationName}
            </p>
            {hostInvitePhrase && (
              <p className="text-xs font-medium uppercase tracking-[0.16em]" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}>
                {hostInvitePhrase}
              </p>
            )}
          </div>
        )}

        {householdName && (
          <p
            className="mt-2 inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-semibold"
            style={{
              borderColor: 'rgba(11, 93, 75, 0.25)',
              backgroundColor: 'rgba(11, 93, 75, 0.06)',
              color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald,
            }}
          >
            Warmly inviting {householdName}
          </p>
        )}

        <h1 className="rme-hero-names rme-serif mt-4" aria-label={fullAccessibleTitle}>
          <AnimatedLetters text={first} baseDelay={80} />
          {second && (
            <>
              <span
                aria-hidden="true"
                className="mx-3 inline-block font-normal italic"
                style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
              >
                &amp;
              </span>
              <span className="inline-block">
                <AnimatedLetters text={second} baseDelay={240} />
              </span>
            </>
          )}
        </h1>

        {showFamilyDetails && familyBlessings && (
          <p
            className="mx-auto mt-3 max-w-md text-sm font-medium leading-relaxed"
            style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
          >
            {familyBlessings}
          </p>
        )}

        <GoldDivider />

        {coverImageUrl && (
          <div className="mx-auto my-6 max-w-md overflow-hidden rounded-[22px] border-2 border-[#b8892f]/60 bg-[#fffdf8] p-2 shadow-md">
            <CoverPhotoFrame
              src={coverImageUrl}
              alt={`${fullAccessibleTitle} portrait`}
              settings={coverImageSettings}
              accentColor={ROYAL_MUGHAL_EMERALD_PALETTE.gold}
              surfaceColor={ROYAL_MUGHAL_EMERALD_PALETTE.paper}
              isMinimal={false}
            />
          </div>
        )}

        <p
          className="rme-serif mx-auto max-w-lg text-lg italic leading-relaxed sm:text-xl"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.ink }}
        >
          {headline}
        </p>

        <div
          className="mx-auto mt-6 inline-flex flex-col items-center gap-1 rounded-2xl border px-6 py-3.5"
          style={{
            borderColor: 'rgba(184, 137, 47, 0.48)',
            backgroundColor: 'rgba(11, 93, 75, 0.04)',
          }}
        >
          <span
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
          >
            Ceremony Date
          </span>
          <span
            className="rme-serif text-xl font-semibold sm:text-2xl"
            style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
          >
            {formattedMainEventDate}
          </span>
          {(venueName || city) && (
            <span
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {[venueName, city].filter(Boolean).join(', ')}
            </span>
          )}
        </div>

        {!compact && (
          <div className="mt-7 flex justify-center">
            <a href={`#${nextSectionId}`} className="rme-btn-outline">
              <span>Explore Celebrations</span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}
        </div>
      </div>
    </header>
  );
}
