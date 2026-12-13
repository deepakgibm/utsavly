'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  formatEventDate,
  isValidHttpUrl,
  normalizeTemplateCustomConfig,
  RAM_MANDIR_DEFAULT_PALETTE,
  SectionBackgroundConfig,
  TemplateCustomConfig,
  TypographySlotConfig,
} from '@utsavly/shared';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';

export function resolveContrastTextColor(bgHex: string): '#FFFDF8' | '#1A1410' {
  const clean = (bgHex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#FFFDF8';
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const whiteContrast = 1.05 / (lum + 0.05);
  return whiteContrast >= 4.5 ? '#FFFDF8' : '#1A1410';
}

export function resolveEffectiveRamMandirConfig(data: InvitationRenderData): TemplateCustomConfig {
  const base = normalizeTemplateCustomConfig(data.design.templateConfig);
  const cp = data.design.customPalette;
  if (!cp) return base;

  // Sync top-level 6-token palette with extended colors if user changed only top-level palette
  return {
    ...base,
    colors: {
      ...base.colors,
      primaryBackground: base.colors.primaryBackground || cp.background || RAM_MANDIR_DEFAULT_PALETTE.ivory,
      sectionBackground: base.colors.sectionBackground || cp.surface || RAM_MANDIR_DEFAULT_PALETTE.lightSandstone,
      buttonColor: base.colors.buttonColor || cp.primary || RAM_MANDIR_DEFAULT_PALETTE.primary,
      coupleNameColor: base.colors.coupleNameColor || cp.secondary || RAM_MANDIR_DEFAULT_PALETTE.secondary,
      borderColor: base.colors.borderColor || cp.accent || RAM_MANDIR_DEFAULT_PALETTE.accent,
      decorativeColor: base.colors.decorativeColor || cp.accent || RAM_MANDIR_DEFAULT_PALETTE.accent,
      bodyTextColor: base.colors.bodyTextColor || cp.text || RAM_MANDIR_DEFAULT_PALETTE.text,
    },
  };
}

export function extractCoupleParts(
  coupleOrHostNames: string,
  primary?: string | null,
  secondary?: string | null,
  brideOverride?: string,
  groomOverride?: string,
): { first: string; second: string | null; monogram: string } {
  const b = brideOverride?.trim() || primary?.trim();
  const g = groomOverride?.trim() || secondary?.trim();
  if (b && g) {
    return {
      first: b,
      second: g,
      monogram: `${b[0] || ''}&${g[0] || ''}`.toUpperCase(),
    };
  }
  const parts = coupleOrHostNames
    .split(/\s+(?:&|weds|and)\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return {
      first: parts[0],
      second: parts[1],
      monogram: `${parts[0][0] || ''}&${parts[1][0] || ''}`.toUpperCase(),
    };
  }
  const single = coupleOrHostNames.trim() || 'Celebration';
  return {
    first: single,
    second: null,
    monogram: single.slice(0, 2).toUpperCase(),
  };
}

export function resolveTypographyStyle(
  slot: TypographySlotConfig,
  color: string,
  baseSizeRem: number,
): React.CSSProperties {
  const letterMap: Record<TypographySlotConfig['letterSpacing'], string> = {
    tight: '-0.02em',
    normal: '0em',
    wide: '0.06em',
    wider: '0.14em',
  };
  const lineMap: Record<TypographySlotConfig['lineHeight'], number> = {
    snug: 1.2,
    normal: 1.45,
    relaxed: 1.7,
  };
  return {
    fontFamily: `"${slot.fontFamily}", "Noto Serif Devanagari", Georgia, serif`,
    fontSize: `${(baseSizeRem * slot.fontSizeScale).toFixed(3)}rem`,
    fontWeight: Number(slot.fontWeight),
    letterSpacing: letterMap[slot.letterSpacing],
    lineHeight: lineMap[slot.lineHeight],
    textAlign: slot.align,
    color,
  };
}

export function resolveSectionBgContainerStyle(
  bg: SectionBackgroundConfig,
  fallbackColor: string,
): React.CSSProperties {
  if (bg.mode === 'solid' && bg.solidColor) {
    return { backgroundColor: bg.solidColor };
  }
  if (bg.mode === 'gradient') {
    const dirMap = {
      'to-b': 'to bottom',
      'to-br': 'to bottom right',
      'to-r': 'to right',
    };
    return {
      backgroundImage: `linear-gradient(${dirMap[bg.gradientDirection]}, ${bg.gradientFrom}, ${bg.gradientTo})`,
    };
  }
  return { backgroundColor: fallbackColor };
}

export function buildRamMandirCalendarUrl(
  data: InvitationRenderData,
  targetIso: string,
): string {
  const { event, venues, design } = data;
  const start = new Date(targetIso);
  if (Number.isNaN(start.getTime())) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  }
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const toCalUtc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const locationParts = [
    venues[0]?.name || event.primaryVenueName,
    venues[0]?.addressLine,
    event.city,
  ].filter(Boolean);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title || `${design.coupleOrHostNames} Wedding`,
    dates: `${toCalUtc(start)}/${toCalUtc(end)}`,
    details: design.headline || design.invitationMessage.slice(0, 180),
    location: locationParts.join(', '),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function formatDateInTz(iso: string, tz: string): string {
  return (
    formatEventDate(iso, tz) ||
    (() => {
      try {
        return new Intl.DateTimeFormat('en-IN', {
          timeZone: tz || 'Asia/Kolkata',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(new Date(iso));
      } catch {
        return new Date(iso).toDateString();
      }
    })()
  );
}

export function formatClockRange(startTime?: string | null, endTime?: string | null): string {
  const fmt = (val: string) => {
    const m = val.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return val;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (Number.isNaN(h) || Number.isNaN(min) || h > 23 || min > 59) return val;
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(min).padStart(2, '0')} ${period}`;
  };
  if (!startTime) return '';
  return endTime ? `${fmt(startTime)} – ${fmt(endTime)}` : fmt(startTime);
}

export function resolveVenueMapsUrl(data: InvitationRenderData): string | null {
  if (isValidHttpUrl(data.event.directionsUrl)) return data.event.directionsUrl!.trim();
  const venueUrl = data.venues.find((v) => isValidHttpUrl(v.googleMapsUrl))?.googleMapsUrl;
  return venueUrl ? venueUrl.trim() : null;
}

export function useScrollReveal(enabled: boolean): {
  ref: React.RefObject<HTMLDivElement | null>;
  className: string;
} {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (!enabled) return true;
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    if (typeof IntersectionObserver === 'undefined') return true;
    return false;
  });

  useEffect(() => {
    if (!enabled) {
      setVisible(true);
      return;
    }
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '0px 0px -40px 0px', threshold: 0.05 },
    );
    obs.observe(el);

    // Safety fallback so content never remains hidden if observer fails
    const fallbackTimer = window.setTimeout(() => setVisible(true), 1200);
    return () => {
      obs.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [enabled]);

  return {
    ref,
    className: enabled
      ? `rma-reveal ${visible ? 'rma-reveal-visible' : 'rma-reveal-hidden'}`
      : '',
  };
}
