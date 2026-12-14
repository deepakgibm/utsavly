'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  HinduPalettePreset,
  isValidHttpUrl,
  LocationMapThemeId,
  LocationSectionConfig,
} from '@utsavly/shared';
import { Check, Copy, ExternalLink, MapPin } from 'lucide-react';

export const MAP_THEME_OPTIONS: Array<{ id: LocationMapThemeId; label: string }> = [
  { id: 'match-invitation', label: 'Match Invitation Palette' },
  { id: 'parchment-gold', label: 'Antique Parchment & Gold' },
  { id: 'marble-rose', label: 'Ivory Marble & Blush Rose' },
  { id: 'royal-sandstone', label: 'Royal Haveli Sandstone' },
  { id: 'emerald-brass', label: 'Heritage Emerald & Brass' },
];

function resolveMapColors(
  mapTheme: LocationMapThemeId,
  palette: HinduPalettePreset,
): { bg: string; mapInk: string; gold: string; pinGlow: string; cardBg: string } {
  switch (mapTheme) {
    case 'parchment-gold':
      return {
        bg: 'linear-gradient(180deg, #FFFDF6 0%, #F7EAD0 100%)',
        mapInk: '#6E4726',
        gold: '#B8842B',
        pinGlow: '#F59E0B',
        cardBg: 'rgba(255, 253, 248, 0.94)',
      };
    case 'marble-rose':
      return {
        bg: 'linear-gradient(180deg, #FFFDFC 0%, #FBEAE8 100%)',
        mapInk: '#78283B',
        gold: '#C48F73',
        pinGlow: '#F43F5E',
        cardBg: 'rgba(255, 252, 251, 0.94)',
      };
    case 'royal-sandstone':
      return {
        bg: 'linear-gradient(180deg, #FFF8EE 0%, #EFE0C6 100%)',
        mapInk: '#5C2217',
        gold: '#C98A32',
        pinGlow: '#EA580C',
        cardBg: 'rgba(255, 250, 242, 0.94)',
      };
    case 'emerald-brass':
      return {
        bg: 'linear-gradient(180deg, #F6FCF9 0%, #E2F2EA 100%)',
        mapInk: '#0A4B3D',
        gold: '#B88B31',
        pinGlow: '#D97706',
        cardBg: 'rgba(250, 255, 252, 0.95)',
      };
    case 'match-invitation':
    default:
      return {
        bg: `linear-gradient(180deg, ${palette.surface} 0%, ${palette.background} 100%)`,
        mapInk: palette.primary,
        gold: palette.accent,
        pinGlow: '#F59E0B',
        cardBg: palette.surface,
      };
  }
}

export function LocationMapCard({
  location,
  venueName,
  address,
  city,
  directionsUrl,
  directionsLabel = 'Get Directions',
  palette,
}: {
  location?: LocationSectionConfig;
  venueName?: string | null;
  address?: string | null;
  city?: string | null;
  directionsUrl?: string | null;
  directionsLabel?: string | null;
  palette: HinduPalettePreset;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [routeRevealed, setRouteRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRouteRevealed(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setRouteRevealed(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (location && !location.enabled) return null;

  const finalVenue = location?.venueNameOverride?.trim() || venueName?.trim() || '';
  const finalAddress = location?.addressOverride?.trim() || address?.trim() || '';
  const finalCity = location?.cityOverride?.trim() || city?.trim() || '';
  const finalUrl = location?.directionsUrlOverride?.trim() || directionsUrl?.trim() || '';

  if (!finalVenue && !finalAddress && !finalCity) return null;

  const fullAddress = [finalVenue, finalAddress, finalCity].filter(Boolean).join(', ');
  const mapsOk = isValidHttpUrl(finalUrl);
  const colors = resolveMapColors(location?.mapTheme || 'match-invitation', palette);
  const showLanternPin = location?.showLanternPin ?? true;
  const showCopy = location?.showCopyButton ?? true;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(fullAddress);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullAddress;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  return (
    <section
      id="location-section"
      ref={cardRef}
      data-testid="illustrated-location-map-card"
      className="mx-auto w-full max-w-3xl px-3 py-2 sm:px-6"
    >
      <div
        className="relative overflow-hidden rounded-3xl border-2 p-5 shadow-xl sm:p-8"
        style={{
          background: colors.bg,
          borderColor: `${colors.gold}cc`,
          color: palette.text,
        }}
      >
        {/* Header */}
        <div className="mb-4 text-center">
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: colors.mapInk }}
          >
            ॥ विवाह स्थल ॥
          </p>
          <h2
            className="mt-1 font-serif text-2xl font-bold sm:text-3xl"
            style={{ color: colors.mapInk }}
          >
            {location?.heading?.trim() || 'Venue & Directions'}
          </h2>
        </div>

        {/* Illustrated Arabesque Map Artwork Canvas */}
        <div
          className="relative mx-auto mb-5 overflow-hidden rounded-2xl border p-2 shadow-inner sm:p-4"
          style={{
            borderColor: `${colors.gold}88`,
            backgroundColor: colors.cardBg,
          }}
        >
          <svg
            viewBox="0 0 560 220"
            className="h-44 w-full sm:h-56"
            fill="none"
            aria-hidden="true"
          >
            {/* Fine Arabesque Coordinate Lattice */}
            <defs>
              <pattern
                id="arabesque-map-grid"
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M24 0V48M0 24H48"
                  stroke={colors.gold}
                  strokeWidth="0.45"
                  strokeOpacity="0.28"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="6"
                  stroke={colors.gold}
                  strokeWidth="0.4"
                  strokeOpacity="0.22"
                />
              </pattern>
            </defs>
            <rect width="560" height="220" rx="14" fill="url(#arabesque-map-grid)" />

            {/* Subtle Mughal Architectural Courtyard Plan */}
            <path
              d="M36 184C68 148 92 152 126 122M190 36C222 52 246 86 270 110M350 186C378 158 416 144 452 168"
              stroke={colors.gold}
              strokeWidth="1"
              strokeDasharray="3 5"
              strokeOpacity="0.45"
            />

            {/* Decorative Compass Rose (Top-Left) */}
            <g transform="translate(56, 48)" opacity="0.72">
              <circle cx="0" cy="0" r="18" stroke={colors.gold} strokeWidth="1" />
              <path d="M0 -22L3.5 -3.5L22 0L3.5 3.5L0 22L-3.5 3.5L-22 0L-3.5 -3.5Z" fill={colors.gold} fillOpacity="0.35" stroke={colors.mapInk} strokeWidth="0.8" />
              <text x="-3" y="-25" fontSize="8" fill={colors.mapInk} fontWeight="bold">N</text>
            </g>

            {/* Stylized Palace Silhouettes Along Route */}
            <g opacity="0.52" stroke={colors.mapInk} strokeWidth="1">
              <path d="M135 162V144Q150 132 165 144V162Z" fill={colors.gold} fillOpacity="0.12" />
              <path d="M276 58V40Q292 26 308 40V58Z" fill={colors.gold} fillOpacity="0.12" />
            </g>

            {/* Animated Tracing Route Path */}
            <path
              d="M84 168C144 176 186 116 250 112C312 108 352 146 428 96"
              stroke={colors.gold}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeOpacity="0.22"
            />
            <path
              d="M84 168C144 176 186 116 250 112C312 108 352 146 428 96"
              stroke={colors.mapInk}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="480"
              strokeDashoffset={routeRevealed ? 0 : 480}
              style={{
                transition: 'stroke-dashoffset 1600ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {/* Route Origin Dot */}
            <circle cx="84" cy="168" r="6" fill={colors.gold} />
            <circle cx="84" cy="168" r="11" stroke={colors.gold} strokeWidth="1.2" strokeOpacity="0.5" />
            <text x="58" y="192" fontSize="11" fill={colors.mapInk} fontWeight="600">
              {location?.routeOriginLabel?.trim() || 'Your Journey'}
            </text>

            {/* Destination Lantern-Shaped Pin with Warm Glow */}
            <g
              transform="translate(428, 92)"
              style={{
                opacity: routeRevealed ? 1 : 0,
                transform: routeRevealed
                  ? 'translate(428px, 92px) scale(1)'
                  : 'translate(428px, 104px) scale(0.75)',
                transition: 'all 700ms ease-out 500ms',
              }}
            >
              {/* Soft Amber Radiant Glow */}
              <circle cx="0" cy="-16" r="28" fill={colors.pinGlow} fillOpacity="0.2" />
              <circle cx="0" cy="-16" r="18" fill={colors.pinGlow} fillOpacity="0.26" />

              {showLanternPin ? (
                <g>
                  {/* Brass Lantern Dome & Flame Core */}
                  <line x1="0" y1="-44" x2="0" y2="-36" stroke={colors.mapInk} strokeWidth="2" />
                  <path d="M-11 -26Q0 -40 11 -26Z" fill={colors.mapInk} />
                  <rect
                    x="-10"
                    y="-26"
                    width="20"
                    height="22"
                    rx="4"
                    fill="#FEF3C7"
                    stroke={colors.mapInk}
                    strokeWidth="2"
                  />
                  <path d="M0 -21C4 -15 5 -10 0 -8C-5 -10 -4 -15 0 -21Z" fill="#F59E0B" />
                  <path d="M-13 -4H13L0 8Z" fill={colors.mapInk} />
                </g>
              ) : (
                <g>
                  <circle cx="0" cy="-18" r="11" fill={colors.mapInk} />
                  <circle cx="0" cy="-18" r="4.5" fill="#FFFDF7" />
                  <path d="M-8 -10L0 6L8 -10Z" fill={colors.mapInk} />
                </g>
              )}
            </g>
          </svg>

          {/* Floating Venue Callout Badge */}
          <div
            className="mx-auto -mt-3 flex w-fit max-w-full items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm transition-all duration-700"
            style={{
              backgroundColor: colors.cardBg,
              borderColor: colors.gold,
              color: colors.mapInk,
              opacity: routeRevealed ? 1 : 0,
            }}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: colors.gold }} />
            <span className="truncate">{finalVenue || finalCity || 'Wedding Venue'}</span>
          </div>
        </div>

        {/* Venue Details + Action Buttons */}
        <div className="space-y-2 text-center">
          {finalVenue && (
            <p className="font-serif text-xl font-bold" style={{ color: colors.mapInk }}>
              {finalVenue}
            </p>
          )}
          {(finalAddress || finalCity) && (
            <p className="mx-auto max-w-lg text-sm opacity-85">
              {[finalAddress, finalCity].filter(Boolean).join(', ')}
            </p>
          )}
          {location?.landmarkNote?.trim() && (
            <p className="text-xs italic opacity-75">{location.landmarkNote}</p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {mapsOk && (
              <a
                href={finalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-md transition hover:opacity-90"
                style={{ backgroundColor: colors.mapInk }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {directionsLabel || 'Get Directions'}
              </a>
            )}

            {showCopy && fullAddress && (
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold tracking-wider uppercase shadow-xs transition hover:bg-black/5"
                style={{
                  borderColor: colors.gold,
                  color: colors.mapInk,
                  backgroundColor: 'rgba(255,255,255,0.85)',
                }}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Address Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Address
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
