'use client';

import React from 'react';
import {
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  Flame,
  Flower2,
  Gem,
  MapPin,
  Music,
  Shirt,
  Sparkles,
  Sun,
} from 'lucide-react';
import { isValidHttpUrl, TemplateCustomConfig } from '@utsavly/shared';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';
import { buildGoogleCalendarUrl, combineDateAndTime } from '@/lib/calendar';
import {
  formatClockRange,
  formatDateInTz,
  resolveContrastTextColor,
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  useScrollReveal,
} from '../config/ramMandirConfig';
import { LotusDivider, SectionBackgroundLayers } from './NagaraArchitecture';

function resolveEventBadgeAndIcon(title: string, iconColor: string) {
  const t = title.toLowerCase();
  if (t.includes('tilak') || t.includes('roka')) {
    return {
      label: 'Tilak & Blessings',
      icon: <Flame className="h-4 w-4" style={{ color: iconColor }} />,
    };
  }
  if (t.includes('haldi')) {
    return {
      label: 'Haldi Ceremony',
      icon: <Sun className="h-4 w-4" style={{ color: iconColor }} />,
    };
  }
  if (t.includes('mehendi') || t.includes('henna')) {
    return {
      label: 'Mehendi Celebration',
      icon: <Flower2 className="h-4 w-4" style={{ color: iconColor }} />,
    };
  }
  if (t.includes('sangeet') || t.includes('dance')) {
    return {
      label: 'Sangeet Evening',
      icon: <Music className="h-4 w-4" style={{ color: iconColor }} />,
    };
  }
  if (t.includes('engagement') || t.includes('ring') || t.includes('sagai')) {
    return {
      label: 'Ring Ceremony',
      icon: <Gem className="h-4 w-4" style={{ color: iconColor }} />,
    };
  }
  if (t.includes('reception') || t.includes('banquet')) {
    return {
      label: 'Grand Reception',
      icon: <Sparkles className="h-4 w-4" style={{ color: iconColor }} />,
    };
  }
  return {
    label: 'Sacred Wedding Ceremony',
    icon: <Flame className="h-4 w-4" style={{ color: iconColor }} />,
  };
}

export function WeddingEventsSection({
  config,
  functions,
  timezone,
  showDressCode = true,
}: {
  config: TemplateCustomConfig;
  functions: InvitationFunctionView[];
  timezone: string;
  showDressCode?: boolean;
}) {
  const { colors, decorations, typography, eventOverrides, animations, backgrounds } = config;
  const bg = backgrounds.events;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);

  if (!functions.length) return null;

  return (
    <section
      id="celebrations-section"
      ref={reveal.ref}
      aria-labelledby="rma-events-heading"
      className={`relative scroll-mt-16 px-4 py-10 sm:px-6 ${reveal.className}`}
      style={resolveSectionBgContainerStyle(bg, colors.primaryBackground)}
    >
      <SectionBackgroundLayers
        bg={bg}
        accentColor={colors.borderColor}
        primaryColor={colors.buttonColor}
        fallbackColor={colors.primaryBackground}
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        <div className="text-center">
          <div
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
            style={{ color: colors.headingColor }}
          >
            <Calendar className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
            <span>Auspicious Muhurat &amp; Schedule</span>
          </div>
          <h2
            id="rma-events-heading"
            className="mt-1"
            style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.95)}
          >
            Wedding Ceremonies
          </h2>
          <LotusDivider
            accentColor={colors.borderColor}
            primaryColor={colors.buttonColor}
            showLotus={decorations.lotusMotifs}
          />
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {functions.map((fn) => {
            const ov = eventOverrides[fn.id] || {};
            const cardPhoto = ov.imageUrl?.trim() || fn.imageUrl?.trim() || '';
            const cardBgImg = ov.backgroundUrl?.trim() || '';
            const cardBgColor = ov.backgroundColor?.trim() || colors.sectionBackground;
            const { label, icon } = resolveEventBadgeAndIcon(fn.title, colors.iconColor);
            const mapsUrl = isValidHttpUrl(fn.googleMapsUrl) ? fn.googleMapsUrl!.trim() : null;
            const startIso = combineDateAndTime(fn.functionDate, fn.startTime);
            const endIso = fn.endTime ? combineDateAndTime(fn.functionDate, fn.endTime) : null;
            const calHref = buildGoogleCalendarUrl({
              title: fn.title,
              details: fn.description || label,
              location: [fn.venueName, fn.address].filter(Boolean).join(', '),
              startIso,
              endIso,
            });

            return (
              <article
                key={fn.id}
                className="rma-temple-card relative flex flex-col justify-between overflow-hidden p-5 sm:p-6"
                style={{
                  backgroundColor: cardBgColor,
                  borderColor: colors.borderColor,
                }}
              >
                {cardBgImg && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-15">
                    <img src={cardBgImg} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </div>
                )}

                <div className="relative z-10">
                  {cardPhoto && (
                    <div
                      className="mb-4 aspect-[16/9] overflow-hidden rounded-xl border"
                      style={{ borderColor: `${colors.borderColor}88` }}
                    >
                      <img
                        src={cardPhoto}
                        alt={fn.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: colors.primaryBackground,
                        borderColor: `${colors.borderColor}88`,
                        color: colors.headingColor,
                      }}
                    >
                      {icon}
                      {label}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: colors.headingColor }}>
                      {formatDateInTz(fn.functionDate, timezone)}
                    </span>
                  </div>

                  <h3
                    className="mt-3 break-words"
                    style={resolveTypographyStyle(typography.eventTitle, colors.eventTitleColor, 1.5)}
                  >
                    {fn.title}
                  </h3>

                  {fn.description && (
                    <p
                      className="mt-2 text-sm leading-relaxed"
                      style={{ color: colors.bodyTextColor }}
                    >
                      {fn.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-2 text-xs sm:text-sm" style={{ color: colors.bodyTextColor }}>
                    <p className="flex items-center gap-2 font-medium">
                      <Clock className="h-4 w-4 shrink-0" style={{ color: colors.iconColor }} />
                      <span>{formatClockRange(fn.startTime, fn.endTime)}</span>
                    </p>
                    {(fn.venueName || fn.address) && (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: colors.iconColor }} />
                        <span>{[fn.venueName, fn.address].filter(Boolean).join(' — ')}</span>
                      </p>
                    )}
                    {showDressCode && (fn.dressCodeTitle || fn.dressCode) && (
                      <p className="flex items-start gap-2">
                        <Shirt className="mt-0.5 h-4 w-4 shrink-0" style={{ color: colors.iconColor }} />
                        <span>
                          <strong>Attire:</strong> {fn.dressCodeTitle || fn.dressCode}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className="relative z-10 mt-5 flex flex-wrap items-center gap-2 border-t pt-3.5"
                  style={{ borderColor: `${colors.borderColor}55` }}
                >
                  <a
                    href={calHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: colors.buttonColor,
                      color: resolveContrastTextColor(colors.buttonColor),
                    }}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Add to Calendar
                  </a>

                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-white/60"
                      style={{
                        borderColor: colors.borderColor,
                        color: colors.headingColor,
                      }}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      View Map
                      <ExternalLink className="h-3 w-3 opacity-80" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
