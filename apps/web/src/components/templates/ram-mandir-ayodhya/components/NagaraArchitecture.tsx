'use client';

import React from 'react';
import type { SectionBackgroundConfig, SectionPatternKind } from '@utsavly/shared';

export function NagaraShikharaCrest({
  primaryColor,
  accentColor,
  sandstoneColor,
  redColor = '#7C2923',
  className = 'h-24 w-auto',
}: {
  primaryColor: string;
  accentColor: string;
  sandstoneColor: string;
  redColor?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 130"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {/* Dhwaja */}
      <line x1="160" y1="8" x2="160" y2="34" stroke={accentColor} strokeWidth="2" />
      <path d="M160 10 L184 17 L160 24 Z" fill={primaryColor} />
      {/* Kalash & Amalaka */}
      <circle cx="160" cy="37" r="4" fill={accentColor} />
      <ellipse cx="160" cy="44" rx="12" ry="4" fill={primaryColor} fillOpacity="0.85" stroke={redColor} strokeWidth="0.9" />
      {/* Central Rekha-prasada Shikhara */}
      <path
        d="M126 112 C129 82 142 58 150 48 L170 48 C178 58 191 82 194 112 Z"
        fill={sandstoneColor}
        stroke={accentColor}
        strokeWidth="1.5"
      />
      <line x1="142" y1="64" x2="178" y2="64" stroke={accentColor} strokeWidth="1" />
      <line x1="136" y1="80" x2="184" y2="80" stroke={accentColor} strokeWidth="1" />
      <line x1="131" y1="96" x2="189" y2="96" stroke={accentColor} strokeWidth="1" />
      {/* Flanking Mandapas */}
      <path
        d="M72 114 L84 82 L102 68 L120 82 L126 114 Z"
        fill={sandstoneColor}
        stroke={accentColor}
        strokeWidth="1.2"
      />
      <path
        d="M194 114 L200 82 L218 68 L236 82 L248 114 Z"
        fill={sandstoneColor}
        stroke={accentColor}
        strokeWidth="1.2"
      />
      {/* Plinth cornice */}
      <rect x="44" y="112" width="232" height="8" rx="2" fill={sandstoneColor} stroke={accentColor} strokeWidth="1.2" />
    </svg>
  );
}

export function SandstonePillarColumn({
  sandstoneColor,
  accentColor,
  primaryColor,
  side,
  customImageUrl,
}: {
  sandstoneColor: string;
  accentColor: string;
  primaryColor: string;
  side: 'left' | 'right';
  customImageUrl?: string;
}) {
  if (customImageUrl?.trim()) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none hidden h-full w-10 shrink-0 overflow-hidden sm:block lg:w-14 ${
          side === 'right' ? 'scale-x-[-1]' : ''
        }`}
      >
        <img
          src={customImageUrl}
          alt=""
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 64 420"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className="pointer-events-none h-full w-8 shrink-0 sm:w-12 lg:w-14"
    >
      {/* Capital Bracket (Madala & Ghata-Pallava) */}
      <rect x="6" y="6" width="52" height="16" rx="3" fill={sandstoneColor} stroke={accentColor} strokeWidth="1.5" />
      <path d="M10 22 L54 22 L46 42 L18 42 Z" fill={sandstoneColor} stroke={accentColor} strokeWidth="1.4" />
      <circle cx="32" cy="32" r="4" fill={primaryColor} fillOpacity="0.65" />
      {/* Carved Shaft */}
      <rect x="18" y="42" width="28" height="332" fill={sandstoneColor} stroke={accentColor} strokeWidth="1.4" />
      <line x1="25" y1="54" x2="25" y2="362" stroke={accentColor} strokeWidth="0.9" strokeOpacity="0.65" />
      <line x1="39" y1="54" x2="39" y2="362" stroke={accentColor} strokeWidth="0.9" strokeOpacity="0.65" />
      {/* Carved Bands */}
      {[100, 175, 250, 325].map((y) => (
        <g key={y}>
          <rect x="15" y={y} width="34" height="10" rx="2" fill="#F9F3E7" stroke={accentColor} strokeWidth="1.1" />
          <circle cx="32" cy={y + 5} r="2.5" fill={primaryColor} />
        </g>
      ))}
      {/* Plinth Base (Kumbha) */}
      <path d="M14 374 L50 374 L56 394 L8 394 Z" fill={sandstoneColor} stroke={accentColor} strokeWidth="1.4" />
      <rect x="4" y="394" width="56" height="18" rx="3" fill={sandstoneColor} stroke={accentColor} strokeWidth="1.5" />
    </svg>
  );
}

export function TempleBellsAccent({
  accentColor,
  primaryColor,
}: {
  accentColor: string;
  primaryColor: string;
}) {
  return (
    <svg viewBox="0 0 64 56" fill="none" aria-hidden="true" className="h-11 w-12">
      <line x1="20" y1="0" x2="20" y2="20" stroke={accentColor} strokeWidth="1.6" />
      <path d="M12 34 C12 22 28 22 28 34 Z" fill={accentColor} stroke={primaryColor} strokeWidth="1" />
      <circle cx="20" cy="36" r="2.5" fill={primaryColor} />
      <line x1="44" y1="0" x2="44" y2="14" stroke={accentColor} strokeWidth="1.5" />
      <path d="M37 26 C37 16 51 16 51 26 Z" fill={accentColor} stroke={primaryColor} strokeWidth="1" />
      <circle cx="44" cy="28" r="2" fill={primaryColor} />
    </svg>
  );
}

export function MarigoldToranGarland({
  primaryColor,
  deepSaffron = '#A94F20',
  greenColor = '#386044',
  accentColor,
}: {
  primaryColor: string;
  deepSaffron?: string;
  greenColor?: string;
  accentColor: string;
}) {
  return (
    <svg
      viewBox="0 0 600 54"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="none"
      className="h-9 w-full sm:h-11"
    >
      {/* Mango leaves */}
      {[40, 100, 160, 220, 280, 320, 380, 440, 500, 560].map((x) => (
        <path
          key={x}
          d={`M${x} 4 Q${x - 7} 16 ${x} 24 Q${x + 7} 16 ${x} 4 Z`}
          fill={greenColor}
          fillOpacity="0.82"
        />
      ))}
      {/* Scalloped marigold strands */}
      <path
        d="M0 8 Q100 42 200 10 Q300 44 400 10 Q500 42 600 8"
        stroke={primaryColor}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {[50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550].map((x, idx) => {
        const y = idx % 2 === 0 ? 22 : 27;
        return (
          <g key={x}>
            <circle cx={x} cy={y} r={idx % 3 === 0 ? 6 : 5} fill={idx % 2 === 0 ? primaryColor : deepSaffron} />
            <circle cx={x} cy={y} r="2" fill={accentColor} />
          </g>
        );
      })}
    </svg>
  );
}

export function LotusDivider({
  accentColor,
  primaryColor,
  showLotus = true,
  className = 'my-4',
}: {
  accentColor: string;
  primaryColor: string;
  showLotus?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-[1px] w-16 sm:w-24" style={{ backgroundColor: accentColor, opacity: 0.65 }} />
      {showLotus ? (
        <svg viewBox="0 0 48 28" fill="none" className="h-6 w-10 shrink-0">
          <path d="M24 4 C28 11 28 19 24 23 C20 19 20 11 24 4 Z" fill={primaryColor} />
          <path d="M14 11 C19 13 22 18 22 23 C17 21 13 16 14 11 Z" fill={accentColor} />
          <path d="M34 11 C29 13 26 18 26 23 C31 21 35 16 34 11 Z" fill={accentColor} />
          <path d="M7 18 C13 18 18 21 20 24 C14 24 9 22 7 18 Z" fill={accentColor} fillOpacity="0.7" />
          <path d="M41 18 C35 18 30 21 28 24 C34 24 39 22 41 18 Z" fill={accentColor} fillOpacity="0.7" />
        </svg>
      ) : (
        <span className="h-2 w-2 rotate-45" style={{ backgroundColor: accentColor }} />
      )}
      <span className="h-[1px] w-16 sm:w-24" style={{ backgroundColor: accentColor, opacity: 0.65 }} />
    </div>
  );
}

export function DiyaLamp({
  primaryColor,
  accentColor,
  glowEnabled = true,
}: {
  primaryColor: string;
  accentColor: string;
  glowEnabled?: boolean;
}) {
  return (
    <div className="relative inline-flex items-center justify-center" aria-hidden="true">
      {glowEnabled && (
        <span
          className="rma-diya-glow absolute -top-2 h-8 w-8 rounded-full blur-md"
          style={{ backgroundColor: `${primaryColor}66` }}
        />
      )}
      <svg viewBox="0 0 44 40" fill="none" className="relative h-9 w-9">
        <path
          d="M22 4 C26 11 27 17 22 21 C17 17 18 11 22 4 Z"
          fill={primaryColor}
        />
        <path d="M22 9 C24 13 24 17 22 19 C20 17 20 13 22 9 Z" fill="#FDE68A" />
        <path
          d="M8 22 Q22 36 36 22 Q22 25 8 22 Z"
          fill="#A94F20"
          stroke={accentColor}
          strokeWidth="1.2"
        />
        <rect x="16" y="31" width="12" height="3" rx="1.5" fill={accentColor} />
      </svg>
    </div>
  );
}

export function RangoliCorner({
  accentColor,
  primaryColor,
  position,
}: {
  accentColor: string;
  primaryColor: string;
  position: 'tl' | 'tr' | 'bl' | 'br';
}) {
  const rotateClass =
    position === 'tr'
      ? 'rotate-90'
      : position === 'br'
        ? 'rotate-180'
        : position === 'bl'
          ? '-rotate-90'
          : '';
  const posClass =
    position === 'tl'
      ? 'left-2 top-2'
      : position === 'tr'
        ? 'right-2 top-2'
        : position === 'br'
          ? 'right-2 bottom-2'
          : 'left-2 bottom-2';
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-9 w-9 opacity-60 ${posClass} ${rotateClass}`}
    >
      <path d="M4 44 L4 12 Q4 4 12 4 L44 4" stroke={accentColor} strokeWidth="1.6" />
      <path d="M10 32 L10 14 Q10 10 14 10 L32 10" stroke={primaryColor} strokeWidth="1.1" />
      <circle cx="14" cy="14" r="3" fill={primaryColor} />
    </svg>
  );
}

export function SectionBackgroundLayers({
  bg,
  accentColor,
  primaryColor,
  fallbackColor,
}: {
  bg: SectionBackgroundConfig;
  accentColor: string;
  primaryColor: string;
  fallbackColor: string;
}) {
  const pattern: SectionPatternKind = bg.mode === 'image' ? 'none' : bg.pattern;
  const overlayAlpha = Math.min(0.9, Math.max(0, bg.overlayOpacity / 100));

  return (
    <>
      {bg.mode === 'image' && bg.imageUrl.trim() && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={bg.imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: bg.overlayColor || fallbackColor, opacity: overlayAlpha }}
          />
        </div>
      )}
      {pattern !== 'none' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-20">
          {pattern === 'sandstone' && <div className="rma-sandstone-grain h-full w-full" />}
          {pattern === 'lotus-mandala' && (
            <svg className="h-full w-full" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
              <circle cx="300" cy="200" r="140" stroke={accentColor} strokeWidth="1.2" strokeDasharray="5 5" />
              <circle cx="300" cy="200" r="95" stroke={primaryColor} strokeWidth="1" />
              <circle cx="70" cy="60" r="65" stroke={accentColor} strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="530" cy="340" r="65" stroke={primaryColor} strokeWidth="1" strokeDasharray="4 4" />
            </svg>
          )}
          {pattern === 'nagara-carving' && (
            <svg className="h-full w-full" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
              <rect x="18" y="18" width="564" height="364" rx="16" stroke={accentColor} strokeWidth="1.5" />
              <path d="M18 90 Q110 50 200 90 T380 90 T582 90" stroke={primaryColor} strokeWidth="1.2" />
              <path d="M18 310 Q110 350 200 310 T380 310 T582 310" stroke={primaryColor} strokeWidth="1.2" />
            </svg>
          )}
          {pattern === 'rangoli' && (
            <svg className="h-full w-full" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
              <polygon points="300,30 355,145 480,200 355,255 300,370 245,255 120,200 245,145" stroke={accentColor} strokeWidth="1.2" />
              <circle cx="300" cy="200" r="55" stroke={primaryColor} strokeWidth="1.2" />
            </svg>
          )}
        </div>
      )}
    </>
  );
}
