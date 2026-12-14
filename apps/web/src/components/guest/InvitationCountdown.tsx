'use client';

import React, { useEffect, useState } from 'react';
import { CalendarHeart, Clock, PartyPopper } from 'lucide-react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  phase: 'upcoming' | 'live' | 'completed';
}

function computeTimeLeft(startIso: string, endIso: string): TimeLeft {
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
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, phase: 'upcoming' };
}

export function InvitationCountdown({
  startDate,
  endDate,
  coupleOrHostNames,
  primaryColor,
  accentColor,
  surfaceColor,
  textColor,
}: {
  startDate: string;
  endDate: string;
  coupleOrHostNames: string;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    setTimeLeft(computeTimeLeft(startDate, endDate));
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(startDate, endDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startDate, endDate]);

  if (!timeLeft) {
    return (
      <section
        aria-label="Event Countdown"
        className="rounded-2xl border p-4 text-center shadow-card sm:p-6"
        style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}55` }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.22em]" style={{ color: primaryColor }}>
          Counting Down to the Celebration
        </p>
        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-4">
          {['Days', 'Hours', 'Minutes', 'Seconds'].map((label) => (
            <div
              key={label}
              className="rounded-xl border px-1 py-2.5 sm:px-2 sm:py-3"
              style={{ borderColor: `${accentColor}44` }}
            >
              <div className="font-serif text-2xl font-semibold tabular-nums sm:text-4xl" style={{ color: primaryColor }}>
                --
              </div>
              <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.04em] opacity-75 sm:text-[11px] sm:tracking-wider">
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (timeLeft.phase === 'live') {
    return (
      <section
        aria-label="Celebration Day Status"
        className="rounded-2xl border p-6 text-center shadow-card"
        style={{ backgroundColor: surfaceColor, borderColor: accentColor }}
      >
        <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-widest" style={{ backgroundColor: `${accentColor}26`, color: primaryColor }}>
          <PartyPopper className="h-4 w-4" />
          Celebration Days Are Here
        </div>
        <h2 className="mt-3 font-serif text-2xl font-semibold sm:text-3xl" style={{ color: primaryColor }}>
          The Celebrations Have Begun!
        </h2>
        <p className="mt-1.5 text-sm opacity-85" style={{ color: textColor }}>
          We are overjoyed to welcome you and celebrate together with {coupleOrHostNames}.
        </p>
      </section>
    );
  }

  if (timeLeft.phase === 'completed') {
    return (
      <section
        aria-label="Celebration Completed"
        className="rounded-2xl border p-6 text-center shadow-card"
        style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}66` }}
      >
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest" style={{ color: primaryColor }}>
          <CalendarHeart className="h-4 w-4" style={{ color: accentColor }} />
          Cherished Memories
        </div>
        <h2 className="mt-2 font-serif text-2xl font-semibold sm:text-3xl" style={{ color: primaryColor }}>
          Thank You for Celebrating With Us
        </h2>
        <p className="mt-1.5 text-sm opacity-85" style={{ color: textColor }}>
          With endless gratitude from {coupleOrHostNames} and our families.
        </p>
      </section>
    );
  }

  const units = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hours', value: timeLeft.hours },
    { label: 'Minutes', value: timeLeft.minutes },
    { label: 'Seconds', value: timeLeft.seconds },
  ];

  return (
    <section
      aria-label="Event Countdown"
      className="rounded-2xl border p-4 text-center shadow-card sm:p-7"
      style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}55` }}
    >
      <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]" style={{ color: primaryColor }}>
        <Clock className="h-3.5 w-3.5" style={{ color: accentColor }} />
        <span>Counting Down Together</span>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-4">
        {units.map((u) => (
          <div
            key={u.label}
            className="rounded-xl border px-1 py-2.5 sm:px-2 sm:py-4"
            style={{
              backgroundColor: `${accentColor}12`,
              borderColor: `${accentColor}44`,
            }}
          >
            <div
              className="font-serif text-2xl font-semibold tabular-nums sm:text-4xl"
              style={{ color: primaryColor }}
            >
              {String(u.value).padStart(2, '0')}
            </div>
            <div
              className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] opacity-75 sm:text-[11px] sm:tracking-wider"
              style={{ color: textColor }}
            >
              {u.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
