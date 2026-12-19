'use client';

import React from 'react';
import type {
  SaveTheDateCornerStyle,
  SaveTheDateDecorativeElement,
  SaveTheDateWreathStyle,
} from '@utsavly/shared';

interface MotifProps {
  color: string;
  accentColor: string;
  className?: string;
  style?: React.CSSProperties;
}

/** Delicate rose & leaf watercolor-feel wreath framing the couple names */
function FloralWreathSvg({ color, accentColor }: MotifProps) {
  const leafAngles = [20, 48, 76, 108, 136, 162, 200, 228, 256, 288, 316, 342];
  return (
    <svg viewBox="0 0 360 320" fill="none" className="h-full w-full" aria-hidden="true">
      {/* Double delicate vine rings */}
      <ellipse cx="180" cy="160" rx="146" ry="128" stroke={accentColor} strokeWidth="1.2" opacity="0.58" />
      <ellipse cx="180" cy="160" rx="139" ry="121" stroke={color} strokeWidth="0.9" strokeDasharray="3 5" opacity="0.48" />
      <ellipse cx="180" cy="160" rx="152" ry="133" stroke={accentColor} strokeWidth="0.7" opacity="0.34" />

      {/* Botanical leaves orbiting the wreath */}
      {leafAngles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = 180 + Math.cos(rad) * 145;
        const y = 160 + Math.sin(rad) * 127;
        return (
          <g key={deg} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg + 90})`}>
            <path
              d="M0 0 C-7 -12 -6 -24 0 -30 C6 -24 7 -12 0 0Z"
              fill={accentColor}
              opacity="0.42"
            />
            <path
              d="M0 -1 C0 -14 0 -24 0 -29"
              stroke={accentColor}
              strokeWidth="0.7"
              opacity="0.55"
            />
            <path
              d="M0 0 C6 -8 12 -11 16 -10 C12 -4 7 0 0 0Z"
              fill={accentColor}
              opacity="0.28"
            />
          </g>
        );
      })}

      {/* Peony & rose cluster top-left */}
      <g transform="translate(64, 72) rotate(-26)">
        <circle cx="0" cy="0" r="19" fill={color} opacity="0.22" />
        <circle cx="0" cy="0" r="14" fill={color} opacity="0.34" />
        <circle cx="-4" cy="-3" r="8" fill={color} opacity="0.46" />
        <circle cx="5" cy="3" r="6" fill={color} opacity="0.55" />
        <circle cx="0" cy="0" r="3" fill="#FFF8F0" opacity="0.75" />
        <circle cx="24" cy="-6" r="10" fill={color} opacity="0.32" />
        <circle cx="24" cy="-6" r="5" fill={color} opacity="0.52" />
        <circle cx="-20" cy="14" r="9" fill={color} opacity="0.3" />
        <circle cx="-20" cy="14" r="4" fill={color} opacity="0.5" />
        <path d="M-30 16 C-38 22 -42 32 -36 38 C-28 34 -24 24 -26 16Z" fill={accentColor} opacity="0.45" />
        <path d="M32 -12 C42 -16 48 -10 50 -2 C42 0 34 -4 30 -10Z" fill={accentColor} opacity="0.42" />
      </g>

      {/* Peony & rose cluster bottom-right */}
      <g transform="translate(296, 248) rotate(154)">
        <circle cx="0" cy="0" r="19" fill={color} opacity="0.22" />
        <circle cx="0" cy="0" r="14" fill={color} opacity="0.34" />
        <circle cx="-4" cy="-3" r="8" fill={color} opacity="0.46" />
        <circle cx="5" cy="3" r="6" fill={color} opacity="0.55" />
        <circle cx="0" cy="0" r="3" fill="#FFF8F0" opacity="0.75" />
        <circle cx="24" cy="-6" r="10" fill={color} opacity="0.32" />
        <circle cx="24" cy="-6" r="5" fill={color} opacity="0.52" />
        <circle cx="-20" cy="14" r="9" fill={color} opacity="0.3" />
        <circle cx="-20" cy="14" r="4" fill={color} opacity="0.5" />
        <path d="M-30 16 C-38 22 -42 32 -36 38 C-28 34 -24 24 -26 16Z" fill={accentColor} opacity="0.45" />
        <path d="M32 -12 C42 -16 48 -10 50 -2 C42 0 34 -4 30 -10Z" fill={accentColor} opacity="0.42" />
      </g>

      {/* Tiny blossoms top-right & bottom-left */}
      <g transform="translate(284, 70)">
        <circle cx="0" cy="0" r="9" fill={color} opacity="0.34" />
        <circle cx="0" cy="0" r="4.5" fill={color} opacity="0.58" />
        <circle cx="14" cy="10" r="4" fill={accentColor} opacity="0.5" />
      </g>
      <g transform="translate(76, 250)">
        <circle cx="0" cy="0" r="9" fill={color} opacity="0.34" />
        <circle cx="0" cy="0" r="4.5" fill={color} opacity="0.58" />
        <circle cx="-14" cy="-10" r="4" fill={accentColor} opacity="0.5" />
      </g>
    </svg>
  );
}

/** Royal Indian ornate double arch */
function RoyalArchSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 340 340" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M36 304 L36 142 C36 92 78 66 112 52 C140 40 160 26 170 16 C180 26 200 40 228 52 C262 66 304 92 304 142 L304 304"
        stroke={color}
        strokeWidth="2"
        opacity="0.82"
      />
      <path
        d="M46 298 L46 146 C46 102 84 78 116 64 C142 52 160 40 170 30 C180 40 198 52 224 64 C256 78 294 102 294 146 L294 298"
        stroke={accentColor}
        strokeWidth="1"
        strokeDasharray="4 4"
        opacity="0.72"
      />
      {/* Bottom lotus crest */}
      <g transform="translate(170, 304)">
        <path d="M-28 0 C-18 -10 -8 -10 0 0 C8 -10 18 -10 28 0 C18 8 8 8 0 14 C-8 8 -18 8 -28 0Z" fill={color} opacity="0.32" stroke={color} strokeWidth="0.9" />
        <circle cx="0" cy="0" r="3.5" fill={color} opacity="0.85" />
      </g>
      {/* Top finial jewel */}
      <circle cx="170" cy="14" r="5" fill={color} opacity="0.9" />
      <path d="M164 22 L170 12 L176 22" stroke={color} strokeWidth="1.2" opacity="0.8" />
    </svg>
  );
}

/** Mughal cusped Mehrab arch */
function MughalArchSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 360" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M32 328 L32 160 C32 140 50 130 58 116 C64 104 60 88 76 76 C92 64 108 68 122 56 C136 44 136 30 154 24 C168 20 174 12 180 8 C186 12 192 20 206 24 C224 30 224 44 238 56 C252 68 268 64 284 76 C300 88 296 104 302 116 C310 130 328 140 328 160 L328 328"
        stroke={color}
        strokeWidth="2"
        opacity="0.88"
      />
      <path
        d="M44 322 L44 166 C44 148 59 140 67 127 C73 116 70 100 84 90 C99 78 114 82 128 70 C141 59 143 45 159 38 C170 34 176 28 180 24 C184 28 190 34 201 38 C217 45 219 59 232 70 C246 82 261 78 276 90 C290 100 287 116 293 127 C301 140 316 148 316 166 L316 322"
        stroke={accentColor}
        strokeWidth="1"
        opacity="0.65"
      />
      {/* Jali star medallion */}
      <g transform="translate(180, 42)" opacity="0.8">
        <polygon points="0,-10 3,-3 10,0 3,3 0,10 -3,3 -10,0 -3,-3" fill={color} />
      </g>
      {/* Flanking finials */}
      <circle cx="32" cy="328" r="3" fill={color} opacity="0.8" />
      <circle cx="328" cy="328" r="3" fill={color} opacity="0.8" />
    </svg>
  );
}

/** Botanical oval eucalyptus wreath */
function BotanicalOvalSvg({ color, accentColor }: MotifProps) {
  const angles = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg viewBox="0 0 360 320" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="180" cy="160" rx="140" ry="126" stroke={color} strokeWidth="1.2" opacity="0.52" />
      <ellipse cx="180" cy="160" rx="133" ry="118" stroke={accentColor} strokeWidth="0.9" opacity="0.45" />
      {angles.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const x = 180 + Math.cos(rad) * 138;
        const y = 160 + Math.sin(rad) * 124;
        const isBloom = idx % 4 === 0;
        return (
          <g key={deg} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg + 80})`}>
            <ellipse cx="0" cy="-10" rx="5.5" ry="11" fill={color} opacity="0.34" />
            <ellipse cx="6" cy="4" rx="4.5" ry="9" fill={color} opacity="0.26" />
            {isBloom && (
              <>
                <circle cx="-4" cy="-6" r="5" fill={accentColor} opacity="0.48" />
                <circle cx="4" cy="-2" r="3.5" fill={accentColor} opacity="0.62" />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Minimalist hairline diamond/oval frame */
function MinimalFrameSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 340 280" fill="none" className="h-full w-full" aria-hidden="true">
      <rect x="24" y="24" width="292" height="232" stroke={color} strokeWidth="0.9" opacity="0.6" />
      <line x1="120" y1="24" x2="220" y2="24" stroke={accentColor} strokeWidth="1.6" opacity="0.55" />
      <line x1="120" y1="256" x2="220" y2="256" stroke={accentColor} strokeWidth="1.6" opacity="0.55" />
      <circle cx="170" cy="24" r="3" fill={accentColor} opacity="0.5" />
      <circle cx="170" cy="256" r="3" fill={accentColor} opacity="0.5" />
    </svg>
  );
}

/** Modern Luxury art-deco geometric frame */
function ArtDecoFrameSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 340 300" fill="none" className="h-full w-full" aria-hidden="true">
      <polygon points="170,14 316,86 316,214 170,286 24,214 24,86" stroke={color} strokeWidth="1.3" opacity="0.72" />
      <polygon points="170,28 302,94 302,206 170,272 38,206 38,94" stroke={accentColor} strokeWidth="0.8" opacity="0.4" />
      <circle cx="170" cy="14" r="4" fill={color} opacity="0.85" />
      <circle cx="170" cy="286" r="4" fill={color} opacity="0.85" />
    </svg>
  );
}

/** Traditional Indian Marigold garland ring */
function MarigoldToranSvg({ color, accentColor }: MotifProps) {
  const beads = Array.from({ length: 18 }, (_, i) => i * 20);
  return (
    <svg viewBox="0 0 360 320" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="180" cy="160" rx="146" ry="128" stroke={accentColor} strokeWidth="1.2" opacity="0.48" />
      {beads.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const x = 180 + Math.cos(rad) * 145;
        const y = 160 + Math.sin(rad) * 127;
        const isMarigold = idx % 2 === 0;
        return isMarigold ? (
          <g key={deg} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
            <circle cx="0" cy="0" r="10.5" fill={color} opacity="0.45" />
            <circle cx="0" cy="0" r="7" fill={color} opacity="0.72" />
            <circle cx="0" cy="0" r="3" fill="#FFD166" opacity="0.85" />
          </g>
        ) : (
          <g key={deg} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
            <circle cx="0" cy="0" r="5" fill={accentColor} opacity="0.75" />
          </g>
        );
      })}
    </svg>
  );
}

/** Destination Wedding scenic horizon arch */
function DestinationArchSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 340" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M36 300 L36 160 A144 130 0 0 1 324 160 L324 300"
        stroke={color}
        strokeWidth="1.6"
        opacity="0.78"
      />
      <path
        d="M50 294 L50 162 A130 116 0 0 1 310 162 L310 294"
        stroke={accentColor}
        strokeWidth="0.9"
        strokeDasharray="4 4"
        opacity="0.62"
      />
      {/* Compass star at apex */}
      <g transform="translate(180, 30)">
        <polygon points="0,-14 3,-3 14,0 3,3 0,14 -3,3 -14,0 -3,-3" fill={accentColor} opacity="0.82" />
        <circle cx="0" cy="0" r="2.6" fill="#FFFFFF" opacity="0.9" />
      </g>
      {/* Subtle sea horizon waves at base */}
      <path d="M58 292 Q120 282 180 292 T302 292" stroke={color} strokeWidth="1" opacity="0.4" />
      <path d="M78 302 Q130 294 180 302 T282 302" stroke={accentColor} strokeWidth="0.9" opacity="0.45" />
    </svg>
  );
}

export function WreathArtwork({
  styleKind,
  color,
  accentColor,
}: {
  styleKind: SaveTheDateWreathStyle;
  color: string;
  accentColor: string;
}) {
  switch (styleKind) {
    case 'floral-wreath':
      return <FloralWreathSvg color={color} accentColor={accentColor} />;
    case 'royal-arch':
      return <RoyalArchSvg color={color} accentColor={accentColor} />;
    case 'mughal-arch':
      return <MughalArchSvg color={color} accentColor={accentColor} />;
    case 'botanical-oval':
      return <BotanicalOvalSvg color={color} accentColor={accentColor} />;
    case 'minimal-frame':
      return <MinimalFrameSvg color={color} accentColor={accentColor} />;
    case 'art-deco-frame':
      return <ArtDecoFrameSvg color={color} accentColor={accentColor} />;
    case 'marigold-toran':
      return <MarigoldToranSvg color={color} accentColor={accentColor} />;
    case 'destination-arch':
      return <DestinationArchSvg color={color} accentColor={accentColor} />;
    case 'none':
    default:
      return null;
  }
}

function CornerSvg({
  styleKind,
  color,
  accentColor,
}: {
  styleKind: SaveTheDateCornerStyle;
  color: string;
  accentColor: string;
}) {
  if (styleKind === 'none') return null;

  if (styleKind === 'hairline-ticks') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M8 38 L8 8 L38 8" stroke={color} strokeWidth="1.2" opacity="0.7" />
        <path d="M16 26 L16 16 L26 16" stroke={accentColor} strokeWidth="0.9" opacity="0.45" />
      </svg>
    );
  }

  if (styleKind === 'geometric-corners') {
    return (
      <svg viewBox="0 0 88 88" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M8 62 L8 8 L62 8" stroke={color} strokeWidth="1.8" opacity="0.82" />
        <path d="M18 46 L18 18 L46 18" stroke={accentColor} strokeWidth="1" opacity="0.55" />
        <rect x="6" y="6" width="8" height="8" fill={color} opacity="0.8" />
      </svg>
    );
  }

  if (styleKind === 'paisley-gold' || styleKind === 'mughal-filigree') {
    return (
      <svg viewBox="0 0 110 110" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M8 88 L8 18 C8 12 12 8 18 8 L88 8" stroke={color} strokeWidth="1.6" opacity="0.82" />
        <path d="M16 58 C24 38 38 24 58 16" stroke={accentColor} strokeWidth="1.1" opacity="0.72" />
        <path d="M18 28 C18 18 28 18 32 24 C36 30 28 40 18 28Z" fill={color} opacity="0.52" />
        <circle cx="14" cy="14" r="3.5" fill={color} opacity="0.88" />
        <circle cx="58" cy="16" r="2.5" fill={color} opacity="0.78" />
        <circle cx="16" cy="58" r="2.5" fill={color} opacity="0.78" />
      </svg>
    );
  }

  if (styleKind === 'marigold-corners') {
    return (
      <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M8 10 C32 24 44 10 68 18" stroke={accentColor} strokeWidth="1.5" opacity="0.55" />
        <path d="M10 8 C24 32 10 44 18 68" stroke={accentColor} strokeWidth="1.5" opacity="0.55" />
        {/* Mango leaves */}
        <path d="M36 16 C44 26 42 38 32 42 C28 32 30 22 36 16Z" fill={accentColor} opacity="0.58" />
        <path d="M16 36 C26 44 38 42 42 32 C32 28 22 30 16 36Z" fill={accentColor} opacity="0.52" />
        {/* Marigold cluster */}
        <circle cx="18" cy="18" r="14" fill={color} opacity="0.7" />
        <circle cx="18" cy="18" r="8" fill="#FFBE4F" opacity="0.85" />
        <circle cx="44" cy="14" r="9" fill={color} opacity="0.75" />
        <circle cx="14" cy="44" r="9" fill={color} opacity="0.75" />
      </svg>
    );
  }

  if (styleKind === 'botanical-palm') {
    return (
      <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M6 10 C32 16 58 34 78 66" stroke={color} strokeWidth="1.4" opacity="0.65" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M${16 + i * 11} ${14 + i * 9} C${28 + i * 12} ${12 + i * 6} ${42 + i * 10} ${14 + i * 7} ${50 + i * 9} ${22 + i * 8} C${36 + i * 10} ${22 + i * 9} ${24 + i * 11} ${20 + i * 9} ${16 + i * 11} ${14 + i * 9}Z`}
            fill={i % 2 === 0 ? color : accentColor}
            opacity="0.34"
          />
        ))}
      </svg>
    );
  }

  // rose-corners & eucalyptus-sprigs
  return (
    <svg viewBox="0 0 124 124" fill="none" className="h-full w-full" aria-hidden="true">
      {/* Sweeping stems */}
      <path d="M6 8 C32 14 58 26 84 48" stroke={accentColor} strokeWidth="1.2" opacity="0.52" />
      <path d="M8 6 C14 34 26 60 48 86" stroke={accentColor} strokeWidth="1.2" opacity="0.52" />
      {/* Leaves */}
      <path d="M38 14 C48 10 58 14 62 24 C50 26 42 22 38 14Z" fill={accentColor} opacity="0.44" />
      <path d="M14 38 C10 48 14 58 24 62 C26 50 22 42 14 38Z" fill={accentColor} opacity="0.44" />
      <path d="M56 30 C68 28 76 34 80 42 C68 44 60 38 56 30Z" fill={accentColor} opacity="0.32" />
      <path d="M30 56 C28 68 34 76 42 80 C44 68 38 60 30 56Z" fill={accentColor} opacity="0.32" />
      {/* Watercolor blooms */}
      <circle cx="22" cy="22" r="16" fill={color} opacity="0.28" />
      <circle cx="22" cy="22" r="10.5" fill={color} opacity="0.46" />
      <circle cx="20" cy="20" r="5" fill="#FFF8F4" opacity="0.72" />
      <circle cx="48" cy="18" r="9" fill={color} opacity="0.38" />
      <circle cx="48" cy="18" r="4" fill={color} opacity="0.6" />
      <circle cx="18" cy="48" r="9" fill={color} opacity="0.38" />
      <circle cx="18" cy="48" r="4" fill={color} opacity="0.6" />
    </svg>
  );
}

export function CornerOrnaments({
  styleKind,
  color,
  accentColor,
  scale,
  opacity,
}: {
  styleKind: SaveTheDateCornerStyle;
  color: string;
  accentColor: string;
  scale: number;
  opacity: number;
}) {
  if (styleKind === 'none') return null;
  const size = Math.round(92 * scale);
  const common: React.CSSProperties = {
    position: 'absolute',
    width: `${size}px`,
    height: `${size}px`,
    opacity,
    pointerEvents: 'none',
    zIndex: 4,
  };

  return (
    <>
      <div style={{ ...common, top: 4, left: 4 }}>
        <CornerSvg styleKind={styleKind} color={color} accentColor={accentColor} />
      </div>
      <div style={{ ...common, top: 4, right: 4, transform: 'scaleX(-1)' }}>
        <CornerSvg styleKind={styleKind} color={color} accentColor={accentColor} />
      </div>
      <div style={{ ...common, bottom: 4, left: 4, transform: 'scaleY(-1)' }}>
        <CornerSvg styleKind={styleKind} color={color} accentColor={accentColor} />
      </div>
      <div style={{ ...common, bottom: 4, right: 4, transform: 'scale(-1, -1)' }}>
        <CornerSvg styleKind={styleKind} color={color} accentColor={accentColor} />
      </div>
    </>
  );
}

export function DecorativeElementIcon({
  element,
}: {
  element: SaveTheDateDecorativeElement;
}) {
  if (element.kind === 'custom-image' && element.imageUrl) {
    return (
      <img
        src={element.imageUrl}
        alt={element.label}
        className="h-14 w-14 object-contain"
        draggable={false}
      />
    );
  }

  switch (element.kind) {
    case 'floral-cluster':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="16" fill={element.color} opacity="0.3" />
          <circle cx="32" cy="32" r="10" fill={element.color} opacity="0.6" />
          <circle cx="18" cy="24" r="7" fill={element.color} opacity="0.45" />
          <circle cx="46" cy="40" r="7" fill={element.color} opacity="0.45" />
          <circle cx="32" cy="32" r="3.5" fill="#FFF8EE" opacity="0.85" />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 64 48" className="h-10 w-12" fill="none" aria-hidden="true">
          <path d="M32 6 C38 18 38 30 32 38 C26 30 26 18 32 6Z" fill={element.color} opacity="0.8" />
          <path d="M32 38 C18 34 10 24 12 12 C22 18 28 28 32 38Z" fill={element.color} opacity="0.58" />
          <path d="M32 38 C46 34 54 24 52 12 C42 18 36 28 32 38Z" fill={element.color} opacity="0.58" />
          <path d="M8 38 C18 42 46 42 56 38" stroke={element.color} strokeWidth="1.5" opacity="0.7" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none" aria-hidden="true">
          <path
            d="M24 41 C24 41 6 30 6 16 C6 10 11 6 16 6 C19.5 6 22.5 8 24 11 C25.5 8 28.5 6 32 6 C37 6 42 10 42 16 C42 30 24 41 24 41Z"
            fill={element.color}
            opacity="0.78"
          />
        </svg>
      );
    case 'leaf-sprig':
      return (
        <svg viewBox="0 0 64 36" className="h-8 w-14" fill="none" aria-hidden="true">
          <path d="M6 18 Q32 16 58 18" stroke={element.color} strokeWidth="1.4" opacity="0.7" />
          <ellipse cx="20" cy="11" rx="8" ry="4" transform="rotate(-24 20 11)" fill={element.color} opacity="0.55" />
          <ellipse cx="20" cy="25" rx="8" ry="4" transform="rotate(24 20 25)" fill={element.color} opacity="0.45" />
          <ellipse cx="38" cy="11" rx="8" ry="4" transform="rotate(-20 38 11)" fill={element.color} opacity="0.55" />
          <ellipse cx="38" cy="25" rx="8" ry="4" transform="rotate(20 38 25)" fill={element.color} opacity="0.45" />
        </svg>
      );
    case 'marigold':
      return (
        <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill={element.color} opacity="0.55" />
          <circle cx="24" cy="24" r="11" fill={element.color} opacity="0.82" />
          <circle cx="24" cy="24" r="4.5" fill="#FFD166" />
        </svg>
      );
    case 'monogram-ring':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" stroke={element.color} strokeWidth="1.5" opacity="0.78" />
          <circle cx="32" cy="32" r="20" stroke={element.color} strokeWidth="0.8" strokeDasharray="3 3" opacity="0.55" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="17" stroke={element.color} strokeWidth="1.2" opacity="0.65" />
          <polygon points="24,6 28,20 42,24 28,28 24,42 20,28 6,24 20,20" fill={element.color} opacity="0.8" />
        </svg>
      );
    case 'sparkle':
    default:
      return (
        <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none" aria-hidden="true">
          <path
            d="M24 4 L28 20 L44 24 L28 28 L24 44 L20 28 L4 24 L20 20 Z"
            fill={element.color}
            opacity="0.82"
          />
        </svg>
      );
  }
}

export const DECORATIVE_ELEMENT_PALETTE: Array<{
  kind: SaveTheDateDecorativeElement['kind'];
  label: string;
  defaultColor: string;
}> = [
  { kind: 'floral-cluster', label: 'Floral Cluster', defaultColor: '#C98A82' },
  { kind: 'lotus', label: 'Lotus Crest', defaultColor: '#D4AF5A' },
  { kind: 'sparkle', label: 'Gold Sparkle', defaultColor: '#C69749' },
  { kind: 'heart', label: 'Minimal Heart', defaultColor: '#C26B73' },
  { kind: 'leaf-sprig', label: 'Leaf Sprig', defaultColor: '#6F8E72' },
  { kind: 'marigold', label: 'Marigold Blossom', defaultColor: '#E07A16' },
  { kind: 'monogram-ring', label: 'Monogram Ring', defaultColor: '#B48D4F' },
  { kind: 'compass', label: 'Travel Compass', defaultColor: '#3C6E7D' },
];
