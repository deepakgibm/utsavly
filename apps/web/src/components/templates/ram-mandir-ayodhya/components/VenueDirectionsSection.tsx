'use client';

import React, { useState } from 'react';
import { Car, Check, Copy, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { isValidHttpUrl, TemplateCustomConfig } from '@utsavly/shared';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';
import {
  resolveContrastTextColor,
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  resolveVenueMapsUrl,
  useScrollReveal,
} from '../config/ramMandirConfig';
import { LotusDivider, SandstonePillarColumn, SectionBackgroundLayers } from './NagaraArchitecture';

export function VenueDirectionsSection({
  config,
  data,
}: {
  config: TemplateCustomConfig;
  data: InvitationRenderData;
}) {
  const { event, venues } = data;
  const { colors, decorations, typography, images, animations, backgrounds } = config;
  const bg = backgrounds.venue;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const primaryMaps = resolveVenueMapsUrl(data);
  const venuePhotoUrl = images.venueImage.url.trim();
  const hasVenueInfo =
    venues.length > 0 ||
    Boolean(event.primaryVenueName || event.city || primaryMaps || event.directionsNotes || event.parkingNotes);

  if (!hasVenueInfo) return null;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section
      id="venue-section"
      ref={reveal.ref}
      aria-labelledby="rma-venue-heading"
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
            <Navigation className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
            <span>Wedding Venue &amp; Directions</span>
          </div>
          <h2
            id="rma-venue-heading"
            className="mt-1"
            style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.9)}
          >
            Venue &amp; Arrival Guide
          </h2>
          <LotusDivider
            accentColor={colors.borderColor}
            primaryColor={colors.buttonColor}
            showLotus={decorations.lotusMotifs}
          />
        </div>

        <div className="mt-6 flex items-stretch justify-center gap-2 sm:gap-4">
          {decorations.carvedPillars && (
            <SandstonePillarColumn
              side="left"
              sandstoneColor={colors.secondaryBackground}
              accentColor={colors.borderColor}
              primaryColor={colors.buttonColor}
              customImageUrl={images.sideDecorImage.url}
            />
          )}

          <div className="flex-1 space-y-4">
            {venuePhotoUrl && (
              <div
                className="overflow-hidden rounded-2xl border-2 shadow-md"
                style={{ borderColor: colors.borderColor }}
              >
                <img
                  src={venuePhotoUrl}
                  alt={event.primaryVenueName || 'Wedding Venue'}
                  loading="lazy"
                  className="max-h-72 w-full"
                  style={{
                    objectFit: images.venueImage.fitMode === 'fit' ? 'contain' : 'cover',
                    objectPosition: `${images.venueImage.focalX}% ${images.venueImage.focalY}%`,
                  }}
                />
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {(venues.length === 0 || primaryMaps || event.directionsNotes || event.parkingNotes) &&
                (event.primaryVenueName || event.city || primaryMaps) && (
                  <article
                    className={`rma-temple-card flex flex-col justify-between p-5 sm:p-6 ${
                      venues.length === 0 ? 'md:col-span-2' : ''
                    }`}
                    style={{
                      backgroundColor: colors.sectionBackground,
                      borderColor: colors.borderColor,
                    }}
                  >
                    <div>
                      <span
                        className="text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: colors.headingColor }}
                      >
                        Primary Wedding Venue
                      </span>
                      <h3
                        className="mt-1"
                        style={resolveTypographyStyle(
                          typography.eventTitle,
                          colors.eventTitleColor,
                          1.4,
                        )}
                      >
                        {event.primaryVenueName || event.city || 'Wedding Venue'}
                      </h3>
                      {event.primaryVenueName && event.city && (
                        <p className="mt-1 text-sm" style={{ color: colors.bodyTextColor }}>
                          {event.city}
                        </p>
                      )}
                      {event.directionsNotes && (
                        <p
                          className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed"
                          style={{ color: colors.bodyTextColor }}
                        >
                          <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: colors.iconColor }} />
                          <span>{event.directionsNotes}</span>
                        </p>
                      )}
                      {event.parkingNotes && (
                        <p
                          className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed"
                          style={{ color: colors.bodyTextColor }}
                        >
                          <Car className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: colors.iconColor }} />
                          <span>{event.parkingNotes}</span>
                        </p>
                      )}
                    </div>

                    <div
                      className="mt-4 flex flex-wrap gap-2 border-t pt-3"
                      style={{ borderColor: `${colors.borderColor}55` }}
                    >
                      {primaryMaps && (
                        <a
                          href={primaryMaps}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                          style={{
                            backgroundColor: colors.buttonColor,
                            color: resolveContrastTextColor(colors.buttonColor),
                          }}
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          {event.directionsLabel?.trim() || 'Get Directions'}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {(event.primaryVenueName || event.city) && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              'primary-venue',
                              [event.primaryVenueName, event.city].filter(Boolean).join(', '),
                            )
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                          style={{
                            borderColor: colors.borderColor,
                            color: colors.headingColor,
                          }}
                        >
                          {copiedId === 'primary-venue' ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy Address
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                )}

              {venues.map((v) => {
                const fullAddress = [v.addressLine, v.city, v.state].filter(Boolean).join(', ');
                const vMap = isValidHttpUrl(v.googleMapsUrl) ? v.googleMapsUrl!.trim() : null;
                return (
                  <article
                    key={v.id}
                    className="rma-temple-card flex flex-col justify-between p-5 sm:p-6"
                    style={{
                      backgroundColor: colors.sectionBackground,
                      borderColor: colors.borderColor,
                    }}
                  >
                    <div>
                      <h3
                        style={resolveTypographyStyle(
                          typography.eventTitle,
                          colors.eventTitleColor,
                          1.35,
                        )}
                      >
                        {v.name}
                      </h3>
                      <p
                        className="mt-1.5 flex items-start gap-1.5 text-xs sm:text-sm"
                        style={{ color: colors.bodyTextColor }}
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: colors.iconColor }} />
                        <span>{fullAddress}</span>
                      </p>
                      {v.landmark && (
                        <p className="mt-2 text-xs" style={{ color: colors.bodyTextColor }}>
                          <strong>Landmark:</strong> {v.landmark}
                        </p>
                      )}
                      {v.parkingNotes && (
                        <p className="mt-1.5 text-xs" style={{ color: colors.bodyTextColor }}>
                          <strong>Parking:</strong> {v.parkingNotes}
                        </p>
                      )}
                    </div>

                    <div
                      className="mt-4 flex flex-wrap gap-2 border-t pt-3"
                      style={{ borderColor: `${colors.borderColor}55` }}
                    >
                      {vMap && (
                        <a
                          href={vMap}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                          style={{
                            backgroundColor: colors.buttonColor,
                            color: resolveContrastTextColor(colors.buttonColor),
                          }}
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Open Maps
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopy(v.id, `${v.name}, ${fullAddress}`)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                        style={{
                          borderColor: colors.borderColor,
                          color: colors.headingColor,
                        }}
                      >
                        {copiedId === v.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy Address
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {decorations.carvedPillars && (
            <SandstonePillarColumn
              side="right"
              sandstoneColor={colors.secondaryBackground}
              accentColor={colors.borderColor}
              primaryColor={colors.buttonColor}
              customImageUrl={images.sideDecorImage.url}
            />
          )}
        </div>
      </div>
    </section>
  );
}
