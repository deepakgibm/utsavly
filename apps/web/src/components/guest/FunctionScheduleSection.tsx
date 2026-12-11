'use client';

import React from 'react';
import { CelebrationsBgStyle, isValidHttpUrl } from '@utsavly/shared';
import {
  Calendar,
  CalendarPlus,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Shirt,
  Sparkles,
} from 'lucide-react';
import {
  buildGoogleCalendarUrl,
  combineDateAndTime,
  downloadIcsInvite,
} from '@/lib/calendar';

export interface ScheduleFunctionItem {
  id: string;
  title: string;
  description?: string | null;
  functionDate: string;
  startTime: string;
  endTime?: string | null;
  venueName?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  dressCode?: string | null;
  dressCodeTitle?: string | null;
  dressCodeColors?: string | null;
  dressCodeDescription?: string | null;
  dressCodeImages?: string[];
  imageUrl?: string | null;
  publishedNotes?: string | null;
}

function getFunctionIdentity(title: string, fallbackAccent: string, fallbackPrimary: string) {
  const lower = title.toLowerCase();
  if (lower.includes('haldi')) {
    return { badge: 'Turmeric & Sunshine', border: '#D97706', tint: '#FEF3C7', text: '#92400E' };
  }
  if (lower.includes('mehendi') || lower.includes('henna')) {
    return { badge: 'Henna & Folk Melodies', border: '#15803D', tint: '#DCFCE7', text: '#166534' };
  }
  if (lower.includes('sangeet') || lower.includes('cocktail') || lower.includes('dance')) {
    return { badge: 'Music & Evening Sparkle', border: '#6D28D9', tint: '#EDE9FE', text: '#5B21B6' };
  }
  if (lower.includes('reception') || lower.includes('gala') || lower.includes('dinner')) {
    return { badge: 'Grand Evening Feast', border: '#1E3A8A', tint: '#DBEAFE', text: '#1E40AF' };
  }
  if (lower.includes('wedding') || lower.includes('pheras') || lower.includes('ceremony') || lower.includes('vivah')) {
    return { badge: 'Sacred Ceremony', border: fallbackPrimary, tint: `${fallbackAccent}24`, text: fallbackPrimary };
  }
  return { badge: 'Celebration Moment', border: fallbackAccent, tint: `${fallbackAccent}20`, text: fallbackPrimary };
}

function formatDateInTz(iso: string, tz: string) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: tz || 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toDateString();
  }
}

function CelebrationsBackdrop({
  bgStyle,
  bgImageUrl,
  bgOpacity,
  primaryColor,
  accentColor,
  surfaceColor,
}: {
  bgStyle: CelebrationsBgStyle;
  bgImageUrl?: string | null;
  bgOpacity: number;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
}) {
  const opacityFraction = Math.min(0.6, Math.max(0.05, (bgOpacity || 18) / 100));

  if (bgStyle === 'custom' && bgImageUrl?.trim()) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
        <img
          src={bgImageUrl}
          alt=""
          className="h-full w-full object-cover"
          style={{ opacity: opacityFraction }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${surfaceColor}D8 0%, ${surfaceColor}AA 50%, ${surfaceColor}E6 100%)`,
          }}
        />
      </div>
    );
  }

  if (bgStyle === 'default') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      style={{ opacity: opacityFraction }}
    >
      {bgStyle === 'mandala' && (
        <svg className="h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="400" cy="300" r="240" stroke={accentColor} strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="400" cy="300" r="180" stroke={primaryColor} strokeWidth="1.2" strokeDasharray="3 5" />
          <circle cx="400" cy="300" r="110" stroke={accentColor} strokeWidth="1" />
          <circle cx="80" cy="90" r="110" stroke={accentColor} strokeWidth="1.2" strokeDasharray="4 4" />
          <circle cx="720" cy="510" r="120" stroke={primaryColor} strokeWidth="1.2" strokeDasharray="4 4" />
          <path
            d="M400 60 C425 140 480 195 560 220 C480 245 425 300 400 380 C375 300 320 245 240 220 C320 195 375 140 400 60 Z"
            stroke={accentColor}
            strokeWidth="1.2"
          />
        </svg>
      )}
      {bgStyle === 'floral' && (
        <svg className="h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" fill="none">
          <path
            d="M0 120 Q120 40 220 110 T420 90 Q560 30 700 110 T800 80"
            stroke={accentColor}
            strokeWidth="2"
          />
          <path
            d="M0 500 Q160 420 280 510 T540 470 Q680 420 800 500"
            stroke={primaryColor}
            strokeWidth="1.8"
          />
          <circle cx="140" cy="85" r="22" stroke={primaryColor} strokeWidth="1.4" />
          <circle cx="640" cy="95" r="26" stroke={accentColor} strokeWidth="1.4" />
          <circle cx="220" cy="480" r="24" stroke={accentColor} strokeWidth="1.4" />
          <circle cx="670" cy="470" r="22" stroke={primaryColor} strokeWidth="1.4" />
        </svg>
      )}
      {bgStyle === 'royal-jali' && (
        <svg className="h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" fill="none">
          <rect x="20" y="20" width="760" height="560" rx="28" stroke={accentColor} strokeWidth="2" />
          <rect x="36" y="36" width="728" height="528" rx="20" stroke={primaryColor} strokeWidth="1" strokeDasharray="8 6" />
          <path d="M20 120 Q120 60 220 120 T420 120 T620 120 T780 120" stroke={accentColor} strokeWidth="1.5" />
          <path d="M20 480 Q120 540 220 480 T420 480 T620 480 T780 480" stroke={accentColor} strokeWidth="1.5" />
        </svg>
      )}
    </div>
  );
}

export function FunctionScheduleSection({
  functions,
  eventTitle,
  timezone,
  bgStyle = 'default',
  bgImageUrl,
  bgOpacity = 18,
  primaryColor,
  secondaryColor,
  accentColor,
  surfaceColor,
  textColor,
}: {
  functions: ScheduleFunctionItem[];
  eventTitle: string;
  timezone: string;
  bgStyle?: CelebrationsBgStyle;
  bgImageUrl?: string | null;
  bgOpacity?: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
}) {
  if (functions.length === 0) return null;

  const hasDecorativeBg =
    bgStyle === 'mandala' ||
    bgStyle === 'floral' ||
    bgStyle === 'royal-jali' ||
    (bgStyle === 'custom' && Boolean(bgImageUrl?.trim()));

  return (
    <section
      id="celebrations-section"
      className={`relative scroll-mt-16 space-y-6 ${
        hasDecorativeBg ? 'overflow-hidden rounded-3xl border p-4 sm:p-8' : ''
      }`}
      style={
        hasDecorativeBg
          ? {
              borderColor: `${accentColor}44`,
              backgroundColor: `${surfaceColor}CC`,
            }
          : undefined
      }
    >
      <CelebrationsBackdrop
        bgStyle={bgStyle}
        bgImageUrl={bgImageUrl}
        bgOpacity={bgOpacity}
        primaryColor={primaryColor}
        accentColor={accentColor}
        surfaceColor={surfaceColor}
      />

      <div className="relative z-10 text-center">
        <div
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ color: secondaryColor }}
        >
          <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span>Your Invited Itinerary</span>
        </div>
        <h2 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl" style={{ color: primaryColor }}>
          Celebration Schedule
        </h2>
        <p className="mt-1 text-sm opacity-75" style={{ color: textColor }}>
          Events &amp; timings curated for your household ({timezone})
        </p>
      </div>

      <div className="relative z-10 space-y-5 sm:pl-6">
        {/* Vertical timeline rail on sm+ */}
        <div
          aria-hidden="true"
          className="absolute bottom-4 left-2.5 top-4 hidden w-0.5 sm:block"
          style={{ backgroundColor: `${accentColor}45` }}
        />

        {functions.map((fn, index) => {
          const identity = getFunctionIdentity(fn.title, accentColor, primaryColor);
          const locationString = [fn.venueName, fn.address].filter(Boolean).join(', ');
          const mapsHref = isValidHttpUrl(fn.googleMapsUrl) ? fn.googleMapsUrl!.trim() : null;

          const calStart = combineDateAndTime(fn.functionDate, fn.startTime);
          const calEnd = fn.endTime ? combineDateAndTime(fn.functionDate, fn.endTime) : null;
          const calInput = {
            title: `${fn.title} — ${eventTitle}`,
            startIso: calStart,
            endIso: calEnd,
            location: locationString || undefined,
            details: [fn.description, fn.dressCode ? `Dress Code: ${fn.dressCode}` : null]
              .filter(Boolean)
              .join('\n'),
          };

          return (
            <article
              key={fn.id}
              className="relative rounded-2xl border p-5 shadow-card transition-shadow hover:shadow-md sm:p-6"
              style={{
                backgroundColor: surfaceColor,
                borderColor: `${accentColor}55`,
                borderLeftWidth: '4px',
                borderLeftColor: identity.border,
              }}
            >
              {/* Timeline marker dot */}
              <div
                aria-hidden="true"
                className="absolute -left-[33px] top-6 hidden h-4 w-4 items-center justify-center rounded-full border-2 bg-white text-[9px] font-bold sm:flex"
                style={{ borderColor: identity.border, color: identity.border }}
              >
                {index + 1}
              </div>

              {fn.imageUrl && (
                <div className="mb-4 h-44 w-full overflow-hidden rounded-xl border" style={{ borderColor: `${accentColor}44` }}>
                  <img
                    src={fn.imageUrl}
                    alt={fn.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ backgroundColor: identity.tint, color: identity.text }}
                  >
                    {identity.badge}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-semibold sm:text-[26px]" style={{ color: primaryColor }}>
                    {fn.title}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm opacity-90" style={{ color: textColor }}>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Calendar className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      {formatDateInTz(fn.functionDate, timezone)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Clock className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      {fn.startTime}
                      {fn.endTime ? ` – ${fn.endTime}` : ''}
                    </span>
                  </div>
                </div>

                {fn.dressCode && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: `${accentColor}16`,
                      borderColor: `${accentColor}55`,
                      color: primaryColor,
                    }}
                  >
                    <Shirt className="h-3.5 w-3.5 shrink-0" />
                    {fn.dressCode}
                  </span>
                )}
              </div>

              {fn.description && (
                <p className="mt-3 text-sm leading-relaxed opacity-85" style={{ color: textColor }}>
                  {fn.description}
                </p>
              )}

              {(fn.venueName || fn.address || mapsHref) && (
                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5 text-sm"
                  style={{ borderColor: `${accentColor}33` }}
                >
                  <div className="flex items-start gap-2" style={{ color: textColor }}>
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: secondaryColor }} />
                    <span>
                      <strong>{fn.venueName || 'Venue'}</strong>
                      {fn.address ? ` — ${fn.address}` : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors hover:opacity-80"
                        style={{ borderColor: `${accentColor}66`, color: secondaryColor }}
                      >
                        Directions <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={buildGoogleCalendarUrl(calInput)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium hover:underline"
                      style={{ color: primaryColor }}
                    >
                      <CalendarPlus className="h-3.5 w-3.5" style={{ color: accentColor }} />
                      Google Cal
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsInvite(
                          calInput,
                          `${fn.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`,
                        )
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium hover:underline"
                      style={{ color: primaryColor }}
                    >
                      <Download className="h-3.5 w-3.5" style={{ color: accentColor }} />
                      .ICS
                    </button>
                  </div>
                </div>
              )}

              {fn.publishedNotes && (
                <p
                  className="mt-2.5 rounded-xl px-3 py-2 text-xs italic opacity-85"
                  style={{ backgroundColor: `${accentColor}12`, color: textColor }}
                >
                  Host Tip: {fn.publishedNotes}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
