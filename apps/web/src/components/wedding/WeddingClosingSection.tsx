'use client';

import React from 'react';
import type {
  ClosingSectionConfig,
  HinduPalettePreset,
  SacredDeityKey,
} from '@utsavly/shared';
import { SacredDeityEmblem } from './HinduMotifs';

function DecorativeGlowingLantern({
  side,
  gold,
  primary,
}: {
  side: 'left' | 'right';
  gold: string;
  primary: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-3 flex flex-col items-center sm:top-4 ${
        side === 'left' ? 'left-8 sm:left-16' : 'right-8 sm:right-16'
      }`}
    >
      <div className="h-5 w-px sm:h-9" style={{ backgroundColor: gold }} />
      <div className="relative">
        {/* Warm Lantern Glow Halo */}
        <div
          className="utsavly-glow absolute -inset-3 rounded-full blur-md"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(245,158,11,0.12) 70%, transparent 100%)',
          }}
        />
        <svg width="34" height="48" viewBox="0 0 36 52" fill="none" className="relative">
          <path d="M10 14Q18 4 26 14Z" fill={primary} stroke={gold} strokeWidth="1.2" />
          <rect
            x="9"
            y="14"
            width="18"
            height="24"
            rx="4"
            fill="#FEF3C7"
            stroke={gold}
            strokeWidth="1.6"
          />
          <path d="M18 19C21 24 22 29 18 32C14 29 15 24 18 19Z" fill="#F59E0B" />
          <path d="M7 38H29L18 47Z" fill={primary} stroke={gold} strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  );
}

const CLOSING_PARTICLES = [
  { left: '14%', top: '34%', delay: '0s', size: 5 },
  { left: '28%', top: '70%', delay: '1.1s', size: 4 },
  { left: '52%', top: '22%', delay: '2.0s', size: 5 },
  { left: '74%', top: '68%', delay: '0.6s', size: 6 },
  { left: '84%', top: '38%', delay: '1.6s', size: 4 },
];

export function WeddingClosingSection({
  closing,
  palette,
  deityKey = 'ganesha',
  customDeityImageUrl,
  groomFamilyLabel,
  brideFamilyLabel,
  familyNamesFallback,
  welcomingHosts = [],
  closingText,
}: {
  closing?: ClosingSectionConfig;
  palette: HinduPalettePreset;
  deityKey?: SacredDeityKey;
  customDeityImageUrl?: string;
  groomFamilyLabel?: string;
  brideFamilyLabel?: string;
  familyNamesFallback?: string | null;
  welcomingHosts?: string[];
  closingText?: string;
}) {
  if (closing && !closing.enabled) return null;

  const showGanesh = closing?.showGaneshEmblem ?? true;
  const showLanterns = closing?.showLanterns ?? true;
  const showFlorals = closing?.showFlorals ?? true;

  const famParts = [groomFamilyLabel?.trim(), brideFamilyLabel?.trim()].filter(Boolean);
  const familyLine =
    famParts.length > 0
      ? `The ${famParts.join(' & ')} ${famParts.length > 1 ? 'Families' : 'Family'}`
      : familyNamesFallback?.trim() || '';

  const headline = closing?.headline?.trim() || "We can't wait to celebrate with you";
  const blessingNote =
    closing?.blessingNote?.trim() || closingText?.trim() || 'With love, warmth & gratitude';

  return (
    <section
      id="closing-section"
      data-testid="wedding-closing-section"
      className="mx-auto w-full max-w-3xl px-3 pt-4 pb-8 sm:px-6"
    >
      <div
        className="relative overflow-hidden rounded-t-[140px] rounded-b-3xl border-2 px-6 pt-12 pb-10 text-center shadow-2xl sm:px-12 sm:pt-16 sm:pb-12"
        style={{
          background: `radial-gradient(circle at 50% 24%, #FFFDF8 0%, ${palette.surface} 46%, ${palette.background} 100%)`,
          borderColor: palette.accent,
          color: palette.text,
        }}
      >
        {/* Warm golden aura + particles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 22%, rgba(251, 191, 36, 0.16), transparent 60%)',
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {CLOSING_PARTICLES.map((p, i) => (
            <span
              key={i}
              className="utsavly-mote absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                animationDelay: p.delay,
                backgroundColor: palette.accent,
                boxShadow: `0 0 8px ${palette.accent}`,
              }}
            />
          ))}
        </div>

        {/* Ornamental glowing lanterns */}
        {showLanterns && (
          <>
            <DecorativeGlowingLantern side="left" gold={palette.accent} primary={palette.primary} />
            <DecorativeGlowingLantern side="right" gold={palette.accent} primary={palette.primary} />
          </>
        )}

        {/* Corner gentle florals */}
        {showFlorals && (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 90 90"
              className="utsavly-breeze-left pointer-events-none absolute bottom-0 left-0 h-20 w-20 opacity-80 sm:h-24 sm:w-24"
              fill="none"
            >
              <path d="M6 84C20 58 38 44 64 36C44 58 28 72 12 84Z" fill="#6F8A6F" fillOpacity="0.6" />
              <circle cx="26" cy="64" r="10" fill={palette.primary} fillOpacity="0.72" />
              <circle cx="44" cy="74" r="7" fill="#FFFDF7" stroke={palette.accent} strokeWidth="1" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 90 90"
              className="utsavly-breeze-right pointer-events-none absolute right-0 bottom-0 h-20 w-20 opacity-80 sm:h-24 sm:w-24"
              fill="none"
            >
              <path d="M6 84C20 58 38 44 64 36C44 58 28 72 12 84Z" fill="#6F8A6F" fillOpacity="0.6" />
              <circle cx="26" cy="64" r="10" fill={palette.primary} fillOpacity="0.72" />
              <circle cx="44" cy="74" r="7" fill="#FFFDF7" stroke={palette.accent} strokeWidth="1" />
            </svg>
          </>
        )}

        <div className="relative z-10 mx-auto max-w-lg space-y-4">
          {showGanesh && (
            <div className="relative mx-auto w-fit">
              <div
                aria-hidden="true"
                className="utsavly-glow pointer-events-none absolute -inset-3 rounded-full blur-md"
                style={{
                  background: `radial-gradient(circle, ${palette.accent}55 0%, transparent 72%)`,
                }}
              />
              <div className="relative">
                <SacredDeityEmblem
                  deity={deityKey}
                  customImageUrl={customDeityImageUrl}
                  color={palette.accent}
                  size={66}
                />
              </div>
            </div>
          )}

          <p
            className="text-xs font-semibold tracking-widest uppercase"
            style={{ color: palette.text }}
          >
            {blessingNote}
          </p>

          <h2
            className="font-serif text-3xl font-bold leading-snug sm:text-4xl"
            style={{ color: palette.primary }}
          >
            {headline}
          </h2>

          {familyLine && (
            <p className="font-serif text-lg font-semibold sm:text-xl" style={{ color: palette.primary }}>
              {familyLine}
            </p>
          )}

          {welcomingHosts.length > 0 && (
            <div className="pt-1">
              <p
                className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: palette.primary }}
              >
                Looking Forward to Welcoming You
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {welcomingHosts.map((host, i) => (
                  <span
                    key={`${host}-${i}`}
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                      borderColor: `${palette.accent}66`,
                      backgroundColor: 'rgba(255,255,255,0.75)',
                    }}
                  >
                    {host}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="pt-2 text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: palette.primary }}>
            ॥ शुभ विवाह ॥
          </p>
        </div>
      </div>
    </section>
  );
}
