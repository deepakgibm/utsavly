'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CinematicHeroConfig,
  EnvelopeDesignConfig,
  formatEventDate,
  getDefaultCinematicHeroConfig,
  getHeroArtworkById,
  getHeroPaletteById,
  normalizeCinematicHeroConfig,
} from '@utsavly/shared';
import { Calendar, ChevronDown, Clock, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import { SacredDeityEmblem } from './HinduMotifs';
import { resolveContinuousBackdropUrl } from './InvitationContinuousBackdrop';

export interface CinematicHeroEventContext {
  title: string;
  honoreePrimaryName?: string | null;
  honoreeSecondaryName?: string | null;
  coupleOrHostNames?: string | null;
  mainEventDate?: string | null;
  startDate?: string | null;
  mainWeddingTime?: string | null;
  timezone?: string;
  primaryVenueName?: string | null;
  city?: string | null;
}

type CinemaStage =
  | 'reveal' // 0-2s: golden glow + palace reveal + camera zoom in
  | 'environment' // 2-4s: garlands, rays, motes, falling petals, foreground leaves
  | 'couple' // 4-6s: bride & groom fade + upward reveal + golden aura
  | 'details-names' // 5.6-6.2s: Ganesh + Couple names
  | 'details-intro' // 6.2-6.8s: Romantic intro line
  | 'details-date' // 6.8-7.4s: Wedding date & time
  | 'details-venue' // 7.4-8.4s: Venue + quote + CTA
  | 'settled'; // 8.4s+: Continuous gentle ambient state

const STAGE_ORDER: Record<CinemaStage, number> = {
  reveal: 1,
  environment: 2,
  couple: 3,
  'details-names': 4,
  'details-intro': 5,
  'details-date': 6,
  'details-venue': 7,
  settled: 8,
};

function splitCoupleNames(
  eventCtx: CinematicHeroEventContext,
): { first: string; second: string | null } {
  const p = eventCtx.honoreePrimaryName?.trim();
  const s = eventCtx.honoreeSecondaryName?.trim();
  if (p && s) return { first: p, second: s };
  const raw = (eventCtx.coupleOrHostNames || eventCtx.title || '').trim();
  const parts = raw
    .split(/\s+(?:&|weds|and|♡)\s+/i)
    .map((x) => x.trim())
    .filter(Boolean);
  if (parts.length >= 2) return { first: parts[0], second: parts[1] };
  return { first: raw || 'Bride & Groom', second: null };
}

function HangingGarlandLayer({
  floralTint,
  side,
  variant = 'primary',
}: {
  floralTint: string;
  side: 'left' | 'right' | 'center-left' | 'center-right';
  variant?: 'primary' | 'secondary';
}) {
  if (variant === 'secondary') {
    // Independent inner arch lotus & jasmine festoon with different sway period
    return (
      <svg
        aria-hidden="true"
        className={`utsavly-garland-sway-alt pointer-events-none absolute top-0 z-10 h-20 w-28 opacity-80 sm:h-24 sm:w-32 ${
          side === 'center-left' ? 'left-[18%]' : 'right-[18%] -scale-x-100'
        }`}
        viewBox="0 0 120 90"
        fill="none"
      >
        <path
          d="M12 0C24 32 52 54 96 64M38 0C42 28 36 52 34 76"
          stroke="#6A836A"
          strokeWidth="1.3"
          strokeOpacity="0.6"
          strokeLinecap="round"
        />
        {[
          { cx: 24, cy: 20, r: 4.5, c: '#FFFDF7' },
          { cx: 46, cy: 40, r: 5.5, c: floralTint },
          { cx: 72, cy: 56, r: 4.5, c: '#FFFDF7' },
          { cx: 36, cy: 48, r: 5, c: floralTint },
          { cx: 34, cy: 70, r: 4, c: '#FFFDF7' },
        ].map((dot, idx) => (
          <g key={idx}>
            <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={dot.c} fillOpacity="0.92" />
            <circle cx={dot.cx} cy={dot.cy} r={dot.r * 0.35} fill="#C6973F" />
          </g>
        ))}
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className={`utsavly-garland-sway pointer-events-none absolute top-0 z-10 h-28 w-36 opacity-90 sm:h-36 sm:w-44 ${
        side === 'left' ? 'left-0' : 'right-0 -scale-x-100'
      }`}
      viewBox="0 0 180 140"
      fill="none"
    >
      <path
        d="M0 10C48 16 78 52 98 92M18 0C42 36 58 64 58 118M68 0C88 26 112 42 156 44"
        stroke="#6B826B"
        strokeWidth="1.6"
        strokeOpacity="0.68"
        strokeLinecap="round"
      />
      {[
        { cx: 28, cy: 22, r: 7, c: floralTint },
        { cx: 52, cy: 36, r: 5.5, c: '#FFFDF7' },
        { cx: 74, cy: 58, r: 6.5, c: floralTint },
        { cx: 92, cy: 84, r: 4.5, c: '#FFFDF7' },
        { cx: 46, cy: 76, r: 5, c: floralTint },
        { cx: 56, cy: 106, r: 4, c: '#FFFDF7' },
        { cx: 112, cy: 30, r: 5, c: '#FFFDF7' },
        { cx: 142, cy: 40, r: 4.5, c: floralTint },
      ].map((dot, idx) => (
        <g key={idx}>
          <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={dot.c} fillOpacity="0.92" />
          <circle cx={dot.cx} cy={dot.cy} r={dot.r * 0.35} fill="#C6973F" fillOpacity="0.72" />
        </g>
      ))}
    </svg>
  );
}

function ForegroundCornerFlorals({
  floralTint,
  side,
}: {
  floralTint: string;
  side: 'left' | 'right';
}) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0 z-20 h-28 w-28 opacity-85 sm:h-36 sm:w-36 ${
        side === 'left' ? 'utsavly-breeze-left left-0' : 'utsavly-breeze-right right-0'
      }`}
      viewBox="0 0 120 120"
      fill="none"
    >
      {/* Sage leaves */}
      <path d="M4 116C18 88 38 72 64 62C46 84 32 102 14 116Z" fill="#6F8A6F" fillOpacity="0.55" />
      <path d="M0 90C24 72 48 68 72 80C46 86 24 96 4 108Z" fill="#7D987D" fillOpacity="0.48" />
      {/* Layered rose & jasmine blooms */}
      <circle cx="24" cy="96" r="11" fill={floralTint} fillOpacity="0.92" />
      <circle cx="24" cy="96" r="5" fill="#FFF7EE" fillOpacity="0.65" />
      <circle cx="44" cy="106" r="8" fill="#FFFDF7" fillOpacity="0.9" />
      <circle cx="14" cy="72" r="7" fill={floralTint} fillOpacity="0.82" />
    </svg>
  );
}

const PETAL_STREAM = [
  { left: '7%', delay: '-1.5s', dur: '10.8s', size: 9, kind: 'a' },
  { left: '16%', delay: '-4.2s', dur: '13.2s', size: 11, kind: 'b' },
  { left: '25%', delay: '-8.1s', dur: '11.4s', size: 8, kind: 'a' },
  { left: '36%', delay: '-2.8s', dur: '14.5s', size: 10, kind: 'b' },
  { left: '47%', delay: '-6.4s', dur: '10.2s', size: 12, kind: 'a' },
  { left: '56%', delay: '-9.3s', dur: '12.9s', size: 8, kind: 'b' },
  { left: '66%', delay: '-0.8s', dur: '11.8s', size: 10, kind: 'a' },
  { left: '76%', delay: '-5.5s', dur: '13.6s', size: 9, kind: 'b' },
  { left: '84%', delay: '-3.1s', dur: '10.9s', size: 11, kind: 'a' },
  { left: '93%', delay: '-7.6s', dur: '12.3s', size: 8, kind: 'b' },
];

const LIGHT_MOTES = [
  { left: '18%', top: '26%', delay: '0s', size: 5 },
  { left: '34%', top: '42%', delay: '1.4s', size: 4 },
  { left: '52%', top: '22%', delay: '2.6s', size: 6 },
  { left: '68%', top: '38%', delay: '0.8s', size: 4 },
  { left: '78%', top: '54%', delay: '3.1s', size: 5 },
  { left: '26%', top: '64%', delay: '1.9s', size: 4 },
];

const NAME_SPARKLES = [
  { tx: '-34px', ty: '-22px', delay: '0s' },
  { tx: '36px', ty: '-24px', delay: '0.06s' },
  { tx: '-48px', ty: '8px', delay: '0.1s' },
  { tx: '48px', ty: '10px', delay: '0.14s' },
  { tx: '-18px', ty: '-32px', delay: '0.08s' },
  { tx: '20px', ty: '-30px', delay: '0.12s' },
  { tx: '-26px', ty: '22px', delay: '0.16s' },
  { tx: '28px', ty: '20px', delay: '0.18s' },
];

export function CinematicRoyalHero({
  heroConfig,
  envelopeConfig,
  eventCtx,
  householdName,
  onExploreInvitation,
  compact = false,
  introKey = 'default',
  playOpeningSequence = true,
  replayNonce = 0,
}: {
  heroConfig?: Partial<CinematicHeroConfig> | null;
  envelopeConfig?: EnvelopeDesignConfig | null;
  eventCtx: CinematicHeroEventContext;
  householdName?: string;
  onExploreInvitation?: () => void;
  compact?: boolean;
  introKey?: string;
  playOpeningSequence?: boolean;
  replayNonce?: number;
}) {
  const cfg: CinematicHeroConfig = heroConfig
    ? normalizeCinematicHeroConfig(heroConfig, eventCtx)
    : getDefaultCinematicHeroConfig(eventCtx);

  const palette = getHeroPaletteById(cfg.paletteId);
  const preset = getHeroArtworkById(cfg.artworkPresetId);
  const unifiedBackdropUrl = resolveContinuousBackdropUrl(cfg, envelopeConfig);
  const hasExplicitGlobalBackdrop =
    Boolean(cfg.continuousBackdropStyle) && cfg.continuousBackdropStyle !== 'match-theme';

  const bgImageUrl =
    cfg.artworkPresetId === 'custom' && cfg.customBackgroundUrl?.trim()
      ? cfg.customBackgroundUrl.trim()
      : cfg.artworkPresetId === 'palace-architectural-empty' && hasExplicitGlobalBackdrop
        ? unifiedBackdropUrl
        : preset.imageUrl || '/images/wedding-hero/palace-peach-champagne.jpg';

  const { first, second } = splitCoupleNames(eventCtx);
  const formattedDate =
    cfg.customDateOverride?.trim() ||
    formatEventDate(eventCtx.mainEventDate || eventCtx.startDate, eventCtx.timezone || 'Asia/Kolkata');
  const weddingTime = cfg.weddingTimeOverride?.trim() || eventCtx.mainWeddingTime?.trim() || '';
  const venueName = cfg.venueNameOverride?.trim() || eventCtx.primaryVenueName?.trim() || '';
  const cityLocation = cfg.locationOverride?.trim() || eventCtx.city?.trim() || '';

  const headingColor = cfg.textColorOverride?.trim() || palette.headingColor;
  const headingFontCss =
    cfg.language === 'hi'
      ? "'Noto Serif Devanagari', 'Cormorant Garamond', serif"
      : `'${cfg.headingFont}', 'Cormorant Garamond', serif`;

  const justifyTypography =
    cfg.textPlacement === 'top'
      ? 'pt-1.5 sm:pt-3'
      : cfg.textPlacement === 'center'
        ? 'pt-8 sm:pt-10'
        : 'pt-2.5 sm:pt-4';

  const hasCustomCoupleCutout =
    cfg.coupleArtworkMode === 'custom-uploaded' && Boolean(cfg.customCoupleImageUrl?.trim());

  const [stage, setStage] = useState<CinemaStage>(() => {
    if (!playOpeningSequence) return 'settled';
    return 'reveal';
  });
  const [localReplayCount, setLocalReplayCount] = useState(0);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [nameSparkleCount, setNameSparkleCount] = useState(0);
  const [ganeshGlowActive, setGaneshGlowActive] = useState(false);
  const timersRef = useRef<number[]>([]);
  const sparkleResetRef = useRef<number | null>(null);
  const ganeshTimerRef = useRef<number | null>(null);

  // Pause background loops cleanly when tab/page is hidden for Android/iOS battery performance
  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Choreographed 0-10s 5-scene timeline (plays once per session unless replayed)
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !playOpeningSequence) {
      setStage('settled');
      return;
    }

    const storageKey = `utsavly_hero_played_${introKey}`;
    const alreadyPlayed =
      localReplayCount === 0 &&
      replayNonce === 0 &&
      typeof window !== 'undefined' &&
      (() => {
        try {
          return window.sessionStorage.getItem(storageKey) === '1';
        } catch {
          return false;
        }
      })();

    if (alreadyPlayed) {
      setStage('settled');
      return;
    }

    setStage('reveal');
    const cues: Array<[number, CinemaStage]> = [
      [1800, 'environment'],
      [3800, 'couple'],
      [5600, 'details-names'],
      [6200, 'details-intro'],
      [6800, 'details-date'],
      [7300, 'details-venue'],
      [8400, 'settled'],
    ];

    timersRef.current = cues.map(([ms, targetStage]) =>
      window.setTimeout(() => {
        setStage(targetStage);
        if (targetStage === 'settled') {
          try {
            window.sessionStorage.setItem(storageKey, '1');
          } catch {
            // Ignore storage errors
          }
        }
      }, ms),
    );

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [introKey, playOpeningSequence, replayNonce, localReplayCount]);

  useEffect(() => {
    return () => {
      if (sparkleResetRef.current !== null) window.clearTimeout(sparkleResetRef.current);
      if (ganeshTimerRef.current !== null) window.clearTimeout(ganeshTimerRef.current);
    };
  }, []);

  const triggerNameSparkle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNameSparkleCount((c) => c + 1);
  };

  const triggerGaneshGlow = (e: React.MouseEvent) => {
    e.stopPropagation();
    setGaneshGlowActive(true);
    if (ganeshTimerRef.current !== null) window.clearTimeout(ganeshTimerRef.current);
    ganeshTimerRef.current = window.setTimeout(() => setGaneshGlowActive(false), 1500);
  };

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      window.sessionStorage.removeItem(`utsavly_hero_played_${introKey}`);
    } catch {
      // Ignore storage access errors
    }
    setLocalReplayCount((c) => c + 1);
  };

  const step = STAGE_ORDER[stage];
  const scene1Active = step >= 1;
  const scene2EnvVisible = step >= 2;
  const scene3CoupleVisible = step >= 3;
  const scene4NamesVisible = step >= 4;
  const scene4IntroVisible = step >= 5;
  const scene4DateVisible = step >= 6;
  const scene4VenueVisible = step >= 7;
  const scene5Settled = step >= 8;

  // Progressive camera zoom & focus from Scene 1 forward into Scene 5 settled state
  const cameraScaleStyle: React.CSSProperties = !cfg.enableSlowZoom
    ? {}
    : {
        transform: scene5Settled
          ? 'scale(1.02)'
          : scene3CoupleVisible
            ? 'scale(1.04)'
            : scene2EnvVisible
              ? 'scale(1.07)'
              : 'scale(1.11)',
        transition: 'transform 2.4s cubic-bezier(0.22, 1, 0.36, 1)',
      };

  return (
    <section
      id="cinematic-royal-hero"
      data-cinema-stage={stage}
      data-unified-backdrop={cfg.continuousBackdropStyle || 'match-theme'}
      aria-label="Cinematic Royal Wedding Invitation Hero"
      className={`relative w-full overflow-hidden ${isTabHidden ? 'utsavly-cinema-paused' : ''} ${
        compact ? 'min-h-[680px]' : 'min-h-[94svh] md:min-h-[92vh]'
      }`}
      style={{ backgroundColor: 'transparent' }}
    >
      {/* Unified Invitation Environmental Backdrop Layer around & behind Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 scale-105 bg-cover bg-center"
        style={{
          backgroundImage: `url("${unifiedBackdropUrl}")`,
          opacity: Math.min(0.92, Math.max(0.45, (cfg.backdropOpacity ?? 68) / 100 + 0.14)),
          backgroundPosition: `50% ${cfg.backdropPosY ?? 35}%`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 42%, transparent 24%, ${palette.scrimTop} 100%)`,
        }}
      />
      {/* Seamless Bottom Transition Feather into Continuous Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20"
        style={{
          background: `linear-gradient(180deg, transparent 0%, rgba(251, 244, 234, 0.45) 100%)`,
        }}
      />

      {/* Centered Portrait Cinema Stage (full-bleed mobile, uncropped architectural portrait theater on desktop) */}
      <div
        className={`relative mx-auto flex w-full flex-col items-center justify-between overflow-hidden ${
          compact
            ? 'min-h-[680px]'
            : 'min-h-[max(600px,88svh)] sm:min-h-[780px] md:my-2 md:max-w-[540px] lg:max-w-[560px] md:rounded-[28px] md:border md:shadow-2xl'
        }`}
        style={{ borderColor: `${palette.accentColor}55` }}
      >
        {/* LAYER 1: Palace Background + Slow Camera Push-in */}
        <div
          data-hero-layer="1-palace"
          className="pointer-events-none absolute inset-0 transition-opacity duration-[1800ms] ease-out"
          style={{
            opacity: scene1Active ? 1 : 0,
            ...cameraScaleStyle,
          }}
        >
          <img
            src={bgImageUrl}
            alt="Royal Indian palace wedding setting"
            className={`h-full w-full object-cover object-bottom select-none ${
              scene5Settled && cfg.enableSlowZoom ? 'utsavly-hero-kenburns' : ''
            }`}
            style={{
              filter: scene2EnvVisible ? 'brightness(100%)' : 'brightness(88%) contrast(96%)',
              transition: 'filter 2.2s ease-out',
            }}
          />
        </div>

        {/* Soft Luminous Readability Scrim Over Upper-Middle Arch Zone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-[1600ms]"
          style={{
            background: `linear-gradient(180deg, ${palette.scrimTop} 0%, rgba(255,248,242,0.56) 38%, rgba(255,248,242,0.08) 58%, ${palette.scrimBottom} 100%)`,
          }}
        />

        {/* Scene 1 Warm Golden Opening Glow Bloom (fades out gently as lighting brightens) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] transition-opacity duration-[1800ms] ease-out"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(255,232,184,0.85) 0%, rgba(242,202,148,0.52) 48%, rgba(168,112,68,0.35) 100%)',
            opacity: scene2EnvVisible ? 0 : 0.72,
          }}
        />

        {/* LAYER 2: Moving Golden Light Rays + Floating Sunlight Dust Motes (Scene 2) */}
        {cfg.showLightRays && (
          <div
            data-hero-layer="2-lighting"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[6] transition-opacity duration-[1400ms]"
            style={{ opacity: scene2EnvVisible ? 1 : 0 }}
          >
            <div
              className="utsavly-sunbeam absolute -left-24 -top-12 h-[75%] w-[88%]"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,244,214,0.48) 0%, rgba(255,232,188,0.18) 52%, transparent 100%)',
              }}
            />
            {LIGHT_MOTES.map((m, idx) => (
              <span
                key={idx}
                className="utsavly-mote absolute rounded-full bg-amber-100 shadow-[0_0_8px_rgba(255,232,170,0.85)]"
                style={{
                  left: m.left,
                  top: m.top,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  animationDelay: m.delay,
                }}
              />
            ))}
          </div>
        )}

        {/* LAYER 3: Background & Ceiling Hanging Garlands with Independent Top Pivots (Scene 2) */}
        {cfg.showHangingFlorals && (
          <div
            data-hero-layer="3-garlands"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 transition-all duration-[1400ms] ease-out"
            style={{
              opacity: scene2EnvVisible ? 1 : 0,
              transform: scene2EnvVisible ? 'translateY(0)' : 'translateY(-18px)',
            }}
          >
            <HangingGarlandLayer floralTint={palette.floralTint} side="left" variant="primary" />
            <HangingGarlandLayer floralTint={palette.floralTint} side="right" variant="primary" />
            <HangingGarlandLayer floralTint={palette.floralTint} side="center-left" variant="secondary" />
            <HangingGarlandLayer floralTint={palette.floralTint} side="center-right" variant="secondary" />
          </div>
        )}

        {/* LAYER 4: Lower Staircase Golden Veil + Couple Golden Highlight + Couple Entrance (Scene 3) */}
        <div
          data-hero-layer="4-couple"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] h-[58%] transition-all duration-[1600ms] ease-out"
        >
          {/* Feathered warm mist veil covering lower staircase until Scene 3 Couple Reveal (zero horizontal seam) */}
          <div
            className="absolute inset-0 transition-opacity duration-[1700ms] ease-out"
            style={{
              background:
                'radial-gradient(ellipse at 50% 62%, rgba(255,238,214,0.95) 0%, rgba(248,224,198,0.86) 58%, rgba(242,216,192,0.55) 100%)',
              backdropFilter: scene3CoupleVisible ? 'blur(0px)' : 'blur(8px)',
              maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 26%, black 48%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 26%, black 48%)',
              opacity: scene3CoupleVisible ? 0 : 1,
            }}
          />

          {/* Soft golden halo behind couple during Scene 3 reveal */}
          <div
            className="absolute left-1/2 top-[16%] h-64 w-64 -translate-x-1/2 rounded-full blur-2xl transition-all duration-[1800ms] ease-out"
            style={{
              background:
                'radial-gradient(circle, rgba(255,226,154,0.68) 0%, rgba(245,198,120,0.22) 55%, transparent 75%)',
              opacity: scene3CoupleVisible ? (scene5Settled ? 0.35 : 0.72) : 0,
              transform: scene3CoupleVisible
                ? 'translate(-50%, 0) scale(1.06)'
                : 'translate(-50%, 20px) scale(0.85)',
            }}
          />
        </div>

        {/* LAYER 5: Foreground Botanical Leaves & Roses with Soft Breeze Motion (Scene 2) */}
        <div
          data-hero-layer="5-foreground-florals"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-[1500ms]"
          style={{ opacity: scene2EnvVisible ? 1 : 0 }}
        >
          <ForegroundCornerFlorals floralTint={palette.floralTint} side="left" />
          <ForegroundCornerFlorals floralTint={palette.floralTint} side="right" />
        </div>

        {/* LAYER 6: Continuous Multi-Speed Falling Rose & Jasmine Petals (Scene 2+) */}
        {cfg.showFallingPetals && (
          <div
            data-hero-layer="6-petals"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[15] overflow-hidden transition-opacity duration-[1200ms]"
            style={{ opacity: scene2EnvVisible ? 1 : 0 }}
          >
            {PETAL_STREAM.map((p, idx) => (
              <span
                key={idx}
                className={`absolute -top-6 ${p.kind === 'a' ? 'utsavly-petal-a' : 'utsavly-petal-b'}`}
                style={{
                  left: p.left,
                  width: `${p.size}px`,
                  height: `${Math.round(p.size * 0.85)}px`,
                  animationDelay: p.delay,
                  animationDuration: p.dur,
                  backgroundColor: palette.petalColors[idx % palette.petalColors.length],
                  borderRadius: '85% 15% 85% 15%',
                }}
              />
            ))}
          </div>
        )}

        {/* LAYER 7: Staggered Wedding Details & Interactive Crest / Names (Scene 4) — Anchored strictly in upper sky/arch */}
        <div
          data-hero-layer="7-typography"
          className={`relative z-20 flex w-full max-w-[460px] flex-col items-center px-4 text-center sm:px-7 ${justifyTypography}`}
        >
          {/* Compact Top Crest & Household Greeting Row */}
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {(cfg.showGaneshEmblem ?? true) && (
              <button
                type="button"
                onClick={triggerGaneshGlow}
                aria-label="Sacred Ganesh blessing emblem — tap for golden light blessing"
                className="relative rounded-full p-0.5 transition-all duration-[900ms] ease-out focus:outline-none focus:ring-2 focus:ring-amber-300"
                style={{
                  opacity: scene4NamesVisible ? 1 : 0,
                  transform: scene4NamesVisible ? 'translateY(0)' : 'translateY(10px)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-full transition-all duration-700"
                  style={{
                    background: `radial-gradient(circle, ${palette.accentColor}66 0%, transparent 70%)`,
                    opacity: ganeshGlowActive ? 1 : 0.2,
                    transform: ganeshGlowActive ? 'scale(1.45)' : 'scale(1)',
                  }}
                />
                <SacredDeityEmblem deity="ganesha" color={palette.accentColor} size={22} />
              </button>
            )}

            {householdName && (
              <div
                className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full border px-3 py-0.5 text-center text-[11px] font-medium leading-snug tracking-wide shadow-2xs backdrop-blur-xs transition-all duration-[900ms] ease-out"
                style={{
                  backgroundColor: palette.badgeBg,
                  borderColor: `${palette.accentColor}66`,
                  color: headingColor,
                  opacity: scene4NamesVisible ? 1 : 0,
                  transform: scene4NamesVisible ? 'translateY(0)' : 'translateY(10px)',
                }}
              >
                <Sparkles className="h-2.5 w-2.5 shrink-0" style={{ color: palette.accentColor }} />
                <span>
                  Warmly welcoming <strong className="font-semibold">{householdName}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Interactive Couple Names Highlight (Tapping emits delicate golden sparkles) */}
          <div
            className="relative transition-all duration-[1000ms] ease-out"
            style={{
              opacity: scene4NamesVisible ? 1 : 0,
              transform: scene4NamesVisible ? 'translateY(0)' : 'translateY(16px)',
            }}
          >
            {nameSparkleCount > 0 && (
              <div
                key={nameSparkleCount}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {NAME_SPARKLES.map((sp, i) => (
                  <span
                    key={i}
                    className="utsavly-sparkle-pop absolute text-xs"
                    style={
                      {
                        color: palette.accentColor,
                        animationDelay: sp.delay,
                        '--tx': sp.tx,
                        '--ty': sp.ty,
                      } as React.CSSProperties
                    }
                  >
                    ✦
                  </span>
                ))}
              </div>
            )}

            <h1
              className="max-w-full font-serif font-semibold tracking-wide drop-shadow-[0_1px_1px_rgba(255,255,255,0.75)]"
              style={{
                fontFamily: headingFontCss,
                color: headingColor,
                fontSize: compact ? '1.55rem' : 'clamp(1.48rem, 4.9vw, 2.5rem)',
                lineHeight: 1.15,
              }}
            >
              <button
                type="button"
                onClick={triggerNameSparkle}
                className="max-w-full cursor-pointer rounded-2xl px-2 py-0 font-inherit transition-transform active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-amber-300/70"
              >
                {cfg.coupleNamesOverride?.trim() ? (
                  <span>{cfg.coupleNamesOverride.trim()}</span>
                ) : second ? (
                  <span
                    className={`flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 ${
                      first.length + second.length > 16 ? 'flex-col sm:flex-row' : ''
                    }`}
                  >
                    <span>{first}</span>
                    <span
                      aria-label="and"
                      className={cfg.nameSeparator === '♡' ? 'text-[0.78em] leading-none' : 'text-[0.72em] italic font-normal'}
                      style={{ color: palette.accentColor }}
                    >
                      {cfg.nameSeparator}
                    </span>
                    <span>{second}</span>
                  </span>
                ) : (
                  <span>{first}</span>
                )}
                <span className="sr-only"> — tap for celebratory sparkle</span>
              </button>
            </h1>
          </div>

          {/* Drawing Antique Gold Divider */}
          <div
            className="my-1.5 flex items-center justify-center gap-2 transition-all duration-[900ms] ease-out"
            style={{
              opacity: scene4NamesVisible ? 0.9 : 0,
              transform: scene4NamesVisible ? 'scaleX(1)' : 'scaleX(0.15)',
            }}
          >
            <span className="h-px w-10" style={{ backgroundColor: palette.accentColor }} />
            <span className="h-1.5 w-1.5 rotate-45" style={{ backgroundColor: palette.accentColor }} />
            <span className="h-px w-10" style={{ backgroundColor: palette.accentColor }} />
          </div>

          {/* Romantic Introductory Line (Staggered Step 2) */}
          {cfg.introLine?.trim() && (
            <p
              className="whitespace-pre-line font-serif text-[13px] italic leading-tight transition-all duration-[900ms] ease-out sm:text-sm"
              style={{
                color: palette.detailColor,
                opacity: scene4IntroVisible ? 1 : 0,
                transform: scene4IntroVisible ? 'translateY(0)' : 'translateY(12px)',
              }}
            >
              {cfg.introLine}
            </p>
          )}

          {/* Synced Main Wedding Date, Time & Venue Pill Cluster (Staggered Steps 3 & 4) */}
          <div
            className="mt-1.5 inline-flex flex-col items-center gap-0.5 rounded-2xl border px-3.5 py-1.5 shadow-sm backdrop-blur-xs transition-all duration-[950ms] ease-out"
            style={{
              backgroundColor: palette.badgeBg,
              borderColor: `${palette.accentColor}55`,
              color: palette.detailColor,
              opacity: scene4DateVisible ? 1 : 0,
              transform: scene4DateVisible ? 'translateY(0)' : 'translateY(14px)',
            }}
          >
            {formattedDate && (
              <p
                className="flex items-center gap-1.5 font-serif text-[13px] font-semibold tracking-wide sm:text-sm"
                style={{ color: headingColor }}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: palette.accentColor }} />
                <span>{formattedDate}</span>
              </p>
            )}
            {weddingTime && (
              <p className="flex items-center gap-1 text-[11px] font-medium">
                <Clock className="h-3 w-3 shrink-0" style={{ color: palette.accentColor }} />
                <span>{weddingTime}</span>
              </p>
            )}
            {cfg.showVenueDetails && (venueName || cityLocation) && (
              <p
                className="flex items-center justify-center gap-1 text-[11px] font-medium transition-opacity duration-[850ms]"
                style={{ opacity: scene4VenueVisible ? 1 : 0 }}
              >
                <MapPin className="h-3 w-3 shrink-0" style={{ color: palette.accentColor }} />
                <span>{[venueName, cityLocation].filter(Boolean).join(', ')}</span>
              </p>
            )}
          </div>

          {cfg.romanticMessage?.trim() && (
            <p
              className="mt-1 max-w-[300px] rounded-full px-2.5 py-0.5 font-serif text-[11px] italic leading-tight transition-all duration-[900ms] ease-out sm:text-xs"
              style={{
                color: palette.detailColor,
                backgroundColor: 'rgba(255,248,242,0.58)',
                opacity: scene4VenueVisible ? 1 : 0,
                transform: scene4VenueVisible ? 'translateY(0)' : 'translateY(10px)',
              }}
            >
              &ldquo;{cfg.romanticMessage}&rdquo;
            </p>
          )}
        </div>

        {/* LOWER SECTION: Custom Uploaded Couple Portrait Reveal + Replay & Scroll Controls */}
        <div
          className={`relative z-20 flex w-full flex-col items-center pt-6 ${
            onExploreInvitation && !compact ? 'pb-16 sm:pb-5' : 'pb-5'
          }`}
        >
          {hasCustomCoupleCutout && (
            <div
              className="mb-4 overflow-hidden rounded-t-[110px] rounded-b-2xl border-2 shadow-2xl transition-all duration-[1600ms] ease-out"
              style={{
                borderColor: palette.accentColor,
                width: compact ? '156px' : '196px',
                height: compact ? '196px' : '244px',
                backgroundColor: palette.badgeBg,
                opacity: scene3CoupleVisible ? 1 : 0,
                transform: scene3CoupleVisible
                  ? 'translateY(0) scale(1)'
                  : 'translateY(26px) scale(0.96)',
              }}
            >
              <img
                src={cfg.customCoupleImageUrl}
                alt={`${first}${second ? ` and ${second}` : ''}`}
                className="h-full w-full object-cover object-top"
              />
            </div>
          )}

          {/* Action Pill Bar: Explore Invitation + Explicit Replay Cinema */}
          <div
            className="flex flex-wrap items-center justify-center gap-2 transition-all duration-[900ms] ease-out"
            style={{
              opacity: scene4VenueVisible ? 1 : 0,
              transform: scene4VenueVisible ? 'translateY(0)' : 'translateY(12px)',
            }}
          >
            {onExploreInvitation && (
              <button
                type="button"
                onClick={onExploreInvitation}
                className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold tracking-wide shadow-md backdrop-blur-sm transition hover:scale-[1.03]"
                style={{
                  backgroundColor: palette.badgeBg,
                  borderColor: `${palette.accentColor}88`,
                  color: headingColor,
                }}
              >
                <span>{cfg.ctaLabel || 'Explore Wedding Invitation'}</span>
                <ChevronDown className="h-3.5 w-3.5" style={{ color: palette.accentColor }} />
              </button>
            )}
            {scene5Settled && (
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-2 text-[11px] font-medium shadow-sm backdrop-blur-sm transition hover:scale-[1.03]"
                style={{
                  backgroundColor: palette.badgeBg,
                  borderColor: `${palette.accentColor}55`,
                  color: palette.detailColor,
                }}
              >
                <RotateCcw className="h-3 w-3" style={{ color: palette.accentColor }} />
                Replay Film
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
