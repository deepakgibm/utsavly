'use client';

import React, { useEffect, useState } from 'react';
import { CalendarHeart, Clock, Sparkles } from 'lucide-react';
import type { TemplateCustomConfig } from '@utsavly/shared';
import {
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  useScrollReveal,
} from '../config/ramMandirConfig';
import { RangoliCorner, SectionBackgroundLayers } from './NagaraArchitecture';

interface TimeLeftState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  phase: 'upcoming' | 'live' | 'completed';
}

function calcTimeLeft(startIso: string, endIso: string): TimeLeftState {
  const now = Date.now();
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'upcoming' };
  }
  if (now >= start) {
    if (!Number.isNaN(end) && now <= end + 24 * 60 * 60 * 1000) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'live' };
    }
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'completed' };
  }
  const diff = Math.max(0, start - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
    phase: 'upcoming',
  };
}

export function TempleCountdown({
  config,
  targetIso,
  endIso,
  coupleTitle,
}: {
  config: TemplateCustomConfig;
  targetIso: string;
  endIso: string;
  coupleTitle: string;
}) {
  const { colors, decorations, content, typography, animations, backgrounds } = config;
  const bg = backgrounds.countdown;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);
  const effectiveTarget = content.countdownTargetDate.trim() || targetIso;
  const [timeLeft, setTimeLeft] = useState<TimeLeftState | null>(null);

  useEffect(() => {
    setTimeLeft(calcTimeLeft(effectiveTarget, endIso));
    const id = window.setInterval(() => {
      setTimeLeft(calcTimeLeft(effectiveTarget, endIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [effectiveTarget, endIso]);

  return (
    <section
      id="countdown-section"
      ref={reveal.ref}
      aria-label="Wedding Countdown"
      className={`relative px-4 py-8 sm:px-6 ${reveal.className}`}
      style={resolveSectionBgContainerStyle(bg, colors.primaryBackground)}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={colors.primaryBackground}
      />

      <div
        className="rma-temple-card relative z-10 mx-auto max-w-3xl px-5 py-7 text-center sm:px-8"
        style={{
          backgroundColor: colors.secondaryBackground,
          borderColor: colors.borderColor,
        }}
      >
        {decorations.rangoliPatterns && (
          <>
            <RangoliCorner position="tl" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
            <RangoliCorner position="br" accentColor={colors.borderColor} primaryColor={colors.buttonColor} />
          </>
        )}

        <div
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em]"
          style={{ color: colors.headingColor }}
        >
          <Clock className="h-3.5 w-3.5" style={{ color: colors.buttonColor }} />
          <span>{content.countdownTitle || 'Counting Down to the Shubh Muhurat'}</span>
        </div>

        {!timeLeft || timeLeft.phase === 'upcoming' ? (
          <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-4">
            {[
              { label: 'Days', value: timeLeft ? String(timeLeft.days).padStart(2, '0') : '--' },
              { label: 'Hours', value: timeLeft ? String(timeLeft.hours).padStart(2, '0') : '--' },
              { label: 'Minutes', value: timeLeft ? String(timeLeft.minutes).padStart(2, '0') : '--' },
              { label: 'Seconds', value: timeLeft ? String(timeLeft.seconds).padStart(2, '0') : '--' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border px-2 py-3 sm:py-4"
                style={{
                  backgroundColor: colors.primaryBackground,
                  borderColor: colors.borderColor,
                }}
              >
                <div
                  className="tabular-nums"
                  style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.95)}
                >
                  {item.value}
                </div>
                <div
                  className="mt-1 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: colors.headingColor }}
                >
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        ) : timeLeft.phase === 'live' ? (
          <div className="mt-4 space-y-2">
            <div
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: colors.headingColor,
                color: '#FFFDF8',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Celebrations Underway
            </div>
            <p style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.6)}>
              The auspicious wedding festivities have begun!
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <div
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.headingColor }}
            >
              <CalendarHeart className="h-4 w-4" style={{ color: colors.buttonColor }} />
              Blessed Memories
            </div>
            <p style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.5)}>
              Thank you for blessing {coupleTitle} with your presence.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
