'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ENVELOPE_SCENES,
  EnvelopeDesignConfig,
  formatEventDate,
  InnerLiningStyle,
  InvitationMaterialFinish,
  SceneMoodTint,
} from '@utsavly/shared';
import { MailOpen, Sparkles } from 'lucide-react';
import { useInvitationMusic } from '@/components/guest/BackgroundMusicProvider';
import { DecorativeStickerGraphic, SacredDeityEmblem } from './HinduMotifs';

export type EnvelopeSelectablePart =
  | 'surface'
  | 'flap'
  | 'back'
  | 'deity'
  | 'couple'
  | 'date'
  | 'family'
  | 'waxSeal'
  | 'ribbon';

export function getMaterialFinishOverlayStyle(
  finish: InvitationMaterialFinish,
  baseColor: string,
): React.CSSProperties {
  switch (finish) {
    case 'velvet':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.16), transparent 52%), radial-gradient(circle at 82% 85%, rgba(0,0,0,0.34), transparent 62%), linear-gradient(125deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.14) 100%)',
      };
    case 'silk':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1.5px, transparent 1.5px, transparent 7px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.045) 0px, rgba(0,0,0,0.045) 1.5px, transparent 1.5px, transparent 9px), radial-gradient(circle at 30% 25%, rgba(255,255,255,0.18), transparent 58%)',
      };
    case 'lacquer':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'linear-gradient(126deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.34) 22%, rgba(255,255,255,0.04) 36%, rgba(0,0,0,0.18) 76%, rgba(255,255,255,0.14) 100%)',
      };
    case 'wooden':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'repeating-linear-gradient(92deg, rgba(20,10,4,0.22) 0px, rgba(20,10,4,0.22) 2px, transparent 2px, transparent 14px), repeating-linear-gradient(88deg, rgba(255,210,160,0.09) 0px, rgba(255,210,160,0.09) 3px, transparent 3px, transparent 19px)',
      };
    case 'metallic-foil':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'linear-gradient(135deg, rgba(255,255,255,0.26) 0%, rgba(255,245,210,0.04) 40%, rgba(255,255,255,0.26) 62%, rgba(0,0,0,0.15) 100%)',
      };
    case 'embossed':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'radial-gradient(rgba(0,0,0,0.07) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.16) 1px, transparent 0)',
        backgroundSize: '14px 14px',
        backgroundPosition: '0 0, 7px 7px',
      };
    case 'textured-paper':
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'radial-gradient(rgba(120,95,60,0.09) 0.85px, transparent 0), radial-gradient(rgba(255,255,255,0.28) 0.85px, transparent 0)',
        backgroundSize: '16px 16px',
        backgroundPosition: '0 0, 8px 8px',
      };
    default:
      return {
        backgroundColor: baseColor,
        backgroundImage:
          'linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.12) 100%)',
      };
  }
}

function getInnerLiningStyle(
  lining: InnerLiningStyle | undefined,
  accentColor: string,
  backColor: string,
): React.CSSProperties {
  switch (lining) {
    case 'crimson-velvet':
      return {
        backgroundColor: '#5C1124',
        backgroundImage:
          'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.12), transparent 55%), radial-gradient(circle at 80% 80%, rgba(0,0,0,0.35), transparent 60%)',
      };
    case 'floral-botanical':
      return {
        backgroundColor: '#F7ECE9',
        backgroundImage: `radial-gradient(${accentColor}28 1.5px, transparent 1.5px)`,
        backgroundSize: '16px 16px',
      };
    case 'midnight-foil':
      return {
        backgroundColor: '#131A29',
        backgroundImage: `repeating-linear-gradient(45deg, ${accentColor}1f 0px, ${accentColor}1f 1px, transparent 1px, transparent 14px)`,
      };
    case 'ivory-silk':
      return {
        backgroundColor: '#FAF3E6',
        backgroundImage:
          'repeating-linear-gradient(135deg, rgba(180,145,80,0.07) 0px, rgba(180,145,80,0.07) 2px, transparent 2px, transparent 10px)',
      };
    case 'gold-leaf':
    default:
      return {
        backgroundColor: '#EAD7AD',
        backgroundImage: `linear-gradient(135deg, ${accentColor}66 0%, #F7E8C5 45%, ${accentColor}44 100%), radial-gradient(circle at 50% 35%, rgba(255,255,255,0.45), ${backColor}12 70%)`,
      };
  }
}

function getMoodTintOverlay(tint?: SceneMoodTint): string {
  switch (tint) {
    case 'warm-gold':
      return 'linear-gradient(180deg, rgba(214,150,48,0.16) 0%, rgba(90,48,12,0.18) 100%)';
    case 'candlelight':
      return 'radial-gradient(circle at 50% 45%, rgba(245,176,82,0.18) 0%, rgba(36,14,12,0.46) 100%)';
    case 'moonlit-indigo':
      return 'linear-gradient(180deg, rgba(22,34,64,0.34) 0%, rgba(12,16,28,0.42) 100%)';
    case 'ivory-soft':
      return 'linear-gradient(180deg, rgba(255,250,242,0.20) 0%, rgba(240,228,208,0.14) 100%)';
    default:
      return 'none';
  }
}

export function SceneBackdropLayer({
  scene,
  fallbackColor = '#2a1d19',
}: {
  scene: EnvelopeDesignConfig['scene'];
  fallbackColor?: string;
}) {
  const preset = ENVELOPE_SCENES.find((s) => s.id === scene.sceneId);
  const bgUrl =
    scene.sceneId === 'custom'
      ? scene.customImageUrl
      : scene.customImageUrl || preset?.imageUrl || '';
  const blur = scene.blurPx ?? 0;
  const moodOverlay = getMoodTintOverlay(scene.moodTint);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ backgroundColor: fallbackColor }}
    >
      {bgUrl && (
        <div
          className="h-full w-full bg-cover bg-no-repeat transition-all duration-300"
          style={{
            backgroundImage: `url("${bgUrl}")`,
            backgroundPosition: `${scene.posX}% ${scene.posY}%`,
            transform: `scale(${blur > 0 ? Math.max(scene.scale, 1.04) : scene.scale})`,
            filter: `brightness(${scene.brightness}%)${blur > 0 ? ` blur(${blur}px)` : ''}`,
          }}
        />
      )}
      {moodOverlay !== 'none' && (
        <div className="absolute inset-0" style={{ background: moodOverlay }} />
      )}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, transparent 28%, rgba(10,6,6,${(scene.vignetteOpacity || 22) / 100}) 100%)`,
        }}
      />
    </div>
  );
}

function ObjectBorderDecoration({
  pattern,
  borderColor,
  accentColor,
}: {
  pattern: EnvelopeDesignConfig['borderPattern'];
  borderColor: string;
  accentColor: string;
}) {
  if (pattern === 'none') return null;

  return (
    <div className="pointer-events-none absolute inset-2.5 z-10 rounded-xl">
      {/* Primary perimeter line */}
      <div
        className="h-full w-full rounded-xl"
        style={{
          border:
            pattern === 'jaali-lattice' || pattern === 'rajasthani-jharokha'
              ? `2px solid ${borderColor}`
              : pattern === 'geometric-clean'
                ? `1.25px solid ${borderColor}`
                : `1.5px solid ${borderColor}`,
        }}
      />

      {/* Secondary inner border */}
      {pattern !== 'geometric-clean' && (
        <div
          className="absolute inset-1.5 rounded-lg opacity-80"
          style={{
            border:
              pattern === 'temple-arch' || pattern === 'jaali-lattice'
                ? `1px dashed ${borderColor}`
                : `1px solid ${borderColor}`,
          }}
        />
      )}

      {/* Gold Filigree: ornate SVG scroll corners */}
      {pattern === 'gold-filigree' && (
        <>
          {[
            'left-1 top-1',
            'right-1 top-1 -scale-x-100',
            'left-1 bottom-1 -scale-y-100',
            'right-1 bottom-1 -scale-x-100 -scale-y-100',
          ].map((pos, idx) => (
            <svg
              key={idx}
              className={`absolute ${pos} opacity-90`}
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
            >
              <path
                d="M3 22V7C3 4.8 4.8 3 7 3H22M7 15C7 9.5 9.5 7 15 7M3 10C6.5 10 10 6.5 10 3"
                stroke={accentColor}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="9.5" cy="9.5" r="1.5" fill={accentColor} />
            </svg>
          ))}
        </>
      )}

      {/* Rajasthani Jharokha: scalloped top arch crest */}
      {pattern === 'rajasthani-jharokha' && (
        <svg
          className="absolute left-1/2 top-0 -translate-x-1/2 opacity-90"
          width="150"
          height="24"
          viewBox="0 0 150 24"
          fill="none"
        >
          <path
            d="M6 4C22 4 32 16 48 14C60 12 67 4 75 4C83 4 90 12 102 14C118 16 128 4 144 4"
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <circle cx="75" cy="10" r="2.2" fill={accentColor} />
        </svg>
      )}

      {/* Temple Arch: sacred gopuram crown & lotus pediment */}
      {pattern === 'temple-arch' && (
        <svg
          className="absolute left-1/2 top-1 -translate-x-1/2 opacity-85"
          width="120"
          height="18"
          viewBox="0 0 120 18"
          fill="none"
        >
          <path
            d="M10 14L35 14L60 3L85 14L110 14"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="60" cy="10" r="2" fill={accentColor} />
        </svg>
      )}

      {/* Jaali Lattice: diamond pierced lattice top & bottom bands */}
      {pattern === 'jaali-lattice' && (
        <>
          <div
            className="absolute inset-x-4 top-2 h-2.5 rounded-full opacity-70"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${accentColor} 0px, ${accentColor} 2px, transparent 2px, transparent 8px), repeating-linear-gradient(-45deg, ${accentColor} 0px, ${accentColor} 2px, transparent 2px, transparent 8px)`,
            }}
          />
          <div
            className="absolute inset-x-4 bottom-2 h-2.5 rounded-full opacity-70"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${accentColor} 0px, ${accentColor} 2px, transparent 2px, transparent 8px), repeating-linear-gradient(-45deg, ${accentColor} 0px, ${accentColor} 2px, transparent 2px, transparent 8px)`,
            }}
          />
        </>
      )}

      {/* Geometric Clean: crisp L corner miters */}
      {pattern === 'geometric-clean' && (
        <>
          <span className="absolute left-1 top-1 h-3 w-3 border-l-2 border-t-2" style={{ borderColor: accentColor }} />
          <span className="absolute right-1 top-1 h-3 w-3 border-r-2 border-t-2" style={{ borderColor: accentColor }} />
          <span className="absolute bottom-1 left-1 h-3 w-3 border-b-2 border-l-2" style={{ borderColor: accentColor }} />
          <span className="absolute bottom-1 right-1 h-3 w-3 border-b-2 border-r-2" style={{ borderColor: accentColor }} />
        </>
      )}

      {/* Floral Vine or Lotus Frame corners */}
      {(pattern === 'floral-vine' || pattern === 'lotus-frame') && (
        <>
          <div className="absolute -left-1 -top-1 opacity-90">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={accentColor}
              size={22}
            />
          </div>
          <div className="absolute -right-1 -top-1 opacity-90">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={accentColor}
              size={22}
            />
          </div>
          <div className="absolute -bottom-1 -left-1 opacity-90">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={accentColor}
              size={22}
            />
          </div>
          <div className="absolute -bottom-1 -right-1 opacity-90">
            <DecorativeStickerGraphic
              elementKey={pattern === 'lotus-frame' ? 'lotus' : 'marigold'}
              color={accentColor}
              size={22}
            />
          </div>
        </>
      )}
    </div>
  );
}

function EmbellishmentOverlay({
  styleType,
  accentColor,
}: {
  styleType: EnvelopeDesignConfig['embellishmentStyle'];
  accentColor: string;
}) {
  if (!styleType || styleType === 'none') return null;

  if (styleType === 'mandala-medallion') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center opacity-[0.14]"
      >
        <DecorativeStickerGraphic elementKey="mandala" color={accentColor} size={270} />
      </div>
    );
  }

  if (styleType === 'gold-foil-lines') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-7 top-1/2 z-[5] -translate-y-1/2 border-y opacity-35"
        style={{ borderColor: accentColor, height: '64%' }}
      />
    );
  }

  if (styleType === 'jaali-arch') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 z-[6] h-[calc(100%-24px)] w-[calc(100%-24px)] opacity-45"
        viewBox="0 0 360 280"
        preserveAspectRatio="none"
        fill="none"
      >
        {/* Scalloped Mughal Jharokha Arch framing interior */}
        <path
          d="M18 265V95C18 55 46 38 78 36C112 34 148 16 180 12C212 16 248 34 282 36C314 38 342 55 342 95V265"
          stroke={accentColor}
          strokeWidth="1.5"
        />
        <path
          d="M28 258V100C28 66 52 48 84 46C116 44 152 26 180 22C208 26 244 44 276 46C308 48 332 66 332 100V258"
          stroke={accentColor}
          strokeWidth="0.9"
          strokeDasharray="4 4"
        />
      </svg>
    );
  }

  if (styleType === 'floral-garland') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6]">
        <svg className="mx-auto mt-2.5 w-[78%] opacity-75" viewBox="0 0 280 34" fill="none">
          <path
            d="M10 6C60 28 220 28 270 6"
            stroke={accentColor}
            strokeWidth="1.3"
            strokeDasharray="3 3"
          />
          {[32, 74, 140, 206, 248].map((cx, i) => (
            <g key={i}>
              <circle cx={cx} cy={i === 2 ? 22 : i === 1 || i === 3 ? 20 : 14} r="5.5" fill={accentColor} fillOpacity="0.28" stroke={accentColor} strokeWidth="1" />
              <circle cx={cx} cy={i === 2 ? 22 : i === 1 || i === 3 ? 20 : 14} r="2" fill={accentColor} />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // corner-florals
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6]">
      <div className="absolute left-3.5 top-3.5 opacity-75">
        <DecorativeStickerGraphic elementKey="jasmine" color={accentColor} size={32} />
      </div>
      <div className="absolute right-3.5 top-3.5 opacity-75">
        <DecorativeStickerGraphic elementKey="jasmine" color={accentColor} size={32} />
      </div>
      <div className="absolute bottom-3.5 left-3.5 opacity-60">
        <DecorativeStickerGraphic elementKey="lotus" color={accentColor} size={28} />
      </div>
      <div className="absolute bottom-3.5 right-3.5 opacity-60">
        <DecorativeStickerGraphic elementKey="lotus" color={accentColor} size={28} />
      </div>
    </div>
  );
}

function SubtypeCraftDetails({
  envelope,
}: {
  envelope: EnvelopeDesignConfig;
}) {
  const { objectCategory, objectSubtype, accentColor, borderColor } = envelope;

  if (objectCategory === 'envelope') {
    if (objectSubtype === 'floral-envelope') {
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[7]">
          <div className="absolute left-5 top-14 opacity-60">
            <DecorativeStickerGraphic elementKey="marigold" color={accentColor} size={20} />
          </div>
          <div className="absolute right-5 top-14 opacity-60">
            <DecorativeStickerGraphic elementKey="marigold" color={accentColor} size={20} />
          </div>
        </div>
      );
    }
    if (objectSubtype === 'folded-paper') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 top-24 z-[4] opacity-25"
          style={{
            borderTop: `1px solid ${borderColor}`,
            background: `linear-gradient(155deg, transparent 49.5%, ${borderColor} 50%, transparent 50.5%), linear-gradient(205deg, transparent 49.5%, ${borderColor} 50%, transparent 50.5%)`,
          }}
        />
      );
    }
    if (objectSubtype === 'traditional-indian') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-3 top-14 z-[4] rounded-t-[110px] rounded-b-lg border opacity-30"
          style={{ borderColor: accentColor }}
        />
      );
    }
    if (objectSubtype === 'textured-premium') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-4 left-3.5 right-3.5 z-[4] border-x opacity-35"
          style={{ borderColor: accentColor }}
        />
      );
    }
  }

  if (objectCategory === 'box' || objectCategory === 'keepsake') {
    if (objectSubtype === 'royal-decorative' || objectSubtype === 'wooden-engraved' || objectCategory === 'keepsake') {
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15]">
          {/* Antique Brass L-Bracket Corner Hardware */}
          <span className="absolute left-1.5 top-1.5 h-5 w-5 rounded-tl-md border-l-[3px] border-t-[3px]" style={{ borderColor: accentColor }} />
          <span className="absolute right-1.5 top-1.5 h-5 w-5 rounded-tr-md border-r-[3px] border-t-[3px]" style={{ borderColor: accentColor }} />
          <span className="absolute bottom-1.5 left-1.5 h-5 w-5 rounded-bl-md border-b-[3px] border-l-[3px]" style={{ borderColor: accentColor }} />
          <span className="absolute bottom-1.5 right-1.5 h-5 w-5 rounded-br-md border-b-[3px] border-r-[3px]" style={{ borderColor: accentColor }} />
        </div>
      );
    }
    if (objectSubtype === 'luxury-velvet') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 z-[8] rounded-xl border border-dashed opacity-50"
          style={{ borderColor: accentColor }}
        />
      );
    }
    if (objectSubtype === 'indian-jaali') {
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-3.5 z-[9] flex justify-center gap-2 opacity-75">
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rotate-45 border"
              style={{ borderColor: accentColor }}
            />
          ))}
        </div>
      );
    }
    if (objectSubtype === 'floral-decorated') {
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[9]">
          <div className="absolute left-2.5 top-2.5 opacity-80">
            <DecorativeStickerGraphic elementKey="marigold" color={accentColor} size={26} />
          </div>
          <div className="absolute right-2.5 top-2.5 opacity-80">
            <DecorativeStickerGraphic elementKey="marigold" color={accentColor} size={26} />
          </div>
        </div>
      );
    }
  }

  if (objectCategory === 'book') {
    if (objectSubtype === 'royal-book') {
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15]">
          {[22, 42, 62, 82].map((pct) => (
            <span
              key={pct}
              className="absolute left-0 h-1.5 w-7 rounded-r-full opacity-90 shadow-xs"
              style={{ top: `${pct}%`, backgroundColor: accentColor }}
            />
          ))}
          <span className="absolute right-1.5 top-1.5 h-5 w-5 rounded-tr-lg border-r-2 border-t-2" style={{ borderColor: accentColor }} />
          <span className="absolute bottom-1.5 right-1.5 h-5 w-5 rounded-br-lg border-b-2 border-r-2" style={{ borderColor: accentColor }} />
        </div>
      );
    }
    if (objectSubtype === 'luxury-hardcover') {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 right-10 z-[5] h-7 w-4 rounded-b-sm shadow"
          style={{
            backgroundColor: envelope.ribbonColor,
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
          }}
        />
      );
    }
    if (objectSubtype === 'floral-hardcover') {
      return (
        <div aria-hidden="true" className="pointer-events-none absolute right-4 top-4 z-[9] opacity-80">
          <DecorativeStickerGraphic elementKey="jasmine" color={accentColor} size={28} />
        </div>
      );
    }
  }

  return null;
}

function RibbonOverlay({
  enabled,
  styleType,
  ribbonColor,
  accentColor,
  onClick,
  ringClass = '',
}: {
  enabled: boolean;
  styleType: EnvelopeDesignConfig['ribbonStyle'];
  ribbonColor: string;
  accentColor: string;
  onClick?: (e: React.MouseEvent) => void;
  ringClass?: string;
}) {
  if (!enabled || styleType === 'none') return null;

  if (styleType === 'corner-wrap') {
    return (
      <div
        onClick={onClick}
        className={`pointer-events-auto absolute -right-10 top-4 z-20 w-36 rotate-45 border-y py-1 text-center text-[8px] font-semibold uppercase tracking-[0.22em] shadow ${ringClass}`}
        style={{
          backgroundColor: ribbonColor,
          borderColor: accentColor,
          color: '#FFFDF8',
        }}
      >
        Royal Invite
      </div>
    );
  }

  if (styleType === 'satin-bow') {
    // Horizontal belly band cleanly framing the lower wax seal without crossing centered couple text!
    return (
      <div
        onClick={onClick}
        className={`pointer-events-auto absolute inset-x-0 bottom-[66px] z-10 h-5 border-y opacity-90 shadow-xs ${ringClass}`}
        style={{
          background: `linear-gradient(180deg, ${ribbonColor}ee 0%, ${ribbonColor} 50%, ${ribbonColor}cc 100%)`,
          borderColor: `${accentColor}aa`,
        }}
      >
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center">
          <span
            className="h-5 w-8 -rotate-12 rounded-full border shadow-sm"
            style={{ backgroundColor: ribbonColor, borderColor: accentColor }}
          />
          <span
            className="h-4 w-4 rounded-full border shadow"
            style={{ backgroundColor: ribbonColor, borderColor: accentColor }}
          />
          <span
            className="h-5 w-8 rotate-12 rounded-full border shadow-sm"
            style={{ backgroundColor: ribbonColor, borderColor: accentColor }}
          />
        </div>
      </div>
    );
  }

  // vertical-sash: gracefully offset along the left trim so center names remain 100% unobstructed
  return (
    <div
      onClick={onClick}
      className={`pointer-events-auto absolute inset-y-0 left-5 z-10 w-4 border-x opacity-90 shadow-sm ${ringClass}`}
      style={{
        background: `linear-gradient(90deg, ${ribbonColor}dd 0%, ${ribbonColor} 50%, ${ribbonColor}cc 100%)`,
        borderColor: `${accentColor}aa`,
      }}
    />
  );
}

function WaxSealStamp({
  styleType,
  shape = 'wax-drop',
  color,
  accentColor,
  monogram,
  className = '',
  onClick,
}: {
  styleType: EnvelopeDesignConfig['waxSeal'];
  shape?: EnvelopeDesignConfig['waxSealShape'];
  color: string;
  accentColor: string;
  monogram?: string;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}) {
  if (styleType === 'none') return null;
  const label =
    styleType === 'ganesha-crest'
      ? 'श्री'
      : styleType === 'shubh-vivah'
        ? 'शुभ'
        : styleType === 'om-seal'
          ? 'ॐ'
          : styleType === 'lotus-seal'
            ? '❀'
            : monogram || '♥';

  const shapeClass =
    shape === 'square-crest'
      ? 'rounded-xl rotate-3'
      : shape === 'scalloped-gold'
        ? 'rounded-full ring-2 ring-offset-1 ring-amber-200/60'
        : 'rounded-full';

  return (
    <div
      onClick={onClick}
      className={`inline-flex h-12 w-12 items-center justify-center border-2 shadow-lg ${shapeClass} ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${color}, #1e090c)`,
        borderColor: accentColor,
        color: accentColor,
        boxShadow: '0 6px 16px rgba(0,0,0,0.45), inset 0 1px 4px rgba(255,255,255,0.28)',
      }}
    >
      <span
        className={`text-center text-xs font-bold leading-none ${shape === 'square-crest' ? '-rotate-3' : ''}`}
        style={{ fontFamily: "'Noto Serif Devanagari', 'Cinzel', serif" }}
      >
        {label}
      </span>
    </div>
  );
}

export function LuxuryObjectPresentation({
  envelope,
  coupleNames,
  mainEventDate,
  timezone = 'Asia/Kolkata',
  side = 'front',
  isOpen = false,
  selectedPart,
  onSelectPart,
  onClickOpen,
  interactiveOpen = false,
  compact = false,
}: {
  envelope: EnvelopeDesignConfig;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  side?: 'front' | 'back';
  isOpen?: boolean;
  selectedPart?: EnvelopeSelectablePart | null;
  onSelectPart?: (part: EnvelopeSelectablePart) => void;
  onClickOpen?: () => void;
  interactiveOpen?: boolean;
  compact?: boolean;
}) {
  const formattedDate = formatEventDate(mainEventDate, timezone);
  const displayCouple = envelope.coupleNamesOverride?.trim() || coupleNames || 'Wedding Couple';
  const isDesignSelectable = Boolean(onSelectPart);

  const ringClass = (part: EnvelopeSelectablePart) =>
    isDesignSelectable && selectedPart === part
      ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-black/25 rounded-lg'
      : isDesignSelectable
        ? 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-amber-200/80 rounded-lg cursor-pointer'
        : '';

  const frontStyle = getMaterialFinishOverlayStyle(
    envelope.materialFinish,
    side === 'back' ? envelope.backColor : envelope.frontColor,
  );
  const flapStyleCss = getMaterialFinishOverlayStyle(envelope.materialFinish, envelope.flapColor);
  const liningStyle = getInnerLiningStyle(
    envelope.innerLining,
    envelope.accentColor,
    envelope.backColor,
  );

  const alignClass =
    envelope.textAlign === 'left'
      ? 'items-start text-left'
      : envelope.textAlign === 'right'
        ? 'items-end text-right'
        : 'items-center text-center';
  const justifyClass =
    envelope.textPosition === 'top'
      ? 'justify-start'
      : envelope.textPosition === 'bottom'
        ? 'justify-end'
        : 'justify-center';

  const durationMs =
    envelope.animation.openingSpeed === 'slow-ceremonial'
      ? 1100
      : envelope.animation.openingSpeed === 'brisk'
        ? 450
        : 750;

  const shadowCss =
    envelope.animation.shadowDepth === 'dramatic'
      ? '0 34px 68px rgba(0,0,0,0.68), 0 14px 26px rgba(0,0,0,0.42)'
      : '0 22px 44px rgba(0,0,0,0.48), 0 8px 16px rgba(0,0,0,0.26)';

  const isGlint = !isOpen && envelope.animation.idleMotion === 'soft-glint';
  const kickerLabel =
    envelope.kickerText !== undefined ? envelope.kickerText.trim() : 'Shubh Vivah';

  const coupleNameStyle: React.CSSProperties = {
    fontFamily: `'${envelope.headingFont}', serif`,
    fontSize: `${Math.round((compact ? 23 : 28) * envelope.fontScale)}px`,
    ...(envelope.nameFoilStyle === 'gold-shimmer'
      ? {
          color: envelope.accentColor,
          textShadow: '0 1px 10px rgba(226,184,96,0.35), 0 1px 1px rgba(0,0,0,0.35)',
        }
      : envelope.nameFoilStyle === 'embossed-press'
        ? {
            textShadow: '0 1px 0 rgba(255,255,255,0.28), 0 -1px 1px rgba(0,0,0,0.4)',
          }
        : {}),
  };

  const renderGlintSweep = () =>
    isGlint ? (
      <div
        aria-hidden="true"
        className="utsavly-foil-glint pointer-events-none absolute inset-y-0 left-0 z-10 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
    ) : null;

  const renderPersonalizationContent = () => (
    <div className={`relative z-20 flex w-full flex-1 flex-col gap-1.5 ${alignClass} ${justifyClass}`}>
      {envelope.showDeitySymbol && (
        <div
          onClick={(e) => {
            if (!onSelectPart) return;
            e.stopPropagation();
            onSelectPart('deity');
          }}
          className={`px-2 py-0.5 ${ringClass('deity')}`}
        >
          <SacredDeityEmblem
            deity={envelope.deitySymbol}
            customImageUrl={envelope.customDeityImageUrl}
            color={envelope.accentColor}
            size={compact ? 38 : 44}
          />
          {envelope.religiousHeading && (
            <p
              className="mt-1 text-[11px] font-semibold tracking-wider"
              style={{
                color: envelope.accentColor,
                fontFamily: "'Noto Serif Devanagari', serif",
              }}
            >
              {envelope.religiousHeading}
            </p>
          )}
        </div>
      )}

      {envelope.showFamilyName && envelope.familyNameText?.trim() && (
        <p
          onClick={(e) => {
            if (!onSelectPart) return;
            e.stopPropagation();
            onSelectPart('family');
          }}
          className={`px-2 py-0.5 text-[11px] font-medium tracking-wide opacity-95 ${ringClass('family')}`}
        >
          {envelope.familyNameText}
        </p>
      )}

      {envelope.showCoupleNames && (
        <div
          onClick={(e) => {
            if (!onSelectPart) return;
            e.stopPropagation();
            onSelectPart('couple');
          }}
          className={`px-3 py-0.5 ${ringClass('couple')}`}
        >
          {kickerLabel && (
            <p
              className="text-[9px] uppercase tracking-[0.26em] opacity-85"
              style={{ color: envelope.accentColor }}
            >
              {kickerLabel}
            </p>
          )}
          <h2 className="mt-0.5 font-serif font-semibold leading-tight" style={coupleNameStyle}>
            {displayCouple}
          </h2>
        </div>
      )}

      {envelope.showWeddingDate && formattedDate && (
        <p
          onClick={(e) => {
            if (!onSelectPart) return;
            e.stopPropagation();
            onSelectPart('date');
          }}
          className={`px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] ${ringClass('date')}`}
          style={{ color: envelope.accentColor }}
        >
          {formattedDate}
        </p>
      )}
    </div>
  );

  const renderOpenCardInterior = (visible: boolean) => (
    <div
      aria-hidden={!visible}
      className="pointer-events-none flex flex-col items-center justify-center rounded-xl border bg-[#FFFBF3] px-6 py-5 text-center text-[#3A1E22] shadow-xl transition-all"
      style={{
        borderColor: envelope.accentColor,
        transitionDuration: `${durationMs}ms`,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(-4px) scale(1)' : 'translateY(14px) scale(0.95)',
      }}
    >
      <span className="text-[9px] font-semibold uppercase tracking-[0.26em] text-[#8E6A30]">
        Invitation Card Inside
      </span>
      <p className="mt-1 font-serif text-lg font-semibold text-[#5C1124]">{displayCouple}</p>
      {formattedDate && <p className="mt-0.5 text-[11px] text-[#6B5744]">{formattedDate}</p>}
    </div>
  );

  // Back view across Envelope / Box / Book
  if (side === 'back') {
    return (
      <div
        className="relative mx-auto flex min-h-[300px] w-full max-w-[440px] flex-col items-center justify-between overflow-hidden rounded-2xl p-7 text-center"
        style={{
          ...frontStyle,
          color: envelope.textColor,
          boxShadow: shadowCss,
        }}
        onClick={() => onSelectPart?.('back')}
      >
        {renderGlintSweep()}
        <ObjectBorderDecoration
          pattern={envelope.borderPattern}
          borderColor={envelope.borderColor}
          accentColor={envelope.accentColor}
        />
        <EmbellishmentOverlay
          styleType={envelope.embellishmentStyle}
          accentColor={envelope.accentColor}
        />
        <div className="relative z-20 mt-6">
          <WaxSealStamp
            styleType={envelope.waxSeal}
            shape={envelope.waxSealShape}
            color={envelope.waxSealColor}
            accentColor={envelope.accentColor}
            monogram={envelope.waxSealMonogram}
            className={ringClass('waxSeal')}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart?.('waxSeal');
            }}
          />
        </div>
        <div className="relative z-20">
          <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: envelope.accentColor }}>
            Presented With Warmth
          </p>
          <p className="mt-1 font-serif text-base">{envelope.backReturnNote || 'Family & Hosts'}</p>
        </div>
      </div>
    );
  }

  // BOOK OBJECT
  if (envelope.objectCategory === 'book') {
    return (
      <div
        className="relative mx-auto w-full max-w-[390px] select-none"
        style={{ perspective: '1400px' }}
      >
        <div
          className="relative flex min-h-[395px] flex-col items-center justify-center rounded-r-2xl rounded-l-md border p-6"
          style={{
            ...liningStyle,
            borderColor: envelope.borderColor,
            boxShadow: shadowCss,
          }}
        >
          <div className="w-full max-w-[300px]">{renderOpenCardInterior(isOpen)}</div>

          {/* Front Hardcover rotating open from spine */}
          <div
            className={`absolute inset-0 flex flex-col items-center justify-between overflow-hidden rounded-r-2xl rounded-l-sm border p-6 transition-transform ease-out ${
              isOpen ? 'pointer-events-none' : ''
            }`}
            style={{
              ...frontStyle,
              color: envelope.textColor,
              borderColor: envelope.borderColor,
              transformOrigin: 'left center',
              transform: isOpen ? 'rotateY(-150deg)' : 'rotateY(0deg)',
              transitionDuration: `${durationMs}ms`,
              backfaceVisibility: 'hidden',
              boxShadow: shadowCss,
            }}
          >
            {renderGlintSweep()}
            {/* Bound Spine */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-7 border-r"
              style={{
                background:
                  'linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.18) 45%, rgba(0,0,0,0.3) 100%)',
                borderColor: `${envelope.accentColor}66`,
              }}
            />
            <ObjectBorderDecoration
              pattern={envelope.borderPattern}
              borderColor={envelope.borderColor}
              accentColor={envelope.accentColor}
            />
            <EmbellishmentOverlay
              styleType={envelope.embellishmentStyle}
              accentColor={envelope.accentColor}
            />
            <SubtypeCraftDetails envelope={envelope} />
            <RibbonOverlay
              enabled={envelope.ribbonEnabled}
              styleType={envelope.ribbonStyle}
              ribbonColor={envelope.ribbonColor}
              accentColor={envelope.accentColor}
              ringClass={ringClass('ribbon')}
              onClick={(e) => {
                if (!onSelectPart) return;
                e.stopPropagation();
                onSelectPart('ribbon');
              }}
            />
            <div className="relative z-20 flex w-full flex-1 flex-col pl-4 pt-2">
              {renderPersonalizationContent()}
            </div>
            <div className="relative z-20 flex flex-col items-center gap-2 pl-4">
              <WaxSealStamp
                styleType={envelope.waxSeal}
                shape={envelope.waxSealShape}
                color={envelope.waxSealColor}
                accentColor={envelope.accentColor}
                monogram={envelope.waxSealMonogram}
                className={ringClass('waxSeal')}
                onClick={(e) => {
                  if (!onSelectPart) return;
                  e.stopPropagation();
                  onSelectPart('waxSeal');
                }}
              />
              {interactiveOpen && (
                <OpenActionButton
                  label={envelope.tapPromptText || 'Open Wedding Book'}
                  accentColor={envelope.accentColor}
                  textColor={envelope.textColor}
                  onClick={onClickOpen}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // BOX / KEEPSAKE OBJECT
  if (envelope.objectCategory === 'box' || envelope.objectCategory === 'keepsake') {
    const isLacquer = envelope.materialFinish === 'lacquer';
    return (
      <div
        className="relative mx-auto w-full max-w-[430px] select-none"
        style={{ perspective: '1300px' }}
      >
        {/* 3D Lower Cushioned Base Tray lined with selected innerLining */}
        <div
          className="relative flex min-h-[345px] flex-col items-center justify-center rounded-2xl border-2 p-6"
          style={{
            ...liningStyle,
            borderColor: envelope.accentColor,
            boxShadow: `${shadowCss}, inset 0 0 32px rgba(0,0,0,0.42)`,
          }}
        >
          <div className="w-full max-w-[320px]">{renderOpenCardInterior(isOpen)}</div>

          {/* Lower 3D Box Rim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 inset-x-2 h-3.5 rounded-b-xl border-x border-b"
            style={{
              backgroundColor: envelope.backColor,
              borderColor: envelope.accentColor,
              filter: 'brightness(0.75)',
            }}
          />

          {/* Hinged Top Box Lid — lifts and fades cleanly out without ghosting text */}
          <div
            className={`absolute inset-0 flex flex-col items-center justify-between overflow-hidden rounded-2xl border-2 p-6 transition-all ease-out ${
              isOpen ? 'pointer-events-none' : ''
            }`}
            style={{
              ...frontStyle,
              color: envelope.textColor,
              borderColor: envelope.accentColor,
              transformOrigin: 'top center',
              transform: isOpen ? 'rotateX(82deg) translateY(-12px) scale(0.96)' : 'rotateX(0deg)',
              opacity: isOpen ? 0 : 1,
              transitionDuration: `${durationMs}ms`,
              backfaceVisibility: 'hidden',
              boxShadow: isLacquer
                ? `${shadowCss}, inset 0 2px 10px rgba(255,255,255,0.42)`
                : shadowCss,
            }}
          >
            {renderGlintSweep()}
            <ObjectBorderDecoration
              pattern={envelope.borderPattern}
              borderColor={envelope.borderColor}
              accentColor={envelope.accentColor}
            />
            <EmbellishmentOverlay
              styleType={envelope.embellishmentStyle}
              accentColor={envelope.accentColor}
            />
            <SubtypeCraftDetails envelope={envelope} />
            <RibbonOverlay
              enabled={envelope.ribbonEnabled}
              styleType={envelope.ribbonStyle}
              ribbonColor={envelope.ribbonColor}
              accentColor={envelope.accentColor}
              ringClass={ringClass('ribbon')}
              onClick={(e) => {
                if (!onSelectPart) return;
                e.stopPropagation();
                onSelectPart('ribbon');
              }}
            />

            <div className="relative z-20 flex w-full flex-1 flex-col pt-1">
              {renderPersonalizationContent()}
            </div>

            <div className="relative z-20 flex flex-col items-center gap-2 pb-1">
              <WaxSealStamp
                styleType={envelope.waxSeal}
                shape={envelope.waxSealShape}
                color={envelope.waxSealColor}
                accentColor={envelope.accentColor}
                monogram={envelope.waxSealMonogram}
                className={ringClass('waxSeal')}
                onClick={(e) => {
                  if (!onSelectPart) return;
                  e.stopPropagation();
                  onSelectPart('waxSeal');
                }}
              />
              {interactiveOpen && (
                <OpenActionButton
                  label={envelope.tapPromptText || 'Open Keepsake Box'}
                  accentColor={envelope.accentColor}
                  textColor={envelope.textColor}
                  onClick={onClickOpen}
                />
              )}
            </div>

            {/* Brass box front clasp */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-1/2 h-2.5 w-14 -translate-x-1/2 rounded-t-md shadow"
              style={{ backgroundColor: envelope.accentColor }}
            />
          </div>
        </div>
      </div>
    );
  }

  // SCROLL OBJECT
  if (envelope.objectCategory === 'scroll') {
    return (
      <div className="relative mx-auto w-full max-w-[390px] select-none py-4">
        {/* Top Scroll Finial Rod + Tassels */}
        <div
          className="relative z-20 mx-auto flex h-6 w-full items-center justify-between rounded-full px-1 shadow-md"
          style={{
            background: `linear-gradient(180deg, ${envelope.accentColor} 0%, #7d5721 100%)`,
          }}
        >
          <span className="h-8 w-5 rounded-full border bg-[#5b3b12]" style={{ borderColor: envelope.accentColor }} />
          <span className="h-8 w-5 rounded-full border bg-[#5b3b12]" style={{ borderColor: envelope.accentColor }} />
        </div>

        {/* Unrolling Parchment / Silk Body */}
        <div
          className="relative mx-auto flex w-[89%] flex-col items-center justify-between overflow-hidden px-6 py-7 transition-all ease-out"
          style={{
            ...frontStyle,
            color: envelope.textColor,
            minHeight: isOpen ? '365px' : '265px',
            transitionDuration: `${durationMs}ms`,
            boxShadow: shadowCss,
          }}
        >
          {renderGlintSweep()}
          <ObjectBorderDecoration
            pattern={envelope.borderPattern}
            borderColor={envelope.borderColor}
            accentColor={envelope.accentColor}
          />
          <EmbellishmentOverlay
            styleType={envelope.embellishmentStyle}
            accentColor={envelope.accentColor}
          />
          {renderPersonalizationContent()}
          {isOpen ? (
            <div className="relative z-20 mt-4 w-full">{renderOpenCardInterior(true)}</div>
          ) : (
            <div className="relative z-20 mt-4 flex flex-col items-center gap-2">
              <WaxSealStamp
                styleType={envelope.waxSeal}
                shape={envelope.waxSealShape}
                color={envelope.waxSealColor}
                accentColor={envelope.accentColor}
                monogram={envelope.waxSealMonogram}
              />
              {interactiveOpen && (
                <OpenActionButton
                  label={envelope.tapPromptText || 'Unroll Wedding Scroll'}
                  accentColor={envelope.accentColor}
                  textColor={envelope.textColor}
                  onClick={onClickOpen}
                />
              )}
            </div>
          )}
        </div>

        {/* Bottom Scroll Finial Rod */}
        <div
          className="relative z-20 mx-auto flex h-6 w-full items-center justify-between rounded-full px-1 shadow-md"
          style={{
            background: `linear-gradient(180deg, ${envelope.accentColor} 0%, #7d5721 100%)`,
          }}
        >
          <span className="h-8 w-5 rounded-full border bg-[#5b3b12]" style={{ borderColor: envelope.accentColor }} />
          <span className="h-8 w-5 rounded-full border bg-[#5b3b12]" style={{ borderColor: envelope.accentColor }} />
        </div>
      </div>
    );
  }

  // GATE-FOLD / MULTI-FOLD INVITATION
  if (envelope.objectCategory === 'folded') {
    return (
      <div
        className="relative mx-auto w-full max-w-[440px] select-none"
        style={{ perspective: '1200px' }}
      >
        <div
          className="relative flex min-h-[345px] flex-col items-center justify-center overflow-hidden rounded-2xl border p-6"
          style={{
            ...liningStyle,
            borderColor: envelope.borderColor,
            boxShadow: shadowCss,
          }}
        >
          <div className="w-full max-w-[320px]">{renderOpenCardInterior(isOpen)}</div>

          {/* Left Gate Door */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/2 border-r transition-transform ease-out"
            style={{
              ...frontStyle,
              borderColor: envelope.accentColor,
              transformOrigin: 'left center',
              transform: isOpen ? 'rotateY(-135deg)' : 'rotateY(0deg)',
              backfaceVisibility: 'hidden',
              transitionDuration: `${durationMs}ms`,
            }}
          />
          {/* Right Gate Door */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-1/2 border-l transition-transform ease-out"
            style={{
              ...frontStyle,
              borderColor: envelope.accentColor,
              transformOrigin: 'right center',
              transform: isOpen ? 'rotateY(135deg)' : 'rotateY(0deg)',
              backfaceVisibility: 'hidden',
              transitionDuration: `${durationMs}ms`,
            }}
          />

          {!isOpen && (
            <div
              className="relative z-20 flex w-full flex-1 flex-col items-center justify-between p-4"
              style={{ color: envelope.textColor }}
            >
              <ObjectBorderDecoration
                pattern={envelope.borderPattern}
                borderColor={envelope.borderColor}
                accentColor={envelope.accentColor}
              />
              <EmbellishmentOverlay
                styleType={envelope.embellishmentStyle}
                accentColor={envelope.accentColor}
              />
              {renderPersonalizationContent()}
              <div className="mt-3 flex flex-col items-center gap-2">
                <WaxSealStamp
                  styleType={envelope.waxSeal}
                  shape={envelope.waxSealShape}
                  color={envelope.waxSealColor}
                  accentColor={envelope.accentColor}
                  monogram={envelope.waxSealMonogram}
                />
                {interactiveOpen && (
                  <OpenActionButton
                    label={envelope.tapPromptText || 'Unfold Invitation'}
                    accentColor={envelope.accentColor}
                    textColor={envelope.textColor}
                    onClick={onClickOpen}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // DEFAULT: ENVELOPE (Wax-Sealed, Folded Paper, Floral, Traditional Indian, Textured Premium)
  const flapClip =
    envelope.flapStyle === 'curved-mughal'
      ? 'ellipse(66% 90% at 50% 0%)'
      : envelope.flapStyle === 'classic-scallop'
        ? 'polygon(0 0, 100% 0, 100% 54%, 50% 94%, 0 54%)'
        : envelope.flapStyle === 'straight-minimal'
          ? 'polygon(0 0, 100% 0, 100% 62%, 0 62%)'
          : 'polygon(0 0, 100% 0, 50% 96%)';

  const sealOnFlapTip = envelope.waxSealPlacement === 'flap-tip';

  return (
    <div
      className="relative mx-auto w-full max-w-[450px] select-none overflow-hidden rounded-2xl transition-all"
      style={{
        ...frontStyle,
        color: envelope.textColor,
        fontFamily: `'${envelope.bodyFont}', sans-serif`,
        minHeight: compact ? '325px' : '360px',
        boxShadow: shadowCss,
      }}
      onClick={(e) => {
        if (onSelectPart && e.target === e.currentTarget) {
          onSelectPart('surface');
        }
      }}
    >
      {renderGlintSweep()}
      <ObjectBorderDecoration
        pattern={envelope.borderPattern}
        borderColor={envelope.borderColor}
        accentColor={envelope.accentColor}
      />
      <EmbellishmentOverlay
        styleType={envelope.embellishmentStyle}
        accentColor={envelope.accentColor}
      />
      <SubtypeCraftDetails envelope={envelope} />

      <RibbonOverlay
        enabled={envelope.ribbonEnabled}
        styleType={envelope.ribbonStyle}
        ribbonColor={envelope.ribbonColor}
        accentColor={envelope.accentColor}
        ringClass={ringClass('ribbon')}
        onClick={(e) => {
          if (!onSelectPart) return;
          e.stopPropagation();
          onSelectPart('ribbon');
        }}
      />

      {/* Inner Envelope Liner peeking cleanly at top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[8] h-16 transition-opacity"
        style={{
          ...liningStyle,
          opacity: isOpen ? 0.95 : 0.16,
          transitionDuration: `${durationMs}ms`,
        }}
      />

      {/* Hinged 3D Top Envelope Flap */}
      <div
        aria-hidden={!isDesignSelectable}
        onClick={(e) => {
          if (!onSelectPart) return;
          e.stopPropagation();
          onSelectPart('flap');
        }}
        className={`pointer-events-auto absolute inset-x-0 top-0 z-10 h-[86px] transition-all ease-out ${ringClass('flap')}`}
        style={{
          ...flapStyleCss,
          clipPath: flapClip,
          transformOrigin: 'top center',
          transform: isOpen
            ? 'perspective(900px) rotateX(165deg) translateY(-10px)'
            : 'perspective(900px) rotateX(0deg)',
          opacity: isOpen ? 0.18 : 0.98,
          transitionDuration: `${durationMs}ms`,
          boxShadow: '0 8px 22px rgba(0,0,0,0.32)',
        }}
      />

      {/* Wax Seal anchored at flap tip if selected */}
      {sealOnFlapTip && !isOpen && (
        <div className="pointer-events-auto absolute left-1/2 top-[60px] z-30 -translate-x-1/2">
          <WaxSealStamp
            styleType={envelope.waxSeal}
            shape={envelope.waxSealShape}
            color={envelope.waxSealColor}
            accentColor={envelope.accentColor}
            monogram={envelope.waxSealMonogram}
            className={ringClass('waxSeal')}
            onClick={(e) => {
              if (!onSelectPart) return;
              e.stopPropagation();
              onSelectPart('waxSeal');
            }}
          />
        </div>
      )}

      {/* Inner Invitation Card Sliding Out on Open cleanly centered without displacing layout */}
      <div
        className={`absolute inset-x-0 top-1/2 z-30 mx-auto w-[84%] -translate-y-1/2 transition-all ease-out ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        style={{ transitionDuration: `${durationMs}ms` }}
      >
        {renderOpenCardInterior(isOpen)}
      </div>

      {/* Envelope Face Content (smoothly dims during card emergence) */}
      <div
        className={`relative z-20 flex min-h-[360px] flex-col items-center justify-between px-6 pb-6 pt-[76px] transition-opacity ease-out ${
          isOpen ? 'pointer-events-none opacity-10' : 'opacity-100'
        }`}
        style={{ transitionDuration: `${durationMs}ms` }}
      >
        {renderPersonalizationContent()}

        <div className="mt-4 mb-1 flex flex-col items-center gap-2.5">
          {!sealOnFlapTip && (
            <WaxSealStamp
              styleType={envelope.waxSeal}
              shape={envelope.waxSealShape}
              color={envelope.waxSealColor}
              accentColor={envelope.accentColor}
              monogram={envelope.waxSealMonogram}
              className={ringClass('waxSeal')}
              onClick={(e) => {
                if (!onSelectPart) return;
                e.stopPropagation();
                onSelectPart('waxSeal');
              }}
            />
          )}
          {interactiveOpen && (
            <OpenActionButton
              label={envelope.tapPromptText || 'Tap to Open Your Wedding Invitation'}
              accentColor={envelope.accentColor}
              textColor={envelope.textColor}
              onClick={onClickOpen}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function OpenActionButton({
  label,
  accentColor,
  textColor,
  onClick,
}: {
  label: string;
  accentColor: string;
  textColor: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="mt-1 inline-flex min-h-[42px] max-w-full items-center justify-center gap-2 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] shadow-md transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-200 sm:px-5 sm:text-xs sm:tracking-[0.18em]"
      style={{
        borderColor: accentColor,
        backgroundColor: 'rgba(18, 12, 12, 0.68)',
        color: '#FFFDF8',
      }}
    >
      <MailOpen className="h-3.5 w-3.5" style={{ color: accentColor || textColor }} />
      {label}
    </button>
  );
}

const STUDIO_PETALS = [
  { left: '10%', delay: '0s', color: '#E8A838' },
  { left: '28%', delay: '2.2s', color: '#E69A9A' },
  { left: '54%', delay: '4.1s', color: '#F3CF7A' },
  { left: '78%', delay: '1.5s', color: '#E69A9A' },
  { left: '91%', delay: '3.4s', color: '#E8A838' },
];

export function LuxurySceneStage({
  envelope,
  coupleNames,
  mainEventDate,
  timezone = 'Asia/Kolkata',
  side = 'front',
  isOpen = false,
  selectedPart,
  onSelectPart,
  onClickOpen,
  interactiveOpen = false,
  compact = false,
  householdName,
  fullScreenHeight = false,
}: {
  envelope: EnvelopeDesignConfig;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  side?: 'front' | 'back';
  isOpen?: boolean;
  selectedPart?: EnvelopeSelectablePart | null;
  onSelectPart?: (part: EnvelopeSelectablePart) => void;
  onClickOpen?: () => void;
  interactiveOpen?: boolean;
  compact?: boolean;
  householdName?: string;
  fullScreenHeight?: boolean;
}) {
  // Ambient warm backlight aura for gentle idle motion without shifting interactive button hitboxes
  const showAmbientGlow = !isOpen && envelope.animation.idleMotion === 'gentle-float';

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden px-4 py-8 sm:px-8 ${
        fullScreenHeight ? 'min-h-screen' : 'min-h-[490px] rounded-2xl'
      }`}
    >
      <SceneBackdropLayer scene={envelope.scene} fallbackColor={envelope.backColor} />

      {showAmbientGlow && (
        <div
          aria-hidden="true"
          className="utsavly-glow pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        >
          <div
            className="h-72 w-96 rounded-full blur-3xl opacity-35"
            style={{ backgroundColor: envelope.accentColor }}
          />
        </div>
      )}

      {envelope.animation.petalEffect && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {STUDIO_PETALS.map((p, idx) => (
            <span
              key={idx}
              className="utsavly-petal absolute -top-6 h-2.5 w-2.5 rounded-full opacity-60"
              style={{
                left: p.left,
                animationDelay: p.delay,
                backgroundColor: p.color,
                borderRadius: '80% 10% 80% 10%',
              }}
            />
          ))}
        </div>
      )}

      {householdName && (
        <div
          className="relative z-20 mb-5 inline-flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 rounded-full border px-4 py-1.5 text-center text-xs font-medium leading-snug tracking-wide shadow-lg backdrop-blur-sm"
          style={{
            borderColor: envelope.accentColor,
            backgroundColor: 'rgba(16, 10, 10, 0.72)',
            color: '#FFFDF8',
          }}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: envelope.accentColor }} />
          <span>
            Warmly invited: <span className="font-semibold">{householdName}</span>
          </span>
        </div>
      )}

      {/* Grounded physical stationery object */}
      <div className="relative z-20 w-full">
        <LuxuryObjectPresentation
          envelope={envelope}
          coupleNames={coupleNames}
          mainEventDate={mainEventDate}
          timezone={timezone}
          side={side}
          isOpen={isOpen}
          selectedPart={selectedPart}
          onSelectPart={onSelectPart}
          onClickOpen={onClickOpen}
          interactiveOpen={interactiveOpen}
          compact={compact}
        />
      </div>
    </div>
  );
}

export function LuxuryOpeningExperience({
  introKey,
  envelope,
  coupleNames,
  mainEventDate,
  timezone,
  householdName,
  forceOpened,
  onOpened,
}: {
  introKey: string;
  envelope: EnvelopeDesignConfig;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  householdName?: string;
  forceOpened?: boolean;
  onOpened: () => void;
}) {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'done'>(
    forceOpened ? 'done' : 'closed',
  );
  const timerRef = useRef<number | null>(null);
  const { triggerStartFromInteraction } = useInvitationMusic();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!envelope.enabled || phase === 'done') return null;

  const triggerOpen = () => {
    if (phase !== 'closed') return;
    triggerStartFromInteraction();
    setPhase('opening');
    try {
      window.sessionStorage.setItem(`utsavly_hindu_env_${introKey}`, '1');
    } catch {
      // Ignore storage failures
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const ms =
      reduced
        ? 150
        : envelope.animation.openingSpeed === 'slow-ceremonial'
          ? 1200
          : envelope.animation.openingSpeed === 'brisk'
            ? 550
            : 900;
    timerRef.current = window.setTimeout(() => {
      setPhase('done');
      onOpened();
    }, ms);
  };

  return (
    <section aria-label="Wedding Invitation Presentation" className="relative min-h-screen w-full">
      <div onClick={triggerOpen} className="cursor-pointer">
        <LuxurySceneStage
          envelope={envelope}
          coupleNames={coupleNames}
          mainEventDate={mainEventDate}
          timezone={timezone}
          side="front"
          isOpen={phase === 'opening'}
          interactiveOpen
          onClickOpen={triggerOpen}
          householdName={householdName}
          fullScreenHeight
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center">
        <button
          type="button"
          onClick={() => {
            triggerStartFromInteraction();
            setPhase('done');
            onOpened();
          }}
          className="pointer-events-auto rounded-full bg-black/60 px-4 py-1.5 text-xs font-medium tracking-wider text-amber-100 backdrop-blur-sm hover:bg-black/80"
        >
          Skip Opening Animation
        </button>
      </div>
    </section>
  );
}
