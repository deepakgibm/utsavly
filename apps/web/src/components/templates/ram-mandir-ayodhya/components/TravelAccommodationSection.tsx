'use client';

import React from 'react';
import {
  BedDouble,
  Bus,
  Calendar,
  Car,
  Clock,
  ExternalLink,
  HeartHandshake,
  Luggage,
  MapPin,
  Phone,
  Plane,
  TrainFront,
  Users,
} from 'lucide-react';
import {
  HostTravelEntry,
  isValidHttpUrl,
  TemplateCustomConfig,
} from '@utsavly/shared';
import {
  resolveContrastTextColor,
  resolveSectionBgContainerStyle,
  resolveTypographyStyle,
  useScrollReveal,
} from '../config/ramMandirConfig';
import { LotusDivider, SectionBackgroundLayers } from './NagaraArchitecture';

function TransportIcon({
  mode,
  color,
}: {
  mode: HostTravelEntry['transportMode'];
  color: string;
}) {
  switch (mode) {
    case 'FLIGHT':
      return <Plane className="h-4 w-4" style={{ color }} />;
    case 'TRAIN':
      return <TrainFront className="h-4 w-4" style={{ color }} />;
    case 'BUS':
      return <Bus className="h-4 w-4" style={{ color }} />;
    case 'CAR':
      return <Car className="h-4 w-4" style={{ color }} />;
    default:
      return <Luggage className="h-4 w-4" style={{ color }} />;
  }
}

export function TravelAccommodationSection({
  config,
  travelNotes,
  hospitalityMessage,
  showTravel,
  showHospitality,
  showAccommodation,
  showPickupDrop,
}: {
  config: TemplateCustomConfig;
  travelNotes?: string | null;
  hospitalityMessage?: string | null;
  showTravel: boolean;
  showHospitality: boolean;
  showAccommodation: boolean;
  showPickupDrop: boolean;
}) {
  const { colors, decorations, typography, travelEntries, accommodations, animations, backgrounds } = config;
  const bg = backgrounds.travel;
  const reveal = useScrollReveal(animations.enabled && animations.scrollReveal);

  const hasTravelCards = showTravel && travelEntries.length > 0;
  const hasTravelNotes = showTravel && Boolean(travelNotes?.trim());
  const hasAccommodationCards = (showAccommodation || showHospitality) && accommodations.length > 0;
  const hasHospitalityBanner =
    (showHospitality || showAccommodation || showPickupDrop) && Boolean(hospitalityMessage?.trim());

  // Do not show empty travel sections
  if (!hasTravelCards && !hasTravelNotes && !hasAccommodationCards && !hasHospitalityBanner) {
    return null;
  }

  return (
    <section
      id="travel-section"
      ref={reveal.ref}
      aria-labelledby="rma-travel-heading"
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
            <HeartHandshake className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
            <span>Guest Hospitality &amp; Journey</span>
          </div>
          <h2
            id="rma-travel-heading"
            className="mt-1"
            style={resolveTypographyStyle(typography.heading, colors.headingColor, 1.9)}
          >
            Travel &amp; Accommodation
          </h2>
          <LotusDivider
            accentColor={colors.borderColor}
            primaryColor={colors.buttonColor}
            showLotus={decorations.lotusMotifs}
          />
        </div>

        {(hasTravelNotes || hasHospitalityBanner) && (
          <div
            className="rma-temple-card mt-5 space-y-3 p-5 sm:p-6"
            style={{
              backgroundColor: colors.primaryBackground,
              borderColor: colors.borderColor,
            }}
          >
            {hasTravelNotes && (
              <div>
                <h3
                  className="text-sm font-semibold uppercase tracking-wider"
                  style={{ color: colors.headingColor }}
                >
                  Travel Guidance
                </h3>
                <p
                  className="mt-1.5 whitespace-pre-line text-sm leading-relaxed"
                  style={{ color: colors.bodyTextColor }}
                >
                  {travelNotes}
                </p>
              </div>
            )}
            {hasHospitalityBanner && (
              <div>
                <h3
                  className="text-sm font-semibold uppercase tracking-wider"
                  style={{ color: colors.headingColor }}
                >
                  Hospitality &amp; Pickup Notes
                </h3>
                <p
                  className="mt-1.5 whitespace-pre-line text-sm leading-relaxed"
                  style={{ color: colors.bodyTextColor }}
                >
                  {hospitalityMessage}
                </p>
              </div>
            )}
          </div>
        )}

        {hasTravelCards && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {travelEntries.map((entry) => {
              const mapLink = isValidHttpUrl(entry.mapUrl) ? entry.mapUrl!.trim() : null;
              return (
                <article
                  key={entry.id}
                  className="rma-temple-card flex flex-col justify-between p-5"
                  style={{
                    backgroundColor: colors.sectionBackground,
                    borderColor: colors.borderColor,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: colors.primaryBackground,
                          borderColor: `${colors.borderColor}88`,
                          color: colors.headingColor,
                        }}
                      >
                        <TransportIcon mode={entry.transportMode} color={colors.iconColor} />
                        {entry.transportMode}
                      </span>
                      {entry.carrierNumber && (
                        <span
                          className="text-xs font-semibold"
                          style={{ color: colors.headingColor }}
                        >
                          #{entry.carrierNumber}
                        </span>
                      )}
                    </div>

                    <h3
                      className="mt-3"
                      style={resolveTypographyStyle(
                        typography.eventTitle,
                        colors.eventTitleColor,
                        1.35,
                      )}
                    >
                      {entry.transportName || `${entry.transportMode} Itinerary`}
                    </h3>

                    {(entry.departureLocation || entry.arrivalLocation) && (
                      <p
                        className="mt-2 flex items-start gap-1.5 text-xs font-medium sm:text-sm"
                        style={{ color: colors.bodyTextColor }}
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: colors.iconColor }} />
                        <span>
                          {[entry.departureLocation, entry.arrivalLocation]
                            .filter(Boolean)
                            .join(' → ')}
                        </span>
                      </p>
                    )}

                    <div
                      className="mt-3 grid grid-cols-1 gap-2 rounded-xl border p-3 text-xs sm:grid-cols-2"
                      style={{
                        backgroundColor: colors.primaryBackground,
                        borderColor: `${colors.borderColor}55`,
                        color: colors.bodyTextColor,
                      }}
                    >
                      {(entry.departureDate || entry.departureTime) && (
                        <div>
                          <p className="font-semibold" style={{ color: colors.headingColor }}>
                            Departure
                          </p>
                          <p className="mt-0.5 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
                            {[entry.departureDate, entry.departureTime].filter(Boolean).join(' • ')}
                          </p>
                        </div>
                      )}
                      {(entry.arrivalDate || entry.arrivalTime) && (
                        <div>
                          <p className="font-semibold" style={{ color: colors.headingColor }}>
                            Arrival
                          </p>
                          <p className="mt-0.5 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
                            {[entry.arrivalDate, entry.arrivalTime].filter(Boolean).join(' • ')}
                          </p>
                        </div>
                      )}
                    </div>

                    <p
                      className="mt-2.5 flex items-center gap-1.5 text-xs font-medium"
                      style={{ color: colors.bodyTextColor }}
                    >
                      <Users className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
                      Travellers: {entry.travellersCount}
                    </p>

                    {entry.instructions && (
                      <p
                        className="mt-2 text-xs leading-relaxed"
                        style={{ color: colors.bodyTextColor }}
                      >
                        {entry.instructions}
                      </p>
                    )}
                  </div>

                  {mapLink && (
                    <div className="mt-4 pt-2">
                      <a
                        href={mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor: colors.buttonColor,
                          color: resolveContrastTextColor(colors.buttonColor),
                        }}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Navigation Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {hasAccommodationCards && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {accommodations.map((acc) => {
              const mapLink = isValidHttpUrl(acc.mapUrl) ? acc.mapUrl!.trim() : null;
              return (
                <article
                  key={acc.id}
                  className="rma-temple-card flex flex-col justify-between p-5"
                  style={{
                    backgroundColor: colors.sectionBackground,
                    borderColor: colors.borderColor,
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-4 w-4" style={{ color: colors.iconColor }} />
                      <span
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: colors.headingColor }}
                      >
                        Guest Accommodation
                      </span>
                    </div>

                    <h3
                      className="mt-2"
                      style={resolveTypographyStyle(
                        typography.eventTitle,
                        colors.eventTitleColor,
                        1.35,
                      )}
                    >
                      {acc.hotelName}
                    </h3>

                    {acc.hotelAddress && (
                      <p
                        className="mt-1.5 flex items-start gap-1.5 text-xs sm:text-sm"
                        style={{ color: colors.bodyTextColor }}
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: colors.iconColor }} />
                        <span>{acc.hotelAddress}</span>
                      </p>
                    )}

                    <div
                      className="mt-3 grid grid-cols-2 gap-2 rounded-xl border p-3 text-xs"
                      style={{
                        backgroundColor: colors.primaryBackground,
                        borderColor: `${colors.borderColor}55`,
                        color: colors.bodyTextColor,
                      }}
                    >
                      <div>
                        <p className="font-semibold" style={{ color: colors.headingColor }}>
                          Check-In
                        </p>
                        <p>{[acc.checkInDate, acc.checkInTime].filter(Boolean).join(' • ') || 'As scheduled'}</p>
                      </div>
                      <div>
                        <p className="font-semibold" style={{ color: colors.headingColor }}>
                          Check-Out
                        </p>
                        <p>{acc.checkOutDate || 'As scheduled'}</p>
                      </div>
                      <div>
                        <p className="font-semibold" style={{ color: colors.headingColor }}>
                          Rooms Reserved
                        </p>
                        <p>{acc.roomsCount}</p>
                      </div>
                      <div>
                        <p className="font-semibold" style={{ color: colors.headingColor }}>
                          Guests
                        </p>
                        <p>{acc.guestsCount}</p>
                      </div>
                    </div>

                    {acc.contactDetails && (
                      <p
                        className="mt-2.5 flex items-center gap-1.5 text-xs font-medium"
                        style={{ color: colors.bodyTextColor }}
                      >
                        <Phone className="h-3.5 w-3.5" style={{ color: colors.iconColor }} />
                        {acc.contactDetails}
                      </p>
                    )}
                  </div>

                  {mapLink && (
                    <div className="mt-4 pt-2">
                      <a
                        href={mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor: colors.buttonColor,
                          color: resolveContrastTextColor(colors.buttonColor),
                        }}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Hotel Directions
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
