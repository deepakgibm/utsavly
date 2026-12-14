'use client';

import React from 'react';
import type {
  CardBackdropPattern,
  CardBorderFrameStyle,
  CardCornerMotif,
  DecorativeStickerElementKey,
  EnvelopeBorderPattern,
  EnvelopeMaterial,
  SacredDeityKey,
} from '@utsavly/shared';

export const DEITY_OPTIONS: Array<{ key: SacredDeityKey; label: string; devanagari: string }> = [
  { key: 'ganesha', label: 'Ganesh Ji', devanagari: '॥ श्री गणेशाय नमः ॥' },
  { key: 'shiva-parvati', label: 'Shiva–Parvati', devanagari: '॥ ॐ नमः शिवाय ॥' },
  { key: 'radha-krishna', label: 'Radha–Krishna', devanagari: '॥ श्री राधे कृष्णाय नमः ॥' },
  { key: 'vishnu-lakshmi', label: 'Vishnu–Lakshmi', devanagari: '॥ ॐ नमो भगवते वासुदेवाय ॥' },
  { key: 'kalash', label: 'Mangal Kalash', devanagari: '॥ शुभ मंगलम ॥' },
  { key: 'om', label: 'Sacred Om', devanagari: '॥ ॐ ॥' },
  { key: 'swastik', label: 'Auspicious Swastik', devanagari: '॥ स्वस्ति न इन्द्रः ॥' },
  { key: 'custom', label: 'Custom Uploaded Artwork', devanagari: 'Custom' },
];

export function SacredDeityEmblem({
  deity,
  customImageUrl,
  color = '#C6973F',
  size = 56,
}: {
  deity: SacredDeityKey;
  customImageUrl?: string;
  color?: string;
  size?: number;
}) {
  if (deity === 'custom' && customImageUrl) {
    return (
      <img
        src={customImageUrl}
        alt="Sacred wedding blessing emblem"
        className="mx-auto rounded-full object-contain"
        style={{ width: size, height: size }}
      />
    );
  }

  if (deity === 'ganesha') {
    return (
      <img
        src="/images/ganesh-blessing.jpg"
        alt="Lord Ganesh Ji divine blessing emblem"
        className="mx-auto rounded-full border-2 object-cover shadow-sm"
        style={{ width: size + 8, height: size + 8, borderColor: color }}
      />
    );
  }

  if (deity === 'om') {
    return (
      <div
        aria-label="Sacred Om emblem"
        className="mx-auto flex items-center justify-center rounded-full border-2 shadow-xs"
        style={{
          width: size,
          height: size,
          borderColor: color,
          color,
          backgroundColor: 'rgba(255,253,245,0.65)',
          fontFamily: "'Noto Serif Devanagari', serif",
          fontSize: Math.round(size * 0.56),
          lineHeight: 1,
        }}
      >
        ॐ
      </div>
    );
  }

  if (deity === 'swastik') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-label="Auspicious Swastik emblem"
        className="mx-auto"
      >
        <circle cx="32" cy="32" r="28" stroke={color} strokeWidth="2" strokeOpacity="0.45" />
        <path
          d="M32 14V50M14 32H50M32 14H46M46 32V46M32 50H18M18 32V18"
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="25" cy="23" r="2.2" fill={color} />
        <circle cx="39" cy="23" r="2.2" fill={color} />
        <circle cx="25" cy="41" r="2.2" fill={color} />
        <circle cx="39" cy="41" r="2.2" fill={color} />
      </svg>
    );
  }

  if (deity === 'kalash') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-label="Mangal Kalash emblem"
        className="mx-auto"
      >
        <circle cx="32" cy="32" r="29" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M32 12C28 16 26 21 32 25C38 21 36 16 32 12Z" fill={color} fillOpacity="0.85" />
        <path d="M20 20C23 19 26 22 28 26C23 26 20 23 20 20Z" fill={color} fillOpacity="0.65" />
        <path d="M44 20C41 19 38 22 36 26C41 26 44 23 44 20Z" fill={color} fillOpacity="0.65" />
        <path
          d="M24 27H40L37 32C42 35 43 44 37 50H27C21 44 22 35 27 32L24 27Z"
          stroke={color}
          strokeWidth="2.5"
          fill={color}
          fillOpacity="0.18"
        />
        <path d="M25 39C29 41 35 41 39 39" stroke={color} strokeWidth="1.5" />
      </svg>
    );
  }

  // Shiva-Parvati, Radha-Krishna, Vishnu-Lakshmi sacred lotus crown medallions
  const glyphs: Record<string, string> = {
    'shiva-parvati': 'ॐ नमः शिवाय',
    'radha-krishna': 'राधे कृष्ण',
    'vishnu-lakshmi': 'श्री हरि',
  };
  return (
    <div
      className="mx-auto flex flex-col items-center justify-center rounded-full border-2 px-2 text-center shadow-xs"
      style={{
        width: size + 16,
        height: size + 16,
        borderColor: color,
        color,
        backgroundColor: 'rgba(255,252,244,0.8)',
      }}
    >
      <svg width="24" height="16" viewBox="0 0 36 24" fill="none" aria-hidden="true">
        <path
          d="M18 2C14 8 13 13 18 18C23 13 22 8 18 2Z"
          fill={color}
          fillOpacity="0.85"
        />
        <path d="M18 18C12 16 7 12 4 7C9 8 14 12 18 18Z" fill={color} fillOpacity="0.55" />
        <path d="M18 18C24 16 29 12 32 7C27 8 22 12 18 18Z" fill={color} fillOpacity="0.55" />
      </svg>
      <span
        className="mt-0.5 text-[10px] font-semibold leading-tight"
        style={{ fontFamily: "'Noto Serif Devanagari', serif" }}
      >
        {glyphs[deity] || 'शुभम्'}
      </span>
    </div>
  );
}

export function DecorativeStickerGraphic({
  elementKey,
  imageUrl,
  color = '#C6973F',
  size = 44,
}: {
  elementKey: DecorativeStickerElementKey;
  imageUrl?: string;
  color?: string;
  size?: number;
}) {
  if (elementKey === 'uploaded' && imageUrl) {
    return (
      <img
        src={imageUrl}
        alt="Decorative wedding element"
        className="object-contain"
        style={{ width: size, height: size }}
      />
    );
  }
  if (
    elementKey === 'ganesha' ||
    elementKey === 'kalash' ||
    elementKey === 'om' ||
    elementKey === 'swastik'
  ) {
    return <SacredDeityEmblem deity={elementKey} color={color} size={size} />;
  }
  if (elementKey === 'lotus') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M32 10C26 20 26 32 32 42C38 32 38 20 32 10Z" fill={color} fillOpacity="0.85" />
        <path d="M32 42C22 36 14 26 12 16C20 20 27 30 32 42Z" fill={color} fillOpacity="0.6" />
        <path d="M32 42C42 36 50 26 52 16C44 20 37 30 32 42Z" fill={color} fillOpacity="0.6" />
        <path d="M10 40C20 44 44 44 54 40C48 48 39 52 32 52C25 52 16 48 10 40Z" fill={color} fillOpacity="0.4" />
      </svg>
    );
  }
  if (elementKey === 'marigold' || elementKey === 'jasmine') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        {[0, 30, 60, 90, 120, 150].map((deg) => (
          <ellipse
            key={deg}
            cx="32"
            cy="32"
            rx="22"
            ry="8"
            transform={`rotate(${deg} 32 32)`}
            fill={color}
            fillOpacity={elementKey === 'marigold' ? 0.28 : 0.2}
            stroke={color}
            strokeWidth="1.2"
          />
        ))}
        <circle cx="32" cy="32" r="7" fill={color} fillOpacity="0.85" />
      </svg>
    );
  }
  if (elementKey === 'peacock') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M22 48C22 36 30 28 34 22C36 18 35 13 31 12C27 11 24 15 26 19M34 22C42 22 49 28 50 36C44 37 38 35 34 31"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="44" cy="30" r="4" stroke={color} strokeWidth="1.5" />
        <circle cx="36" cy="44" r="3" fill={color} fillOpacity="0.7" />
        <circle cx="45" cy="40" r="2.5" fill={color} fillOpacity="0.55" />
      </svg>
    );
  }
  if (elementKey === 'diya') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M32 10C28 18 28 24 32 28C36 24 36 18 32 10Z" fill="#E89E31" />
        <path
          d="M14 34H50C47 45 40 50 32 50C24 50 17 45 14 34Z"
          stroke={color}
          strokeWidth="2.5"
          fill={color}
          fillOpacity="0.22"
        />
      </svg>
    );
  }
  // mandala default
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" stroke={color} strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx="32" cy="32" r="16" stroke={color} strokeWidth="1.5" />
      <circle cx="32" cy="32" r="6" fill={color} fillOpacity="0.7" />
      {[0, 45, 90, 135].map((deg) => (
        <line
          key={deg}
          x1="8"
          y1="32"
          x2="56"
          y2="32"
          stroke={color}
          strokeOpacity="0.45"
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
    </svg>
  );
}

export function getEnvelopeMaterialCss(material: EnvelopeMaterial, baseColor: string): React.CSSProperties {
  if (material === 'velvet') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.14), transparent 55%), radial-gradient(circle at 80% 80%, rgba(0,0,0,0.28), transparent 60%)',
    };
  }
  if (material === 'silk-brocade') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 10px), radial-gradient(circle at 50% 35%, rgba(255,255,255,0.12), transparent 65%)',
    };
  }
  if (material === 'handmade-paper') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'radial-gradient(rgba(120,90,50,0.07) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.22) 1px, transparent 0)',
      backgroundSize: '18px 18px',
      backgroundPosition: '0 0, 9px 9px',
    };
  }
  if (material === 'embossed-foil') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 45%, rgba(255,215,140,0.12) 100%)',
    };
  }
  return { backgroundColor: baseColor };
}

export function EnvelopeBorderOverlay({
  pattern,
  borderColor,
}: {
  pattern: EnvelopeBorderPattern;
  borderColor: string;
}) {
  if (pattern === 'none') return null;

  return (
    <div className="pointer-events-none absolute inset-2.5 rounded-xl">
      <div
        className="h-full w-full rounded-xl"
        style={{
          border:
            pattern === 'gold-filigree' || pattern === 'rajasthani-jharokha'
              ? `2px solid ${borderColor}`
              : `1.5px solid ${borderColor}`,
          boxShadow: `inset 0 0 0 4px transparent`,
        }}
      />
      {(pattern === 'gold-filigree' ||
        pattern === 'rajasthani-jharokha' ||
        pattern === 'temple-arch') && (
        <div
          className="absolute inset-1.5 rounded-lg opacity-75"
          style={{
            border: `1px ${pattern === 'temple-arch' ? 'dashed' : 'solid'} ${borderColor}`,
          }}
        />
      )}
      {(pattern === 'floral-vine' || pattern === 'lotus-frame') && (
        <>
          <div className="absolute -left-1 -top-1 opacity-80">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={borderColor}
              size={24}
            />
          </div>
          <div className="absolute -right-1 -top-1 opacity-80">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={borderColor}
              size={24}
            />
          </div>
          <div className="absolute -bottom-1 -left-1 opacity-80">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={borderColor}
              size={24}
            />
          </div>
          <div className="absolute -bottom-1 -right-1 opacity-80">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={borderColor}
              size={24}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function CardBackdropPatternLayer({
  pattern,
  accentColor,
}: {
  pattern: CardBackdropPattern;
  accentColor: string;
}) {
  if (pattern === 'none') return null;

  if (pattern === 'marble') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 20% 20%, rgba(255,255,255,0.6), transparent 60%), radial-gradient(ellipse at 80% 70%, rgba(184,137,47,0.12), transparent 55%)',
        }}
      />
    );
  }
  if (pattern === 'handmade-paper' || pattern === 'sandstone') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(${accentColor} 0.75px, transparent 0.75px)`,
          backgroundSize: pattern === 'sandstone' ? '14px 14px' : '22px 22px',
        }}
      />
    );
  }
  if (pattern === 'silk') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `repeating-linear-gradient(135deg, ${accentColor}22 0px, ${accentColor}22 1px, transparent 1px, transparent 14px)`,
        }}
      />
    );
  }
  // mandala or floral-jaali
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.07]"
    >
      <DecorativeStickerGraphic elementKey="mandala" color={accentColor} size={420} />
    </div>
  );
}

export function CardFrameOverlay({
  frameStyle,
  cornerMotif,
  borderColor,
  accentColor,
}: {
  frameStyle: CardBorderFrameStyle;
  cornerMotif: CardCornerMotif;
  borderColor: string;
  accentColor: string;
}) {
  const cornerKey: DecorativeStickerElementKey | null =
    cornerMotif !== 'none' ? cornerMotif : null;

  return (
    <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5">
      <div
        className="h-full w-full"
        style={{
          borderRadius:
            frameStyle === 'mughal-jharokha' || frameStyle === 'temple-arch'
              ? '140px 140px 16px 16px'
              : '16px',
          border:
            frameStyle === 'minimal-hairline'
              ? `1px solid ${borderColor}`
              : `2px solid ${borderColor}`,
        }}
      />
      {frameStyle !== 'minimal-hairline' && (
        <div
          className="absolute inset-1.5 opacity-70"
          style={{
            borderRadius:
              frameStyle === 'mughal-jharokha' || frameStyle === 'temple-arch'
                ? '132px 132px 12px 12px'
                : '12px',
            border:
              frameStyle === 'floral-garland'
                ? `1px dashed ${accentColor}`
                : `1px solid ${borderColor}`,
          }}
        />
      )}
      {frameStyle === 'south-temple-gopuram' && (
        <div
          className="mx-auto -mt-1.5 h-2 w-32 rounded-full opacity-80"
          style={{ backgroundColor: accentColor }}
        />
      )}
      {cornerKey && (
        <>
          <div className="absolute -left-1 -top-1 opacity-75">
            <DecorativeStickerGraphic elementKey={cornerKey} color={accentColor} size={28} />
          </div>
          <div className="absolute -right-1 -top-1 opacity-75">
            <DecorativeStickerGraphic elementKey={cornerKey} color={accentColor} size={28} />
          </div>
          <div className="absolute -bottom-1 -left-1 opacity-75">
            <DecorativeStickerGraphic elementKey={cornerKey} color={accentColor} size={28} />
          </div>
          <div className="absolute -bottom-1 -right-1 opacity-75">
            <DecorativeStickerGraphic elementKey={cornerKey} color={accentColor} size={28} />
          </div>
        </>
      )}
    </div>
  );
}
