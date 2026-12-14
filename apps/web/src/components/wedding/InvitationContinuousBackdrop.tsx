'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CinematicHeroConfig,
  ContinuousBackdropStyle,
  EnvelopeDesignConfig,
  getHeroPaletteById,
  HinduPalettePreset,
} from '@utsavly/shared';

interface InvitationContinuousBackdropProps {
  heroConfig: CinematicHeroConfig;
  envelopeConfig: EnvelopeDesignConfig;
  cardPalette: HinduPalettePreset;
  compact?: boolean;
}

export const CONTINUOUS_BACKDROP_OPTIONS: Array<{
  id: ContinuousBackdropStyle;
  label: string;
  subtitle: string;
  previewUrl?: string;
}> = [
  {
    id: 'match-theme',
    label: 'Match Hero & Envelope Theme',
    subtitle: 'Seamlessly extends the active palace or floral palette through the full invitation',
    previewUrl: '/images/wedding-hero/palace-backdrop-empty.jpg',
  },
  {
    id: 'palace-marble',
    label: 'Sunlit Ivory Marble Palace',
    subtitle: 'Grand palace arches, marble columns, brass lamps & warm peach glow',
    previewUrl: '/images/wedding-hero/palace-backdrop-empty.jpg',
  },
  {
    id: 'royal-haveli',
    label: 'Royal Rajasthani Haveli Courtyard',
    subtitle: 'Carved sandstone jharokhas, crimson silk & antique gold ambiance',
    previewUrl: '/images/envelope-scenes/royal-palace-haveli.jpg',
  },
  {
    id: 'floral-garden',
    label: 'Roses & Jasmine Floral Courtyard',
    subtitle: 'Lush pastel rose & jasmine arrangements with warm sunlit highlights',
    previewUrl: '/images/envelope-scenes/floral-table-roses.jpg',
  },
  {
    id: 'temple-sandstone',
    label: 'Sacred Temple Mandap Stone',
    subtitle: 'Heritage carved stone pillars, marigold garlands & warm brass lamps',
    previewUrl: '/images/envelope-scenes/temple-mandap-stone.jpg',
  },
  {
    id: 'banarasi-silk',
    label: 'Handwoven Banarasi Silk Drape',
    subtitle: 'Gold zari silk texture paired with subtle architectural depth',
    previewUrl: '/images/envelope-scenes/banarasi-silk-drape.jpg',
  },
  {
    id: 'custom',
    label: 'Custom Uploaded Backdrop',
    subtitle: 'Use your own uploaded palace, mandap, or floral background photograph',
  },
];

export function resolveContinuousBackdropUrl(
  heroConfig: CinematicHeroConfig,
  envelopeConfig?: EnvelopeDesignConfig | null,
): string {
  const style = heroConfig.continuousBackdropStyle || 'match-theme';
  switch (style) {
    case 'custom':
      return heroConfig.customBackdropUrl?.trim() || '/images/wedding-hero/palace-backdrop-empty.jpg';
    case 'palace-marble':
      return '/images/wedding-hero/palace-backdrop-empty.jpg';
    case 'royal-haveli':
      return '/images/envelope-scenes/royal-palace-haveli.jpg';
    case 'floral-garden':
      return '/images/envelope-scenes/floral-table-roses.jpg';
    case 'temple-sandstone':
      return '/images/envelope-scenes/temple-mandap-stone.jpg';
    case 'banarasi-silk':
      return '/images/envelope-scenes/banarasi-silk-drape.jpg';
    case 'match-theme':
    default: {
      if (heroConfig.paletteId === 'royal-red-gold') {
        return '/images/envelope-scenes/royal-palace-haveli.jpg';
      }
      if (heroConfig.paletteId === 'pastel-pink-peach') {
        return '/images/envelope-scenes/floral-table-roses.jpg';
      }
      if (heroConfig.paletteId === 'ivory-champagne') {
        return '/images/envelope-scenes/white-marble-luxury.jpg';
      }
      const sceneId = envelopeConfig?.scene?.sceneId || '';
      if (sceneId.includes('temple')) {
        return '/images/envelope-scenes/temple-mandap-stone.jpg';
      }
      if (sceneId.includes('floral')) {
        return '/images/envelope-scenes/floral-table-roses.jpg';
      }
      if (sceneId.includes('silk')) {
        return '/images/envelope-scenes/banarasi-silk-drape.jpg';
      }
      return '/images/wedding-hero/palace-backdrop-empty.jpg';
    }
  }
}

function getScrollableAncestor(node: HTMLElement | null): HTMLElement | null {
  let cur = node?.parentElement || null;
  while (cur) {
    const style = window.getComputedStyle(cur);
    if (/(auto|scroll)/.test(style.overflowY) && cur.scrollHeight > cur.clientHeight + 20) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

export function InvitationContinuousBackdrop({
  heroConfig,
  envelopeConfig,
  cardPalette,
  compact = false,
}: InvitationContinuousBackdropProps) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const [parallaxY, setParallaxY] = useState(0);
  const heroPalette = getHeroPaletteById(heroConfig.paletteId);
  const backdropUrl = resolveContinuousBackdropUrl(heroConfig, envelopeConfig);
  const backdropOpacity = Math.min(1, Math.max(0.25, (heroConfig.backdropOpacity ?? 68) / 100));
  const posY = Math.min(100, Math.max(0, heroConfig.backdropPosY ?? 35));
  const scaleFactor = Math.min(1.3, Math.max(1.0, (heroConfig.backdropScale ?? 107) / 100));
  const showArches = heroConfig.backdropShowArches ?? true;
  const showFlorals = heroConfig.backdropShowFlorals ?? true;

  useEffect(() => {
    if (compact) return;
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const container = getScrollableAncestor(anchorRef.current);
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const scrollTop = container ? container.scrollTop : window.scrollY;
      // Subtle -36px upward drift as the guest travels down the wedding chapters
      const nextOffset = Math.max(-44, Math.min(0, -(scrollTop * 0.025)));
      setParallaxY((prev) => (Math.abs(prev - nextOffset) > 0.35 ? nextOffset : prev));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    const target: Window | HTMLElement = container || window;
    target.addEventListener('scroll', onScroll, { passive: true });
    updateParallax();

    return () => {
      target.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [compact]);

  const bgTint = cardPalette.background || '#FAF6EF';
  const accentGold = cardPalette.accent || heroPalette.accentColor || '#C6973F';

  return (
    <div
      ref={anchorRef}
      data-testid="invitation-continuous-backdrop"
      aria-hidden="true"
      className="pointer-events-none sticky top-0 z-0 h-0 w-full overflow-visible"
    >
      <div className="relative h-screen w-full overflow-hidden">
        {/* Layer 1: Continuous Palace / Floral Architectural Photograph */}
        <div
          className="absolute inset-x-0 -top-8 -bottom-16 bg-cover will-change-transform"
          style={{
            backgroundImage: `url("${backdropUrl}")`,
            backgroundPosition: `50% ${posY}%`,
            opacity: backdropOpacity,
            transform: `translate3d(0, ${parallaxY.toFixed(1)}px, 0) scale(${scaleFactor.toFixed(2)})`,
          }}
        />

        {/* Layer 2: Soft Warm Ambient Sunbeams & Theme-Coordinated Readability Wash */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${bgTint}66 0%, ${bgTint}BD 34%, ${bgTint}CC 72%, ${bgTint}D9 100%)`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 50% 18%, rgba(255, 248, 232, 0.45) 0%, transparent 62%), radial-gradient(circle at 50% 82%, ${heroPalette.scrimTop} 0%, transparent 72%)`,
          }}
        />

        {/* Layer 3: Subtle Carved Palace Pillars / Arch Framing in Wide Gutters */}
        {showArches && (
        <>
        <svg
          className="absolute inset-y-0 left-0 hidden h-full w-24 opacity-35 lg:block xl:w-36"
          viewBox="0 0 120 900"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 0H92C72 95 44 175 44 290V900H0V0Z"
            fill={accentGold}
            fillOpacity="0.14"
          />
          <path
            d="M46 0V900"
            stroke={accentGold}
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />
          <path
            d="M66 0V900"
            stroke={accentGold}
            strokeWidth="0.7"
            strokeDasharray="4 6"
            strokeOpacity="0.4"
          />
        </svg>

        <svg
          className="absolute inset-y-0 right-0 hidden h-full w-24 opacity-35 lg:block xl:w-36"
          viewBox="0 0 120 900"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M120 0H28C48 95 76 175 76 290V900H120V0Z"
            fill={accentGold}
            fillOpacity="0.14"
          />
          <path
            d="M74 0V900"
            stroke={accentGold}
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />
          <path
            d="M54 0V900"
            stroke={accentGold}
            strokeWidth="0.7"
            strokeDasharray="4 6"
            strokeOpacity="0.4"
          />
        </svg>
        </>
        )}

        {/* Layer 4: Subtle Ambient Drifting Petals & Foreground Corner Florals */}
        {showFlorals && (
          <>
            <svg
              className="pointer-events-none absolute bottom-0 left-0 hidden h-28 w-28 opacity-45 sm:block"
              viewBox="0 0 120 120"
              fill="none"
            >
              <path d="M4 116C20 82 42 66 72 56C48 80 32 98 14 116Z" fill="#6F8A6F" fillOpacity="0.55" />
              <circle cx="24" cy="96" r="10" fill={heroPalette.floralTint} fillOpacity="0.85" />
              <circle cx="44" cy="106" r="7" fill="#FFFDF7" fillOpacity="0.88" />
            </svg>
            <svg
              className="pointer-events-none absolute right-0 bottom-0 hidden h-28 w-28 -scale-x-100 opacity-45 sm:block"
              viewBox="0 0 120 120"
              fill="none"
            >
              <path d="M4 116C20 82 42 66 72 56C48 80 32 98 14 116Z" fill="#6F8A6F" fillOpacity="0.55" />
              <circle cx="24" cy="96" r="10" fill={heroPalette.floralTint} fillOpacity="0.85" />
              <circle cx="44" cy="106" r="7" fill="#FFFDF7" fillOpacity="0.88" />
            </svg>
          </>
        )}
        {!compact && showFlorals && heroConfig.showFallingPetals !== false && (
          <div className="absolute inset-0 overflow-hidden opacity-60">
            <span
              className="utsavly-petal-a absolute top-0 left-[7%] h-3 w-2 rounded-full blur-[0.2px]"
              style={{ backgroundColor: heroPalette.petalColors[0], animationDelay: '-2s' }}
            />
            <span
              className="utsavly-petal-b absolute top-0 right-[8%] h-2.5 w-2 rounded-full blur-[0.2px]"
              style={{ backgroundColor: heroPalette.petalColors[1], animationDelay: '-6s' }}
            />
            <span
              className="utsavly-petal-a absolute top-0 left-[14%] hidden h-2.5 w-1.5 rounded-full sm:block"
              style={{ backgroundColor: heroPalette.petalColors[2], animationDelay: '-8s' }}
            />
            <span
              className="utsavly-petal-b absolute top-0 right-[14%] hidden h-3 w-2 rounded-full sm:block"
              style={{ backgroundColor: heroPalette.petalColors[0], animationDelay: '-11s' }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
