'use client';

import React, { useMemo, useRef, useState } from 'react';
import type { CardFunctionMeta, HinduPalettePreset } from '@utsavly/shared';
import { Calendar, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';

export type FunctionIllustrationKind =
  | 'haldi'
  | 'mehendi'
  | 'sangeet'
  | 'wedding'
  | 'reception'
  | 'engagement'
  | 'kalash'
  | 'diya';

interface FunctionVisualTheme {
  kind: FunctionIllustrationKind;
  primary: string;
  accent: string;
  bgGradient: string;
  archFill: string;
  border: string;
  badgeBg: string;
  swatchFallback: string;
}

export function inferFunctionKind(
  title: string,
  overrideKey?: CardFunctionMeta['illustrationKey'],
): FunctionIllustrationKind {
  if (overrideKey) return overrideKey;
  const t = title.toLowerCase();
  if (t.includes('haldi') || t.includes('pithi') || t.includes('tel')) return 'haldi';
  if (t.includes('mehendi') || t.includes('mehndi') || t.includes('henna')) return 'mehendi';
  if (t.includes('sangeet') || t.includes('dance') || t.includes('cocktail') || t.includes('dj')) {
    return 'sangeet';
  }
  if (
    t.includes('engagement') ||
    t.includes('enagement') ||
    t.includes('sagai') ||
    t.includes('roka') ||
    t.includes('ring')
  ) {
    return 'engagement';
  }
  if (
    t.includes('reception') ||
    t.includes('gala') ||
    t.includes('dinner') ||
    t.includes('walima')
  ) {
    return 'reception';
  }
  if (t.includes('phera') || t.includes('vivah') || t.includes('wedding') || t.includes('baraat') || t.includes('ceremony')) {
    return 'wedding';
  }
  if (t.includes('kalash') || t.includes('pooja') || t.includes('puja')) return 'kalash';
  return 'diya';
}

export function resolveFunctionVisualTheme(
  fn: InvitationFunctionView,
  meta?: CardFunctionMeta,
  fallbackPalette?: HinduPalettePreset,
): FunctionVisualTheme {
  const kind = inferFunctionKind(fn.title, meta?.illustrationKey);
  const custom = meta?.colorTheme?.trim();

  switch (kind) {
    case 'haldi':
      return {
        kind,
        primary: custom || '#B45309',
        accent: '#F59E0B',
        bgGradient: 'linear-gradient(180deg, #FFFDF5 0%, #FEF6D8 58%, #FDECA8 100%)',
        archFill: '#FEF0B8',
        border: '#E5A93C',
        badgeBg: '#FEF3C7',
        swatchFallback: '#F59E0B',
      };
    case 'mehendi':
      return {
        kind,
        primary: custom || '#166534',
        accent: '#65A30D',
        bgGradient: 'linear-gradient(180deg, #F7FDF7 0%, #E7F8EC 58%, #D2F1DC 100%)',
        archFill: '#DCFCE7',
        border: '#4D9A6A',
        badgeBg: '#DCFCE7',
        swatchFallback: '#16A34A',
      };
    case 'sangeet':
      return {
        kind,
        primary: custom || '#86198F',
        accent: '#DB2777',
        bgGradient: 'linear-gradient(180deg, #FDF7FD 0%, #F8E8FA 58%, #F2D7F6 100%)',
        archFill: '#FAE8FF',
        border: '#C062B5',
        badgeBg: '#FCE7F3',
        swatchFallback: '#C026D3',
      };
    case 'engagement':
      return {
        kind,
        primary: custom || '#9D174D',
        accent: '#E11D48',
        bgGradient: 'linear-gradient(180deg, #FFF9FA 0%, #FFEBEF 58%, #FAD7DF 100%)',
        archFill: '#FFE4E6',
        border: '#D48A97',
        badgeBg: '#FFE4E6',
        swatchFallback: '#F43F5E',
      };
    case 'reception':
      return {
        kind,
        primary: custom || '#1E3A8A',
        accent: '#C6973F',
        bgGradient: 'linear-gradient(180deg, #FAFBFD 0%, #EDF1FA 58%, #DFE6F6 100%)',
        archFill: '#E0E7FF',
        border: '#B88D44',
        badgeBg: '#E0E7FF',
        swatchFallback: '#1E3A8A',
      };
    case 'wedding':
      return {
        kind,
        primary: custom || '#8B1A24',
        accent: '#C6973F',
        bgGradient: 'linear-gradient(180deg, #FFFDF8 0%, #FBF0DF 58%, #F5E0C3 100%)',
        archFill: '#FEECE8',
        border: '#C6973F',
        badgeBg: '#FEE2E2',
        swatchFallback: '#B91C1C',
      };
    default:
      return {
        kind,
        primary: custom || fallbackPalette?.primary || '#7D1420',
        accent: fallbackPalette?.accent || '#C6973F',
        bgGradient: `linear-gradient(180deg, ${fallbackPalette?.surface || '#FFFDF8'} 0%, #FAF0DF 100%)`,
        archFill: '#FDF2DC',
        border: fallbackPalette?.border || '#C6973F',
        badgeBg: '#FEF3C7',
        swatchFallback: custom || fallbackPalette?.primary || '#C6973F',
      };
  }
}

export function inferSwatchColor(
  meta?: CardFunctionMeta,
  dressCodeText?: string | null,
  dressColorsText?: string | null,
  fallback = '#C6973F',
): string {
  if (meta?.dressCodeColorHex?.trim()) return meta.dressCodeColorHex.trim();
  const text = `${dressColorsText || ''} ${dressCodeText || ''}`.toLowerCase();
  if (text.includes('yellow') || text.includes('marigold') || text.includes('haldi')) return '#EAB308';
  if (text.includes('saffron') || text.includes('orange')) return '#EA580C';
  if (text.includes('lime') || text.includes('parrot')) return '#65A30D';
  if (text.includes('emerald')) return '#059669';
  if (text.includes('green') || text.includes('sage')) return '#16A34A';
  if (text.includes('magenta') || text.includes('fuchsia')) return '#C026D3';
  if (text.includes('purple') || text.includes('lavender') || text.includes('violet')) return '#7E22CE';
  if (text.includes('pink') || text.includes('blush') || text.includes('coral') || text.includes('rose')) {
    return '#EC4899';
  }
  if (text.includes('red') || text.includes('crimson') || text.includes('vermilion') || text.includes('maroon')) {
    return '#991B1B';
  }
  if (text.includes('navy') || text.includes('royal blue') || text.includes('blue')) return '#1E3A8A';
  if (text.includes('ivory') || text.includes('cream') || text.includes('champagne') || text.includes('white')) {
    return '#EFE4C8';
  }
  if (text.includes('gold')) return '#C6973F';
  if (text.includes('black')) return '#1F2937';
  return fallback;
}

function FunctionIllustrationArtwork({
  kind,
  primary,
  accent,
}: {
  kind: FunctionIllustrationKind;
  primary: string;
  accent: string;
}) {
  return (
    <svg
      viewBox="0 0 220 112"
      data-illustration={kind}
      className="h-24 w-full max-w-[205px] drop-shadow-2xs sm:h-28"
      fill="none"
      aria-hidden="true"
    >
      {/* Soft Mughal garden pavilion frame inside illustration */}
      <path
        d="M24 108V52C24 28 64 12 110 8C156 12 196 28 196 52V108"
        stroke={accent}
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />
      <ellipse cx="110" cy="98" rx="76" ry="8" fill={accent} fillOpacity="0.16" />

      {kind === 'haldi' && (
        <g>
          {/* Marigold hanging strings */}
          {[42, 64, 156, 178].map((x, i) => (
            <g key={x}>
              <line x1={x} y1="16" x2={x} y2={48 + (i % 2) * 10} stroke="#D97706" strokeWidth="1.2" />
              <circle cx={x} cy="28" r="5" fill="#F59E0B" />
              <circle cx={x} cy="40" r="5.5" fill="#FBBF24" />
              <circle cx={x} cy={52 + (i % 2) * 6} r="4.5" fill="#EA580C" />
            </g>
          ))}
          {/* Brass Urli / Haldi Bowl */}
          <path d="M72 72C74 92 146 92 148 72Z" fill="#B45309" />
          <ellipse cx="110" cy="72" rx="38" ry="8" fill="#F59E0B" />
          <ellipse cx="110" cy="71" rx="31" ry="5.5" fill="#FACC15" />
          {/* Floating flower petals & bowl */}
          <circle cx="96" cy="70" r="3.5" fill="#EA580C" />
          <circle cx="114" cy="72" r="3" fill="#FFFBEB" />
          <circle cx="126" cy="69" r="3.5" fill="#D97706" />
          <circle cx="62" cy="88" r="6" fill="#FBBF24" />
          <circle cx="158" cy="88" r="6" fill="#F59E0B" />
        </g>
      )}

      {kind === 'mehendi' && (
        <g>
          {/* Leafy green Mughal foliage */}
          <path d="M40 94C44 64 62 46 84 40" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M180 94C176 64 158 46 136 40" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
          {[56, 68, 152, 164].map((x, idx) => (
            <ellipse
              key={x}
              cx={x}
              cy={58 + (idx % 2) * 14}
              rx="8"
              ry="4"
              transform={`rotate(${idx < 2 ? -35 : 35} ${x} ${58 + (idx % 2) * 14})`}
              fill="#4ADE80"
              fillOpacity="0.7"
            />
          ))}
          {/* Two graceful palms with henna mandala & bangles */}
          <path
            d="M84 96C80 76 80 56 88 46C92 42 96 46 96 54V72C100 66 105 68 104 78L98 96Z"
            fill="#E7C2A4"
            stroke="#8B4513"
            strokeWidth="1.2"
          />
          <path
            d="M136 96C140 76 140 56 132 46C128 42 124 46 124 54V72C120 66 115 68 116 78L122 96Z"
            fill="#E7C2A4"
            stroke="#8B4513"
            strokeWidth="1.2"
          />
          {/* Henna lotus mandala on palms */}
          <circle cx="91" cy="76" r="4.5" stroke="#7C2D12" strokeWidth="1.2" />
          <circle cx="129" cy="76" r="4.5" stroke="#7C2D12" strokeWidth="1.2" />
          {/* Green & Gold Choodiyan / Bangles */}
          <line x1="83" y1="90" x2="99" y2="90" stroke="#16A34A" strokeWidth="3" />
          <line x1="84" y1="94" x2="98" y2="94" stroke="#EAB308" strokeWidth="2" />
          <line x1="121" y1="90" x2="137" y2="90" stroke="#16A34A" strokeWidth="3" />
          <line x1="122" y1="94" x2="136" y2="94" stroke="#EAB308" strokeWidth="2" />
        </g>
      )}

      {kind === 'sangeet' && (
        <g>
          {/* Festive Fairy Light Garland */}
          <path d="M36 28Q110 52 184 28" stroke="#9333EA" strokeWidth="1.4" />
          {[56, 82, 110, 138, 164].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={idx === 2 ? 40 : idx === 1 || idx === 3 ? 37 : 32}
              r="4.2"
              fill={idx % 2 === 0 ? '#F472B6' : '#FACC15'}
            />
          ))}
          {/* Celebratory Dholak & Musical Notes */}
          <ellipse cx="110" cy="76" rx="28" ry="15" fill={primary} />
          <ellipse cx="86" cy="76" rx="6" ry="14" fill="#FDE68A" stroke={accent} strokeWidth="2" />
          <ellipse cx="134" cy="76" rx="6" ry="14" fill="#FDE68A" stroke={accent} strokeWidth="2" />
          <path d="M92 64L104 88L116 64L128 88" stroke="#FBBF24" strokeWidth="1.8" />
          {/* Music notes */}
          <path d="M62 66V50L72 47V63" stroke="#DB2777" strokeWidth="2" strokeLinecap="round" />
          <circle cx="59" cy="66" r="3.5" fill="#DB2777" />
          <circle cx="69" cy="63" r="3.5" fill="#9333EA" />
          <path d="M156 64V48L166 51V67" stroke="#9333EA" strokeWidth="2" strokeLinecap="round" />
          <circle cx="153" cy="64" r="3.5" fill="#9333EA" />
        </g>
      )}

      {(kind === 'wedding' || kind === 'kalash' || kind === 'diya') && (
        <g>
          {/* Floral Mandap Pillars & Toran */}
          <rect x="48" y="34" width="8" height="62" rx="2" fill={accent} fillOpacity="0.85" />
          <rect x="164" y="34" width="8" height="62" rx="2" fill={accent} fillOpacity="0.85" />
          <path d="M44 34Q110 14 176 34" stroke={primary} strokeWidth="3.5" />
          <path d="M52 36Q110 54 168 36" stroke="#F59E0B" strokeWidth="2" strokeDasharray="3 3" />
          {/* Sacred Havan Kund & Glowing Fire */}
          <polygon points="88,92 132,92 126,80 94,80" fill="#9A3412" />
          <polygon points="92,80 128,80 122,74 98,74" fill="#B45309" />
          <path
            d="M110 48C118 58 122 68 110 74C98 68 102 58 110 48Z"
            fill="#F97316"
          />
          <path
            d="M110 55C114 61 116 67 110 72C104 67 106 61 110 55Z"
            fill="#FDE047"
          />
          {/* Corner Lotus blooms */}
          <circle cx="52" cy="34" r="5" fill="#F43F5E" />
          <circle cx="168" cy="34" r="5" fill="#F43F5E" />
        </g>
      )}

      {kind === 'engagement' && (
        <g>
          {/* Royal Chandelier & Floral Rose Arch */}
          <line x1="110" y1="8" x2="110" y2="26" stroke={accent} strokeWidth="1.6" />
          <path d="M84 36Q110 22 136 36" stroke={accent} strokeWidth="2" />
          {[88, 99, 110, 121, 132].map((x) => (
            <line key={x} x1={x} y1="34" x2={x} y2="48" stroke="#FDE68A" strokeWidth="1.5" />
          ))}
          {[88, 110, 132].map((x) => (
            <circle key={x} cx={x} cy="50" r="2.6" fill="#FACC15" />
          ))}
          {/* Twin Interlocking Floral Rings */}
          <circle cx="99" cy="78" r="14" stroke={accent} strokeWidth="2.6" />
          <circle cx="121" cy="78" r="14" stroke={primary} strokeWidth="2.6" />
          <circle cx="110" cy="62" r="4" fill="#FFFDF7" stroke={accent} strokeWidth="1.4" />
        </g>
      )}

      {kind === 'reception' && (
        <g>
          {/* Draped Gala Stage Curtains & Evening Fairy Lights */}
          <path
            d="M32 30Q54 50 42 94H32Z"
            fill={primary}
            fillOpacity="0.14"
            stroke={primary}
            strokeWidth="1.6"
            strokeOpacity="0.55"
            strokeLinejoin="round"
          />
          <path
            d="M188 30Q166 50 178 94H188Z"
            fill={primary}
            fillOpacity="0.14"
            stroke={primary}
            strokeWidth="1.6"
            strokeOpacity="0.55"
            strokeLinejoin="round"
          />
          <path d="M36 28Q110 44 184 28" stroke={accent} strokeWidth="1.6" />
          {[56, 82, 110, 138, 164].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={idx === 2 ? 36 : idx === 1 || idx === 3 ? 34 : 31}
              r="2.6"
              fill={idx % 2 === 0 ? '#FACC15' : '#FDE68A'}
            />
          ))}

          {/* Celebratory Toast Goblets (Reception Gala) */}
          <g transform="rotate(11 100 66)">
            <path
              d="M89 52H107L104 68C103 73 99 75 98 75C97 75 93 73 92 68Z"
              fill="#FEF3C7"
              stroke={primary}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M91 61H105L104 67C103 71 99 73 98 73C97 73 93 71 92 67Z" fill={accent} fillOpacity="0.48" />
            <line x1="98" y1="75" x2="98" y2="91" stroke={primary} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="91" y1="91" x2="105" y2="91" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <g transform="rotate(-11 120 66)">
            <path
              d="M113 52H131L128 68C127 73 123 75 122 75C121 75 117 73 116 68Z"
              fill="#FEF3C7"
              stroke={primary}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M115 61H129L128 67C127 71 123 73 122 73C121 73 117 71 116 67Z" fill={accent} fillOpacity="0.48" />
            <line x1="122" y1="75" x2="122" y2="91" stroke={primary} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="115" y1="91" x2="129" y2="91" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          </g>

          {/* Rising Golden Sparkles & Bubbles */}
          <circle cx="110" cy="48" r="2" fill="#FACC15" />
          <circle cx="105" cy="42" r="1.6" fill={accent} />
          <circle cx="115" cy="41" r="1.6" fill={accent} />
          <path d="M110 21L111.8 25.2L116 27L111.8 28.8L110 33L108.2 28.8L104 27L108.2 25.2Z" fill="#FACC15" />
          <path d="M74 44L75.2 46.8L78 48L75.2 49.2L74 52L72.8 49.2L70 48L72.8 46.8Z" fill={accent} />
          <path d="M146 44L147.2 46.8L150 48L147.2 49.2L146 52L144.8 49.2L142 48L144.8 46.8Z" fill={accent} />

          {/* Corner Floral Banquet Accents */}
          <circle cx="68" cy="89" r="4.5" fill="#F43F5E" fillOpacity="0.82" />
          <circle cx="68" cy="89" r="1.8" fill="#FEF08A" />
          <circle cx="152" cy="89" r="4.5" fill="#F43F5E" fillOpacity="0.82" />
          <circle cx="152" cy="89" r="1.8" fill="#FEF08A" />
        </g>
      )}
    </svg>
  );
}

function getCircularOffset(idx: number, activeIdx: number, total: number): number {
  if (total <= 1) return 0;
  let diff = idx - activeIdx;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export function FestivitiesCarousel3D({
  functions,
  functionMeta = {},
  palette,
  showDressCode = true,
  heading = 'Wedding Festivities',
  subheading = 'Swipe or tap to explore each celebration',
  timezone = 'Asia/Kolkata',
}: {
  functions: InvitationFunctionView[];
  functionMeta?: Record<string, CardFunctionMeta>;
  palette: HinduPalettePreset;
  showDressCode?: boolean;
  heading?: string;
  subheading?: string;
  timezone?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const total = functions.length;
  const safeActive = total > 0 ? ((activeIndex % total) + total) % total : 0;

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: timezone || 'Asia/Kolkata',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const stepBy = (delta: number) => {
    if (total <= 1) return;
    // Strictly move 1 card per swipe/click with infinite modular looping
    const unit = delta > 0 ? 1 : -1;
    setActiveIndex((prev) => (prev + unit + total) % total);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || total <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = null;
    if (Math.abs(dx) >= 34 && Math.abs(dx) > Math.abs(dy)) {
      stepBy(dx < 0 ? 1 : -1);
    }
  };

  const activeFn = useMemo(() => functions[safeActive] || null, [functions, safeActive]);

  if (total === 0) return null;

  return (
    <div
      data-testid="festivities-3d-carousel"
      className="relative mx-auto w-full max-w-4xl select-none"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') stepBy(1);
        if (e.key === 'ArrowLeft') stepBy(-1);
      }}
    >
      {/* Header + Prev/Next Buttons */}
      <div className="mb-5 flex flex-col items-center gap-1 px-4 text-center">
        <p
          className="rounded-full px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.24em]"
          style={{ color: palette.primary, backgroundColor: `${palette.surface}d8` }}
        >
          ॥ मांगलिक कार्यक्रम ॥
        </p>
        <h2
          className="font-serif text-2xl font-bold leading-[1.25] sm:text-3xl"
          style={{ color: palette.primary }}
        >
          {heading}
        </h2>
        <p
          className="rounded-full px-3 py-0.5 text-xs font-medium sm:text-sm"
          style={{ color: palette.text, backgroundColor: `${palette.surface}c8` }}
        >
          {subheading}
        </p>
      </div>

      {/* 3D Perspective Stage */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Wedding Festivities 3D Carousel"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartRef.current = null;
        }}
        className="relative mx-auto flex min-h-[455px] touch-pan-y items-center justify-center overflow-hidden px-2 sm:min-h-[480px]"
        style={{ perspective: '1400px' }}
      >
        {functions.map((fn, idx) => {
          const offset = getCircularOffset(idx, safeActive, total);
          // Handle 2-item symmetry cleanly
          const effectiveOffset = total === 2 && idx !== safeActive ? (idx > safeActive ? 1 : -1) : offset;
          const absOff = Math.abs(effectiveOffset);
          const isCenter = idx === safeActive;
          const visibleInStack = absOff <= 1 || total <= 3;

          const meta = functionMeta[fn.id];
          const theme = resolveFunctionVisualTheme(fn, meta, palette);
          const title = meta?.customTitle?.trim() || fn.title;
          const dateLabel = meta?.customDateLabel?.trim() || formatDate(fn.functionDate);
          const timeLabel =
            meta?.customTimeLabel?.trim() ||
            `${fn.startTime}${fn.endTime ? ` – ${fn.endTime}` : ''}`;
          const venueLabel =
            meta?.customVenue?.trim() || [fn.venueName, fn.address].filter(Boolean).join(', ');
          const dressLabel =
            meta?.customDressCode?.trim() || fn.dressCodeTitle?.trim() || fn.dressCode?.trim() || '';
          const swatchHex = inferSwatchColor(
            meta,
            dressLabel,
            fn.dressCodeColors,
            theme.swatchFallback,
          );

          const translateXPercent = effectiveOffset * 70;
          const scale = isCenter ? 1 : 0.82;
          const rotateY = effectiveOffset * -17;
          const zIndex = isCenter ? 30 : Math.max(10, 20 - Math.round(absOff * 5));

          return (
            <article
              key={fn.id}
              data-carousel-card={idx}
              data-active={isCenter ? 'true' : 'false'}
              aria-hidden={!isCenter}
              onClick={() => {
                if (!isCenter && total > 1) setActiveIndex(idx);
              }}
              className={`absolute w-[256px] max-w-[76vw] cursor-grab transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:cursor-grabbing sm:w-[336px] ${
                isCenter ? '' : 'cursor-pointer'
              }`}
              style={{
                transform: `translate3d(${translateXPercent}%, 0, ${isCenter ? 0 : -90}px) scale(${scale}) rotateY(${rotateY}deg)`,
                zIndex,
                opacity: visibleInStack ? (isCenter ? 1 : 0.72) : 0,
                filter: isCenter ? 'none' : 'blur(0.4px)',
                pointerEvents: visibleInStack ? 'auto' : 'none',
              }}
            >
              {/* Mughal Arch-Topped Marble Invitation Card */}
              <div
                className="relative overflow-hidden rounded-t-[160px] rounded-b-3xl border-2 px-5 pt-7 pb-5 text-center shadow-2xl"
                style={{
                  background: theme.bgGradient,
                  borderColor: theme.border,
                  boxShadow: isCenter
                    ? '0 24px 52px rgba(45, 22, 12, 0.25), inset 0 0 0 4px rgba(255,253,248,0.65)'
                    : '0 12px 26px rgba(45, 22, 12, 0.16)',
                }}
              >
                {/* Inner fine antique gold filigree arch hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-t-[150px] rounded-b-2xl border border-dashed"
                  style={{ borderColor: `${theme.border}aa` }}
                />

                {/* Marble grain specular sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.9), transparent 46%), radial-gradient(circle at 78% 72%, rgba(212,175,55,0.16), transparent 52%)',
                  }}
                />

                <div className="relative z-10 flex flex-col items-center">
                  {/* Soft illustrated Mughal artwork */}
                  <div
                    className="flex items-center justify-center rounded-t-[90px] rounded-b-2xl px-4 pt-2 pb-1"
                    style={{ backgroundColor: `${theme.archFill}bb` }}
                  >
                    {fn.imageUrl ? (
                      <img
                        src={fn.imageUrl}
                        alt={title}
                        className="h-24 w-40 rounded-t-[70px] rounded-b-xl object-cover shadow-xs"
                      />
                    ) : (
                      <FunctionIllustrationArtwork
                        kind={theme.kind}
                        primary={theme.primary}
                        accent={theme.accent}
                      />
                    )}
                  </div>

                  {/* Function Title */}
                  <h3
                    className="mt-3 font-serif text-xl font-bold leading-[1.28] tracking-tight sm:text-2xl"
                    style={{ color: theme.primary }}
                  >
                    {title}
                  </h3>

                  {/* Divider */}
                  <div aria-hidden="true" className="my-2.5 flex w-28 items-center gap-1.5">
                    <span className="h-px flex-1" style={{ backgroundColor: theme.border }} />
                    <span className="h-1.5 w-1.5 rotate-45" style={{ backgroundColor: theme.primary }} />
                    <span className="h-px flex-1" style={{ backgroundColor: theme.border }} />
                  </div>

                  {/* Date & Time */}
                  <div className="space-y-1 text-xs font-medium text-stone-800 sm:text-[13px]">
                    <p className="inline-flex items-center justify-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: theme.primary }} />
                      <span>{dateLabel}</span>
                    </p>
                    <p className="flex items-center justify-center gap-1.5 opacity-90">
                      <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                      <span>{timeLabel}</span>
                    </p>
                  </div>

                  {/* Venue */}
                  {venueLabel && (
                    <p className="mt-2.5 inline-flex max-w-[260px] items-start justify-center gap-1.5 text-xs leading-snug text-stone-700">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: theme.primary }} />
                      <span>{venueLabel}</span>
                    </p>
                  )}

                  {/* Dedicated Dress Code Row with Swatch */}
                  {showDressCode && dressLabel && (
                    <div
                      data-testid={`dress-code-row-${fn.id}`}
                      className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs shadow-2xs"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.82)',
                        borderColor: `${theme.border}80`,
                      }}
                    >
                      <span
                        data-testid={`dress-code-swatch-${fn.id}`}
                        aria-hidden="true"
                        className="h-5 w-5 shrink-0 rounded-full border-2 border-white shadow-sm ring-1 ring-stone-300"
                        style={{ backgroundColor: swatchHex }}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-900">
                          Dress Code: <span style={{ color: theme.primary }}>{dressLabel}</span>
                        </p>
                        {fn.dressCodeDescription && (
                          <p className="truncate text-[11px] text-stone-600">
                            {fn.dressCodeDescription}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {/* Floating Left / Right Controls */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Previous wedding festivity"
              className="absolute top-1/2 left-1 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-white/90 shadow-lg backdrop-blur-sm transition hover:scale-105 sm:left-3"
              style={{ borderColor: palette.border, color: palette.primary }}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Next wedding festivity"
              className="absolute top-1/2 right-1 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-white/90 shadow-lg backdrop-blur-sm transition hover:scale-105 sm:right-3"
              style={{ borderColor: palette.border, color: palette.primary }}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Pagination Indicators */}
      {total > 1 && (
        <div className="mt-2 flex flex-col items-center gap-2">
          <div className="flex items-center justify-center gap-2">
            {functions.map((fn, idx) => {
              const active = idx === safeActive;
              return (
                <button
                  key={fn.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View ${fn.title} (${idx + 1} of ${total})`}
                  className="h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: active ? '24px' : '10px',
                    backgroundColor: active ? palette.primary : `${palette.accent}55`,
                  }}
                />
              );
            })}
          </div>
          {activeFn && (
            <p className="text-[11px] font-medium opacity-75" style={{ color: palette.text }}>
              {safeActive + 1} / {total} · {functionMeta[activeFn.id]?.customTitle || activeFn.title}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
