'use client';

import React, { useId } from 'react';
import {
  CardBackgroundConfig,
  CardPatternId,
  normalizeCardBackgroundConfig,
} from '@utsavly/shared';

function CardPatternSvg({
  patternId,
  accentColor,
  opacity,
}: {
  patternId: Exclude<CardPatternId, 'none'>;
  accentColor: string;
  opacity: number;
}) {
  const uid = useId().replace(/:/g, '');
  const patKey = `cb-pat-${patternId}-${uid}`;
  const alpha = Math.min(0.85, Math.max(0.05, opacity / 100));

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: alpha }}
    >
      <defs>
        {patternId === 'indian-motifs' && (
          <pattern id={patKey} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M8 56 V28 C8 14 24 8 32 4 C40 8 56 14 56 28 V56"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.2"
            />
            <circle cx="32" cy="30" r="5" fill="none" stroke={accentColor} strokeWidth="1" />
            <circle cx="32" cy="14" r="2" fill={accentColor} />
          </pattern>
        )}

        {patternId === 'subtle-floral' && (
          <pattern id={patKey} width="72" height="72" patternUnits="userSpaceOnUse">
            <path
              d="M36 12 C40 20 40 28 36 32 C32 28 32 20 36 12 Z"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.1"
            />
            <path
              d="M16 36 C24 32 32 32 36 36 C32 40 24 40 16 36 Z"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.1"
            />
            <path
              d="M56 36 C48 32 40 32 36 36 C40 40 48 40 56 36 Z"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.1"
            />
            <circle cx="36" cy="36" r="3" fill={accentColor} fillOpacity="0.45" />
            <circle cx="10" cy="10" r="1.5" fill={accentColor} />
            <circle cx="62" cy="62" r="1.5" fill={accentColor} />
          </pattern>
        )}

        {patternId === 'mandala' && (
          <pattern id={patKey} width="84" height="84" patternUnits="userSpaceOnUse">
            <circle cx="42" cy="42" r="30" fill="none" stroke={accentColor} strokeWidth="0.9" strokeDasharray="3 3" />
            <circle cx="42" cy="42" r="18" fill="none" stroke={accentColor} strokeWidth="1" />
            <path
              d="M42 12 L47 37 L72 42 L47 47 L42 72 L37 47 L12 42 L37 37 Z"
              fill="none"
              stroke={accentColor}
              strokeWidth="0.9"
            />
            <circle cx="42" cy="42" r="4" fill={accentColor} fillOpacity="0.5" />
          </pattern>
        )}

        {patternId === 'paisley' && (
          <pattern id={patKey} width="76" height="76" patternUnits="userSpaceOnUse">
            <path
              d="M38 14 C52 14 58 28 52 42 C46 54 30 58 24 48 C18 38 28 28 36 28 C42 28 44 34 40 38"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="35" cy="42" r="2.2" fill={accentColor} />
            <circle cx="14" cy="18" r="1.4" fill={accentColor} />
          </pattern>
        )}

        {patternId === 'marble' && (
          <pattern id={patKey} width="140" height="140" patternUnits="userSpaceOnUse">
            <path
              d="M0 34 Q38 18 72 46 T140 28"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.1"
              strokeOpacity="0.7"
            />
            <path
              d="M0 98 Q44 118 88 84 T140 106"
              fill="none"
              stroke={accentColor}
              strokeWidth="0.9"
              strokeOpacity="0.55"
            />
            <path
              d="M32 0 Q52 48 28 92 T58 140"
              fill="none"
              stroke={accentColor}
              strokeWidth="0.7"
              strokeOpacity="0.45"
            />
          </pattern>
        )}

        {patternId === 'silk' && (
          <pattern id={patKey} width="24" height="24" patternUnits="userSpaceOnUse">
            <line x1="0" y1="6" x2="24" y2="6" stroke={accentColor} strokeWidth="0.6" strokeOpacity="0.6" />
            <line x1="0" y1="18" x2="24" y2="18" stroke={accentColor} strokeWidth="0.6" strokeOpacity="0.4" />
            <line x1="12" y1="0" x2="12" y2="24" stroke={accentColor} strokeWidth="0.5" strokeOpacity="0.35" />
          </pattern>
        )}

        {patternId === 'handmade-paper' && (
          <pattern id={patKey} width="48" height="48" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="10" r="0.9" fill={accentColor} />
            <circle cx="28" cy="6" r="0.8" fill={accentColor} />
            <circle cx="40" cy="22" r="1" fill={accentColor} />
            <circle cx="16" cy="34" r="0.8" fill={accentColor} />
            <circle cx="34" cy="42" r="0.9" fill={accentColor} />
            <path d="M4 24 Q14 20 22 25" fill="none" stroke={accentColor} strokeWidth="0.5" />
            <path d="M26 14 Q34 19 44 14" fill="none" stroke={accentColor} strokeWidth="0.5" />
          </pattern>
        )}

        {patternId === 'gold-foil' && (
          <pattern id={patKey} width="60" height="60" patternUnits="userSpaceOnUse">
            <polygon points="14,8 17,14 11,16" fill={accentColor} />
            <polygon points="44,18 49,21 43,25" fill={accentColor} />
            <polygon points="24,40 30,42 26,47" fill={accentColor} />
            <polygon points="50,48 54,53 47,54" fill={accentColor} />
            <circle cx="32" cy="14" r="1.4" fill={accentColor} />
            <circle cx="10" cy="46" r="1.3" fill={accentColor} />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patKey})`} />
    </svg>
  );
}

export function CardBackgroundLayer({
  config,
  className = '',
}: {
  config?: Partial<CardBackgroundConfig> | null;
  className?: string;
}) {
  const normalized = normalizeCardBackgroundConfig(config);
  if (normalized.mode === 'default') return null;

  let baseStyle: React.CSSProperties = {};
  if (normalized.mode === 'solid') {
    baseStyle = { backgroundColor: normalized.solidColor };
  } else if (normalized.mode === 'gradient') {
    const g = normalized.gradient;
    const stops =
      g.stops === 3
        ? `${g.color1}, ${g.color2}, ${g.color3}`
        : `${g.color1}, ${g.color2}`;
    baseStyle = {
      backgroundImage:
        g.kind === 'radial'
          ? `radial-gradient(${g.direction || 'circle at center'}, ${stops})`
          : `linear-gradient(${g.direction || '145deg'}, ${stops})`,
    };
  } else if (normalized.mode === 'pattern') {
    baseStyle = { backgroundColor: normalized.pattern.baseColor };
  }

  const hasImage = normalized.mode === 'image' && Boolean(normalized.image.url.trim());
  const img = normalized.image;

  return (
    <div
      aria-hidden="true"
      data-testid="card-background-layer"
      data-bg-mode={normalized.mode}
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}
      style={baseStyle}
    >
      {hasImage && (
        img.repeat === 'repeat' ? (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url("${img.url.replace(/"/g, '%22')}")`,
              backgroundRepeat: 'repeat',
              backgroundPosition: `${img.posX}% ${img.posY}%`,
              backgroundSize:
                img.scaling === 'original'
                  ? 'auto'
                  : `${Math.max(80, Math.round(img.zoom * 240))}px`,
              opacity: Math.min(1, Math.max(0.05, img.opacity / 100)),
              filter: img.blur > 0 ? `blur(${img.blur}px)` : undefined,
            }}
          />
        ) : (
          <img
            src={img.url}
            alt=""
            className="h-full w-full select-none"
            style={{
              objectFit:
                img.scaling === 'contain'
                  ? 'contain'
                  : img.scaling === 'original'
                    ? 'none'
                    : 'cover',
              objectPosition: `${img.posX}% ${img.posY}%`,
              transformOrigin: `${img.posX}% ${img.posY}%`,
              transform: `scale(${img.zoom})`,
              opacity: Math.min(1, Math.max(0.05, img.opacity / 100)),
              filter: img.blur > 0 ? `blur(${img.blur}px)` : undefined,
            }}
          />
        )
      )}

      {normalized.mode === 'pattern' && normalized.pattern.id !== 'none' && (
        <CardPatternSvg
          patternId={normalized.pattern.id}
          accentColor={normalized.pattern.accentColor}
          opacity={normalized.pattern.opacity}
        />
      )}

      {normalized.overlay.enabled && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: normalized.overlay.color,
            opacity: Math.min(0.85, Math.max(0, normalized.overlay.opacity / 100)),
          }}
        />
      )}
    </div>
  );
}
