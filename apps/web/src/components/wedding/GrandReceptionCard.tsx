'use client';

import React, { useEffect, useRef, useState } from 'react';
import type {
  HinduPalettePreset,
  ReceptionSectionConfig,
  ReceptionThemeId,
} from '@utsavly/shared';
import { Calendar, Clock, MapPin, Sparkles } from 'lucide-react';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';

interface ReceptionPalette {
  bg: string;
  titleColor: string;
  accentGold: string;
  textColor: string;
  borderColor: string;
  pillBg: string;
  isDark: boolean;
}

export const RECEPTION_THEME_OPTIONS: Array<{
  id: ReceptionThemeId;
  label: string;
  swatch: string;
}> = [
  { id: 'royal-maroon-gold', label: 'Royal Maroon & Gold', swatch: '#5E111E' },
  { id: 'emerald-gold', label: 'Emerald Green & Antique Gold', swatch: '#074235' },
  { id: 'navy-champagne', label: 'Midnight Navy & Champagne', swatch: '#14244B' },
  { id: 'burgundy-rose', label: 'Burgundy & Rose Gold', swatch: '#4B162D' },
  { id: 'ivory-champagne', label: 'Ivory & Champagne Gold', swatch: '#FBF5E8' },
  { id: 'custom', label: 'Custom Background Colour', swatch: '#0A483A' },
];

function isHexDark(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return true;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.55;
}

function resolveReceptionPalette(
  theme: ReceptionThemeId,
  customBgColor?: string,
): ReceptionPalette {
  switch (theme) {
    case 'emerald-gold':
      return {
        bg: 'radial-gradient(circle at 50% 25%, #0D614F 0%, #074235 55%, #03261E 100%)',
        titleColor: '#F6DB94',
        accentGold: '#D8AF56',
        textColor: '#F3EFE4',
        borderColor: '#D8AF56',
        pillBg: 'rgba(255, 250, 236, 0.10)',
        isDark: true,
      };
    case 'navy-champagne':
      return {
        bg: 'radial-gradient(circle at 50% 25%, #1E356B 0%, #132248 58%, #0A132C 100%)',
        titleColor: '#F7E1A6',
        accentGold: '#D4B064',
        textColor: '#F1F4FA',
        borderColor: '#D4B064',
        pillBg: 'rgba(255, 255, 255, 0.09)',
        isDark: true,
      };
    case 'burgundy-rose':
      return {
        bg: 'radial-gradient(circle at 50% 25%, #66203E 0%, #48142A 58%, #2E0B1A 100%)',
        titleColor: '#FADAD0',
        accentGold: '#E0A899',
        textColor: '#FDF4F2',
        borderColor: '#E0A899',
        pillBg: 'rgba(255, 240, 238, 0.10)',
        isDark: true,
      };
    case 'ivory-champagne':
      return {
        bg: 'linear-gradient(180deg, #FFFDF8 0%, #FAF0DD 55%, #F2E2C4 100%)',
        titleColor: '#5B3A18',
        accentGold: '#B88934',
        textColor: '#3B2818',
        borderColor: '#C6973F',
        pillBg: 'rgba(184, 137, 52, 0.10)',
        isDark: false,
      };
    case 'custom': {
      const hex = customBgColor?.trim() || '#0A483A';
      const dark = isHexDark(hex);
      return {
        bg: `linear-gradient(160deg, ${hex} 0%, ${hex}E6 100%)`,
        titleColor: dark ? '#F7DD96' : '#581D1B',
        accentGold: dark ? '#DFB459' : '#B3822D',
        textColor: dark ? '#FAF6ED' : '#2C1B18',
        borderColor: dark ? '#DFB459' : '#B3822D',
        pillBg: dark ? 'rgba(255,255,255,0.1)' : 'rgba(179,130,45,0.1)',
        isDark: dark,
      };
    }
    case 'royal-maroon-gold':
    default:
      return {
        bg: 'radial-gradient(circle at 50% 25%, #7E1728 0%, #580F1B 58%, #3A0710 100%)',
        titleColor: '#F7DD96',
        accentGold: '#D8A94E',
        textColor: '#FBF4E9',
        borderColor: '#D8A94E',
        pillBg: 'rgba(255, 248, 232, 0.10)',
        isDark: true,
      };
  }
}

function BloomingWhiteRoseCorner({
  position,
  visible,
}: {
  position: 'top-left' | 'bottom-right';
  visible: boolean;
}) {
  const isTopLeft = position === 'top-left';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 150 150"
      fill="none"
      className={`pointer-events-none absolute z-20 h-28 w-28 transition-all duration-[1400ms] ease-out sm:h-36 sm:w-36 ${
        isTopLeft ? '-top-2 -left-2' : '-right-2 -bottom-2 rotate-180'
      }`}
      style={{
        opacity: visible ? 1 : 0,
        transform: `${isTopLeft ? '' : 'rotate(180deg) '}scale(${visible ? 1 : 0.72})`,
      }}
    >
      {/* Sage botanical leaves */}
      <path d="M10 120C22 86 44 62 84 48C56 76 38 98 18 124Z" fill="#5D7D67" fillOpacity="0.82" />
      <path d="M46 16C74 28 96 42 118 22C98 52 72 56 44 38Z" fill="#73957D" fillOpacity="0.76" />
      <path d="M14 58C44 54 68 62 88 82C58 84 36 78 14 66Z" fill="#4D6C57" fillOpacity="0.72" />

      {/* Main White Garden Rose Bloom */}
      <g>
        <circle cx="44" cy="44" r="24" fill="#F6F2EA" />
        <path
          d="M28 42C28 30 40 24 50 28C59 32 62 44 56 54C49 62 34 61 29 50"
          fill="#FFFDF9"
          stroke="#E5DEC9"
          strokeWidth="1.2"
        />
        <path
          d="M35 44C35 36 44 33 50 37C55 41 53 49 47 52C41 54 36 49 35 44Z"
          fill="#FAF4E6"
          stroke="#DDD0B4"
          strokeWidth="1.1"
        />
        <circle cx="44" cy="43" r="4.5" fill="#EFE0BF" />
      </g>

      {/* Secondary White Rose Bud Top */}
      <g>
        <circle cx="80" cy="28" r="14" fill="#FAF7F0" />
        <path
          d="M70 28C70 21 78 17 85 20C90 23 91 31 86 35C81 39 73 37 70 28Z"
          fill="#FFFFFF"
          stroke="#E4DBC5"
          strokeWidth="1"
        />
        <circle cx="80" cy="27" r="3" fill="#EAE0C8" />
      </g>

      {/* Jasmine accent blossoms */}
      <circle cx="24" cy="84" r="7.5" fill="#FFFDF8" stroke="#E5DEC9" strokeWidth="1" />
      <circle cx="24" cy="84" r="2.2" fill="#D8AF56" />
      <circle cx="62" cy="64" r="6" fill="#FFFDF8" stroke="#E5DEC9" strokeWidth="1" />
      <circle cx="62" cy="64" r="1.8" fill="#D8AF56" />
    </svg>
  );
}

const SPARKLES = [
  { left: '16%', top: '24%', delay: '0s', size: 6 },
  { left: '82%', top: '22%', delay: '1.2s', size: 5 },
  { left: '24%', top: '76%', delay: '2.1s', size: 5 },
  { left: '78%', top: '72%', delay: '0.7s', size: 7 },
  { left: '52%', top: '16%', delay: '1.7s', size: 4 },
  { left: '46%', top: '86%', delay: '2.6s', size: 5 },
];

export function GrandReceptionCard({
  reception,
  receptionFunction,
  fallbackDate,
  fallbackVenueName,
  fallbackAddress,
  fallbackCity,
  timezone = 'Asia/Kolkata',
  palette,
}: {
  reception?: ReceptionSectionConfig;
  receptionFunction?: InvitationFunctionView | null;
  fallbackDate?: string | null;
  fallbackVenueName?: string | null;
  fallbackAddress?: string | null;
  fallbackCity?: string | null;
  timezone?: string;
  palette: HinduPalettePreset;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (reception && !reception.enabled) return null;

  const theme = resolveReceptionPalette(
    reception?.theme || 'royal-maroon-gold',
    reception?.customBgColor,
  );

  const heading = reception?.heading?.trim() || receptionFunction?.title || 'Grand Reception';
  const subheading =
    reception?.subheading?.trim() || 'An Evening of Dinner, Music & Celebration';

  const rawDate = reception?.dateOverride?.trim() || receptionFunction?.functionDate || fallbackDate;
  const formattedDate = (() => {
    if (!rawDate) return '';
    if (reception?.dateOverride?.trim()) return reception.dateOverride.trim();
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: timezone || 'Asia/Kolkata',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(rawDate));
    } catch {
      return rawDate;
    }
  })();

  const timeText =
    reception?.timeOverride?.trim() ||
    (receptionFunction
      ? `${receptionFunction.startTime}${receptionFunction.endTime ? ` – ${receptionFunction.endTime}` : ''}`
      : '7:30 PM Onwards');

  const venueName =
    reception?.venueOverride?.trim() || receptionFunction?.venueName || fallbackVenueName || '';
  const address =
    reception?.addressOverride?.trim() ||
    [receptionFunction?.address || fallbackAddress, fallbackCity].filter(Boolean).join(', ');
  const message =
    reception?.message?.trim() ||
    receptionFunction?.description ||
    'Join us for a joyful evening reception to bless the newlyweds and dine together.';

  const showRoses = reception?.showCornerRoses ?? true;
  const showSparkles = reception?.showGoldSparkles ?? true;
  const borderStyle = reception?.borderStyle || 'double-gold';

  return (
    <section
      id="grand-reception-section"
      ref={cardRef}
      data-testid="grand-reception-card"
      data-reception-theme={reception?.theme || 'royal-maroon-gold'}
      className="mx-auto w-full max-w-3xl px-3 py-2 sm:px-6"
    >
      <div
        className="relative overflow-hidden rounded-3xl border-2 px-6 py-10 text-center shadow-2xl sm:px-12 sm:py-14"
        style={{
          background: theme.bg,
          borderColor: theme.borderColor,
          color: theme.textColor,
          boxShadow: '0 26px 64px rgba(15, 23, 18, 0.34)',
        }}
      >
        {/* Subtle fine silk grain sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 6px)',
          }}
        />

        {/* Ornamental Border */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 rounded-2xl border sm:inset-4 ${
            borderStyle === 'mughal-filigree'
              ? 'border-dashed'
              : borderStyle === 'floral-crest'
                ? 'border-dotted'
                : 'border'
          }`}
          style={{ borderColor: `${theme.borderColor}aa` }}
        />

        {/* Two Opposite Corner Blooming White Roses */}
        {showRoses && (
          <>
            <BloomingWhiteRoseCorner position="top-left" visible={inView} />
            <BloomingWhiteRoseCorner position="bottom-right" visible={inView} />
          </>
        )}

        {/* Golden Sparkles */}
        {showSparkles && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {SPARKLES.map((sp, i) => (
              <span
                key={i}
                className="utsavly-mote absolute rounded-full"
                style={{
                  left: sp.left,
                  top: sp.top,
                  width: sp.size,
                  height: sp.size,
                  animationDelay: sp.delay,
                  background: `radial-gradient(circle, #FFF8D6 0%, ${theme.accentGold} 70%, transparent 100%)`,
                  boxShadow: `0 0 10px ${theme.accentGold}`,
                }}
              />
            ))}
          </div>
        )}

        {/* Reception Invitation Typography */}
        <div className="relative z-10 mx-auto max-w-xl">
          <div
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em]"
            style={{
              borderColor: `${theme.accentGold}77`,
              backgroundColor: theme.pillBg,
              color: theme.titleColor,
            }}
          >
            <Sparkles className="h-3 w-3" style={{ color: theme.accentGold }} />
            <span>Reception Celebration</span>
          </div>

          <h2
            className="mt-4 font-serif text-3xl font-bold tracking-wide sm:text-5xl"
            style={{ color: theme.titleColor }}
          >
            {heading}
          </h2>

          <p className="mt-1.5 font-serif text-sm italic opacity-90 sm:text-base">{subheading}</p>

          {/* Gold Divider */}
          <div aria-hidden="true" className="mx-auto my-5 flex w-40 items-center gap-2">
            <span className="h-px flex-1" style={{ backgroundColor: `${theme.accentGold}88` }} />
            <span className="h-2 w-2 rotate-45" style={{ backgroundColor: theme.accentGold }} />
            <span className="h-px flex-1" style={{ backgroundColor: `${theme.accentGold}88` }} />
          </div>

          {/* Date, Time, Venue Grid */}
          <div
            className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 sm:p-5"
            style={{
              borderColor: `${theme.accentGold}55`,
              backgroundColor: theme.pillBg,
            }}
          >
            <div className="flex flex-col items-center justify-center gap-1">
              <Calendar className="h-4 w-4" style={{ color: theme.accentGold }} />
              <p className="text-[10px] font-semibold uppercase tracking-widest opacity-75">
                Date &amp; Time
              </p>
              {formattedDate && (
                <p className="font-serif text-base font-semibold" style={{ color: theme.titleColor }}>
                  {formattedDate}
                </p>
              )}
              {timeText && (
                <p className="inline-flex items-center gap-1 text-xs opacity-90">
                  <Clock className="h-3.5 w-3.5" style={{ color: theme.accentGold }} />
                  <span>{timeText}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col items-center justify-center gap-1">
              <MapPin className="h-4 w-4" style={{ color: theme.accentGold }} />
              <p className="text-[10px] font-semibold uppercase tracking-widest opacity-75">
                Venue
              </p>
              {venueName ? (
                <p className="font-serif text-base font-semibold" style={{ color: theme.titleColor }}>
                  {venueName}
                </p>
              ) : (
                <p className="text-xs opacity-80">Celebration Venue</p>
              )}
              {address && <p className="text-xs leading-snug opacity-85">{address}</p>}
            </div>
          </div>

          {message && (
            <p className="mx-auto mt-5 max-w-md text-xs leading-relaxed opacity-90 sm:text-sm">
              {message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
