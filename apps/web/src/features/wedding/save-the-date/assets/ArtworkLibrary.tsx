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

/** Concentric sacred Indian mandala medallion */
function MandalaRingSvg({ color, accentColor }: MotifProps) {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const inner = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 360 360" fill="none" className="h-full w-full" aria-hidden="true">
      <circle cx="180" cy="180" r="154" stroke={color} strokeWidth="1" strokeDasharray="3 4" opacity="0.55" />
      <circle cx="180" cy="180" r="144" stroke={color} strokeWidth="1.4" opacity="0.65" />
      <circle cx="180" cy="180" r="126" stroke={accentColor} strokeWidth="0.9" opacity="0.5" />
      {petals.map((deg) => (
        <g key={`o-${deg}`} transform={`translate(180 180) rotate(${deg})`}>
          <path
            d="M0 -126 C10 -138 10 -149 0 -158 C-10 -149 -10 -138 0 -126Z"
            fill={color}
            opacity="0.24"
            stroke={color}
            strokeWidth="0.8"
          />
          <circle cx="0" cy="-164" r="2.2" fill={color} opacity="0.7" />
        </g>
      ))}
      {inner.map((deg) => (
        <g key={`i-${deg}`} transform={`translate(180 180) rotate(${deg})`}>
          <path
            d="M0 -98 C12 -110 12 -120 0 -128 C-12 -120 -12 -110 0 -98Z"
            fill={accentColor}
            opacity="0.18"
            stroke={color}
            strokeWidth="0.75"
          />
        </g>
      ))}
      <circle cx="180" cy="180" r="98" stroke={color} strokeWidth="0.8" opacity="0.4" />
    </svg>
  );
}

/** Carved South Indian / Temple arch with spire */
function TempleArchSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 360" fill="none" className="h-full w-full" aria-hidden="true">
      <path d="M40 326 L40 152 Q40 82 180 28 Q320 82 320 152 L320 326" stroke={color} strokeWidth="2.2" opacity="0.82" />
      <path d="M54 320 L54 156 Q54 96 180 44 Q306 96 306 156 L306 320" stroke={accentColor} strokeWidth="1.2" opacity="0.68" />
      {/* Kalash finial */}
      <circle cx="180" cy="18" r="6" fill={accentColor} opacity="0.9" />
      <path d="M168 32 L180 14 L192 32 Z" fill={color} opacity="0.75" />
      {/* Pillar flutes */}
      <line x1="47" y1="158" x2="47" y2="322" stroke={accentColor} strokeWidth="0.9" opacity="0.55" />
      <line x1="313" y1="158" x2="313" y2="322" stroke={accentColor} strokeWidth="0.9" opacity="0.55" />
    </svg>
  );
}

/** Lush garden rose garland oval */
function RoseGarlandSvg({ color, accentColor }: MotifProps) {
  const spots = [0, 30, 60, 120, 150, 180, 210, 240, 300, 330];
  return (
    <svg viewBox="0 0 360 340" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="180" cy="170" rx="146" ry="136" stroke={accentColor} strokeWidth="1.4" opacity="0.5" />
      {spots.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const x = 180 + Math.cos(rad) * 145;
        const y = 170 + Math.sin(rad) * 135;
        return (
          <g key={deg} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle cx="0" cy="0" r={idx % 2 === 0 ? 11 : 7} fill={color} opacity="0.38" />
            <circle cx="-1.5" cy="-1" r={idx % 2 === 0 ? 5.5 : 3.5} fill={color} opacity="0.62" />
            <path d="M-12 6 C-18 12 -18 18 -10 18 C-6 12 -6 8 -12 6Z" fill={accentColor} opacity="0.45" />
          </g>
        );
      })}
    </svg>
  );
}

/** Provence lavender sprig oval wreath */
function LavenderWreathSvg({ color, accentColor }: MotifProps) {
  const angles = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg viewBox="0 0 360 330" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="180" cy="165" rx="142" ry="128" stroke={accentColor} strokeWidth="1.1" opacity="0.5" />
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = 180 + Math.cos(rad) * 142;
        const y = 165 + Math.sin(rad) * 128;
        return (
          <g key={deg} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg + 90})`}>
            <line x1="0" y1="0" x2="0" y2="-22" stroke={accentColor} strokeWidth="0.9" opacity="0.6" />
            <circle cx="-3" cy="-8" r="2.6" fill={color} opacity="0.55" />
            <circle cx="3" cy="-11" r="2.6" fill={color} opacity="0.52" />
            <circle cx="-2.5" cy="-15" r="2.2" fill={color} opacity="0.62" />
            <circle cx="2.5" cy="-19" r="2" fill={color} opacity="0.66" />
            <circle cx="0" cy="-23" r="1.8" fill={color} opacity="0.72" />
          </g>
        );
      })}
    </svg>
  );
}

/** Tropical palm & monstera halo */
function TropicalCanopySvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 340" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="180" cy="170" rx="144" ry="132" stroke={color} strokeWidth="1.1" strokeDasharray="6 4" opacity="0.45" />
      <g transform="translate(52 72) rotate(-32)">
        <path d="M0 0 C22 -24 54 -28 84 -10 C56 0 28 12 0 0Z" fill={accentColor} opacity="0.48" />
        <path d="M12 -4 C28 -14 48 -14 68 -8" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.45" />
      </g>
      <g transform="translate(308 268) rotate(148)">
        <path d="M0 0 C22 -24 54 -28 84 -10 C56 0 28 12 0 0Z" fill={accentColor} opacity="0.48" />
      </g>
      <circle cx="80" cy="84" r="11" fill={color} opacity="0.48" />
      <circle cx="280" cy="256" r="11" fill={color} opacity="0.48" />
    </svg>
  );
}

/** Delicate sculpted heart line-art wreath */
function HeartWreathSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 320" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M180 286 C180 286 38 206 38 110 C38 62 76 32 118 32 C148 32 168 48 180 72 C192 48 212 32 242 32 C284 32 322 62 322 110 C322 206 180 286 180 286Z"
        stroke={color}
        strokeWidth="1.6"
        opacity="0.72"
      />
      <path
        d="M180 272 C180 272 52 198 52 112 C52 72 84 46 120 46 C146 46 166 60 180 82 C194 60 214 46 240 46 C276 46 308 72 308 112 C308 198 180 272 180 272Z"
        stroke={accentColor}
        strokeWidth="0.9"
        strokeDasharray="3 4"
        opacity="0.58"
      />
    </svg>
  );
}

/** Double beveled luxury foil oval */
function OvalFoilSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 340" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="180" cy="170" rx="142" ry="136" stroke={color} strokeWidth="1.8" opacity="0.78" />
      <ellipse cx="180" cy="170" rx="132" ry="126" stroke={accentColor} strokeWidth="0.9" opacity="0.55" />
      <circle cx="180" cy="34" r="4" fill={color} opacity="0.88" />
      <circle cx="180" cy="306" r="4" fill={color} opacity="0.88" />
    </svg>
  );
}

/** Rajasthani carved Jharokha window frame */
function JharokhaFrameSvg({ color, accentColor }: MotifProps) {
  return (
    <svg viewBox="0 0 360 360" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M36 330 L36 140 C36 112 60 100 84 96 C92 70 116 58 142 56 C154 34 166 20 180 12 C194 20 206 34 218 56 C244 58 268 70 276 96 C300 100 324 112 324 140 L324 330 Z"
        stroke={color}
        strokeWidth="2"
        opacity="0.84"
      />
      <path
        d="M48 320 L48 144 C48 122 68 112 90 108 C98 84 120 72 146 70 C158 50 170 36 180 28 C190 36 202 50 214 70 C240 72 262 84 270 108 C292 112 312 122 312 144 L312 320 Z"
        stroke={accentColor}
        strokeWidth="1"
        strokeDasharray="3 3"
        opacity="0.65"
      />
      <line x1="26" y1="330" x2="334" y2="330" stroke={color} strokeWidth="2.4" opacity="0.78" />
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
    case 'mandala-ring':
      return <MandalaRingSvg color={color} accentColor={accentColor} />;
    case 'temple-arch':
      return <TempleArchSvg color={color} accentColor={accentColor} />;
    case 'rose-garland':
      return <RoseGarlandSvg color={color} accentColor={accentColor} />;
    case 'lavender-wreath':
      return <LavenderWreathSvg color={color} accentColor={accentColor} />;
    case 'tropical-canopy':
      return <TropicalCanopySvg color={color} accentColor={accentColor} />;
    case 'heart-wreath':
      return <HeartWreathSvg color={color} accentColor={accentColor} />;
    case 'oval-foil':
      return <OvalFoilSvg color={color} accentColor={accentColor} />;
    case 'jharokha-frame':
      return <JharokhaFrameSvg color={color} accentColor={accentColor} />;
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

  if (styleKind === 'lotus-corners') {
    return (
      <svg viewBox="0 0 110 110" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M10 72 L10 10 L72 10" stroke={accentColor} strokeWidth="1.5" opacity="0.72" />
        <g transform="translate(28 28) rotate(-45)">
          <path d="M0 -14 C6 -6 6 6 0 14 C-6 6 -6 -6 0 -14Z" fill={color} opacity="0.72" />
          <path d="M0 10 C-10 4 -14 -4 -12 -12 C-4 -8 0 0 0 10Z" fill={color} opacity="0.48" />
          <path d="M0 10 C10 4 14 -4 12 -12 C4 -8 0 0 0 10Z" fill={color} opacity="0.48" />
        </g>
      </svg>
    );
  }

  if (styleKind === 'deco-fans') {
    return (
      <svg viewBox="0 0 100 100" fill="none" className="h-full w-full" aria-hidden="true">
        {[16, 30, 44, 58, 72].map((r) => (
          <path key={r} d={`M6 ${r} A${r - 6} ${r - 6} 0 0 1 ${r} 6`} stroke={color} strokeWidth="1" opacity="0.62" />
        ))}
        <line x1="6" y1="6" x2="64" y2="64" stroke={accentColor} strokeWidth="0.9" opacity="0.5" />
      </svg>
    );
  }

  if (styleKind === 'lavender-sprigs') {
    return (
      <svg viewBox="0 0 110 110" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M8 10 Q38 14 70 42" stroke={accentColor} strokeWidth="1.2" opacity="0.6" />
        <path d="M10 8 Q14 38 42 70" stroke={accentColor} strokeWidth="1.2" opacity="0.6" />
        {[22, 34, 46, 58].map((p) => (
          <circle key={`h-${p}`} cx={p} cy={p * 0.48} r="3.8" fill={color} opacity="0.6" />
        ))}
        {[22, 34, 46, 58].map((p) => (
          <circle key={`v-${p}`} cx={p * 0.48} cy={p} r="3.8" fill={color} opacity="0.6" />
        ))}
      </svg>
    );
  }

  if (styleKind === 'vintage-flourish') {
    return (
      <svg viewBox="0 0 110 110" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M10 78 C10 38 38 10 78 10" stroke={color} strokeWidth="1.5" opacity="0.72" />
        <path d="M18 46 C18 28 28 18 46 18 C38 26 26 38 18 46Z" fill={color} opacity="0.34" />
        <circle cx="14" cy="14" r="3" fill={accentColor} opacity="0.82" />
        <path d="M22 14 C32 6 42 14 48 10" stroke={color} strokeWidth="1.1" opacity="0.65" />
        <path d="M14 22 C6 32 14 42 10 48" stroke={color} strokeWidth="1.1" opacity="0.65" />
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
    case 'diya':
      return (
        <svg viewBox="0 0 56 56" className="h-10 w-10" fill="none" aria-hidden="true">
          <path d="M28 10 C33 18 33 24 28 28 C23 24 23 18 28 10Z" fill="#FFB703" />
          <path d="M28 15 C30.5 20 30.5 23 28 26 C25.5 23 25.5 20 28 15Z" fill="#FFF3C4" />
          <path d="M12 31 C16 42 40 42 44 31 Z" fill={element.color} opacity="0.88" />
          <ellipse cx="28" cy="31" rx="16" ry="3.5" fill={element.color} opacity="0.6" />
        </svg>
      );
    case 'bell':
      return (
        <svg viewBox="0 0 48 56" className="h-10 w-9" fill="none" aria-hidden="true">
          <line x1="24" y1="0" x2="24" y2="12" stroke={element.color} strokeWidth="1.5" />
          <path d="M24 12 C14 14 12 28 8 38 L40 38 C36 28 34 14 24 12Z" fill={element.color} opacity="0.8" />
          <circle cx="24" cy="42" r="4" fill={element.color} />
        </svg>
      );
    case 'star-burst':
      return (
        <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
          <polygon points="24,2 28,18 46,24 28,30 24,46 20,30 2,24 20,18" fill={element.color} opacity="0.85" />
          <polygon points="24,10 27,21 38,24 27,27 24,38 21,27 10,24 21,21" fill="#FFF9E6" opacity="0.65" />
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
  { kind: 'diya', label: 'Sacred Diya', defaultColor: '#D97724' },
  { kind: 'bell', label: 'Temple Bell', defaultColor: '#C9A24B' },
  { kind: 'star-burst', label: 'Star Burst', defaultColor: '#E3BD69' },
  { kind: 'sparkle', label: 'Gold Sparkle', defaultColor: '#C69749' },
  { kind: 'heart', label: 'Minimal Heart', defaultColor: '#C26B73' },
  { kind: 'leaf-sprig', label: 'Leaf Sprig', defaultColor: '#6F8E72' },
  { kind: 'marigold', label: 'Marigold Blossom', defaultColor: '#E07A16' },
  { kind: 'monogram-ring', label: 'Monogram Ring', defaultColor: '#B48D4F' },
  { kind: 'compass', label: 'Travel Compass', defaultColor: '#3C6E7D' },
];

/** Bespoke scene illustrations used by architectural & romantic compositions */
export function TempleGopuramSvg({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <svg viewBox="0 0 360 110" fill="none" className="w-full" aria-hidden="true">
      {/* Stepped temple gopuram silhouette */}
      <path
        d="M20 108 L55 108 L65 88 L88 88 L98 68 L124 68 L136 46 L156 46 L168 24 L180 10 L192 24 L204 46 L224 46 L236 68 L262 68 L272 88 L295 88 L305 108 L340 108"
        stroke={color}
        strokeWidth="1.8"
        fill={accentColor}
        fillOpacity="0.12"
      />
      {/* Central shrine arch */}
      <path d="M164 108 L164 78 Q180 62 196 78 L196 108" stroke={color} strokeWidth="1.4" opacity="0.7" />
      {/* Hanging bells */}
      <line x1="88" y1="0" x2="88" y2="24" stroke={accentColor} strokeWidth="1" opacity="0.75" />
      <circle cx="88" cy="28" r="4" fill={accentColor} opacity="0.8" />
      <line x1="272" y1="0" x2="272" y2="24" stroke={accentColor} strokeWidth="1" opacity="0.75" />
      <circle cx="272" cy="28" r="4" fill={accentColor} opacity="0.8" />
      {/* Kalash */}
      <circle cx="180" cy="8" r="3.5" fill={accentColor} />
    </svg>
  );
}

export function PalaceSkylineSvg({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <svg viewBox="0 0 360 72" fill="none" className="w-full" aria-hidden="true">
      <path
        d="M0 70 L32 70 L32 48 C32 38 42 36 46 30 C50 36 60 38 60 48 L60 70 L88 70 L88 52 C88 46 96 42 104 42 C112 42 120 46 120 52 L120 70 L144 70 L144 38 C144 26 164 22 180 8 C196 22 216 26 216 38 L216 70 L240 70 L240 52 C240 46 248 42 256 42 C264 42 272 46 272 52 L272 70 L300 70 L300 48 C300 38 310 36 314 30 C318 36 328 38 328 48 L328 70 L360 70"
        fill={color}
        fillOpacity="0.2"
        stroke={accentColor}
        strokeWidth="1.2"
      />
      <circle cx="180" cy="6" r="2.5" fill={accentColor} />
    </svg>
  );
}

export function CoupleSilhouetteSvg({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <svg viewBox="0 0 220 175" fill="none" className="h-full w-full" aria-hidden="true">
      {/* Arch & sun/moon halo */}
      <circle cx="110" cy="78" r="56" fill={accentColor} opacity="0.28" />
      <path d="M36 168 L36 92 A74 74 0 0 1 184 92 L184 168" stroke={color} strokeWidth="1.4" opacity="0.45" />
      {/* Groom silhouette */}
      <g fill={color} opacity="0.88">
        <circle cx="88" cy="74" r="11" />
        <path d="M68 166 C66 132 70 98 88 92 C102 96 108 118 108 166 Z" />
      </g>
      {/* Bride silhouette */}
      <g fill={color} opacity="0.82">
        <circle cx="126" cy="80" r="10" />
        <path d="M110 166 C110 128 116 98 128 95 C146 98 158 134 162 166 Z" />
        <path d="M132 73 C140 72 146 78 144 85 C138 84 134 80 132 73Z" />
      </g>
      {/* Joined hands heart sparkle */}
      <circle cx="109" cy="116" r="3" fill={accentColor} />
    </svg>
  );
}

export function SunsetHorizonSvg({ color, accentColor }: { color: string; accentColor: string }) {
  return (
    <svg viewBox="0 0 420 165" fill="none" className="w-full" aria-hidden="true">
      <circle cx="210" cy="90" r="52" fill={accentColor} opacity="0.65" />
      <circle cx="210" cy="90" r="70" fill={accentColor} opacity="0.2" />
      {/* Distant birds */}
      <path d="M148 42 Q154 36 160 42 Q166 36 172 42" stroke={color} strokeWidth="1.2" opacity="0.55" />
      <path d="M250 32 Q254 28 258 32 Q262 28 266 32" stroke={color} strokeWidth="1" opacity="0.45" />
      {/* Layered hills */}
      <path d="M0 120 Q110 78 210 108 T420 100 L420 165 L0 165 Z" fill={color} opacity="0.28" />
      <path d="M0 138 Q130 102 250 130 T420 118 L420 165 L0 165 Z" fill={color} opacity="0.48" />
      <path d="M0 152 Q160 132 300 148 T420 142 L420 165 L0 165 Z" fill={color} opacity="0.72" />
    </svg>
  );
}

export function PassportEmblemSvg({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className="h-20 w-20" aria-hidden="true">
      <circle cx="48" cy="48" r="38" stroke={color} strokeWidth="1.6" opacity="0.88" />
      <circle cx="48" cy="48" r="32" stroke={color} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.65" />
      <ellipse cx="48" cy="48" rx="18" ry="32" stroke={color} strokeWidth="1.1" opacity="0.75" />
      <line x1="16" y1="48" x2="80" y2="48" stroke={color} strokeWidth="1.1" opacity="0.75" />
      <line x1="20" y1="34" x2="76" y2="34" stroke={color} strokeWidth="0.9" opacity="0.6" />
      <line x1="20" y1="62" x2="76" y2="62" stroke={color} strokeWidth="0.9" opacity="0.6" />
      <path d="M48 6 L51 14 L45 14 Z" fill={color} />
    </svg>
  );
}

export function LaurelSvg({ color, side }: { color: string; side: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 40 70"
      fill="none"
      className="h-14 w-8"
      style={side === 'right' ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <path d="M32 64 C14 54 10 24 26 8" stroke={color} strokeWidth="1.2" opacity="0.82" />
      {[14, 24, 34, 44, 54].map((y, idx) => (
        <ellipse
          key={y}
          cx={18 + (idx % 2) * 3}
          cy={y}
          rx="6"
          ry="2.6"
          transform={`rotate(${-35 + idx * 8} ${18 + (idx % 2) * 3} ${y})`}
          fill={color}
          opacity="0.75"
        />
      ))}
    </svg>
  );
}
