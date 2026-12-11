'use client';

import React, { useState } from 'react';
import { isValidHttpUrl } from '@utsavly/shared';
import { BedDouble, Car, Check, Copy, ExternalLink, HeartHandshake, MapPin, Navigation, Plane } from 'lucide-react';

export interface VenueItem {
  id: string;
  name: string;
  addressLine: string;
  city?: string | null;
  state?: string | null;
  googleMapsUrl?: string | null;
  landmark?: string | null;
  parkingNotes?: string | null;
}

export function VenueTravelSection({
  venues,
  primaryVenueName,
  city,
  directionsUrl,
  directionsLabel,
  directionsNotes,
  eventParkingNotes,
  travelNotes,
  hospitalityMessage,
  showVenue = true,
  showTravel = true,
  showHospitality = false,
  showAccommodation = false,
  showPickupDrop = false,
  primaryColor,
  secondaryColor,
  accentColor,
  surfaceColor,
  textColor,
}: {
  venues: VenueItem[];
  primaryVenueName?: string | null;
  city?: string | null;
  directionsUrl?: string | null;
  directionsLabel?: string | null;
  directionsNotes?: string | null;
  eventParkingNotes?: string | null;
  travelNotes?: string | null;
  hospitalityMessage?: string | null;
  showVenue?: boolean;
  showTravel?: boolean;
  showHospitality?: boolean;
  showAccommodation?: boolean;
  showPickupDrop?: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const validEventDirectionsUrl = isValidHttpUrl(directionsUrl) ? directionsUrl!.trim() : null;
  const visibleVenues = showVenue ? venues : [];
  const hasEventVenueCard =
    showVenue &&
    (visibleVenues.length === 0 || Boolean(validEventDirectionsUrl || directionsNotes || eventParkingNotes)) &&
    Boolean(primaryVenueName || city || validEventDirectionsUrl || directionsNotes || eventParkingNotes);
  const hasTravelBlock = showTravel && Boolean(travelNotes && travelNotes.trim());
  const hasHospitalityBlock =
    showHospitality || showAccommodation || showPickupDrop;

  if (visibleVenues.length === 0 && !hasEventVenueCard && !hasTravelBlock && !hasHospitalityBlock) {
    return null;
  }

  const sectionEyebrow =
    (visibleVenues.length > 0 || hasEventVenueCard) && !hasTravelBlock && !hasHospitalityBlock
      ? 'Venue & Directions'
      : hasTravelBlock || hasHospitalityBlock
        ? 'Getting There & Stay'
        : 'Getting There';

  const sectionHeading =
    (visibleVenues.length > 0 || hasEventVenueCard) && hasTravelBlock
      ? 'Venue & Travel Guide'
      : visibleVenues.length > 0 || hasEventVenueCard
        ? 'Venue & Directions'
        : hasTravelBlock
          ? 'Travel Information'
          : 'Guest Hospitality & Stay';

  const sectionSubheading = [
    visibleVenues.length > 0 || hasEventVenueCard ? 'Venue details, directions, and parking' : '',
    hasTravelBlock ? 'arrival guidance' : '',
    hasHospitalityBlock ? 'accommodation & pickup coordination' : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handleCopyAddress = async (id: string, full: string) => {
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  return (
    <section id="venue-section" className="space-y-5 scroll-mt-16">
      <div className="text-center">
        <div
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ color: secondaryColor }}
        >
          <Navigation className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span>{sectionEyebrow}</span>
        </div>
        <h2 className="mt-1 font-serif text-3xl font-semibold" style={{ color: primaryColor }}>
          {sectionHeading}
        </h2>
        {sectionSubheading && (
          <p className="mt-1 text-sm capitalize opacity-75" style={{ color: textColor }}>
            {sectionSubheading}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {hasEventVenueCard && (
          <article
            className={`flex flex-col justify-between rounded-2xl border p-5 shadow-card sm:p-6 ${
              visibleVenues.length === 0 ? 'sm:col-span-2' : ''
            }`}
            style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}66` }}
          >
            <div>
              <div className="flex items-start gap-2.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${accentColor}22`, color: primaryColor }}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: secondaryColor }}>
                    Main Celebration Venue
                  </span>
                  <h3 className="font-serif text-xl font-semibold" style={{ color: primaryColor }}>
                    {primaryVenueName || city || 'Celebration Venue'}
                  </h3>
                  {primaryVenueName && city && (
                    <p className="mt-0.5 text-sm opacity-85" style={{ color: textColor }}>
                      {city}
                    </p>
                  )}
                </div>
              </div>

              {(directionsNotes || eventParkingNotes) && (
                <div className="mt-4 space-y-2 text-xs opacity-85" style={{ color: textColor }}>
                  {directionsNotes && (
                    <p className="flex items-start gap-1.5">
                      <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                      <span>
                        <strong>Location Instructions:</strong> {directionsNotes}
                      </span>
                    </p>
                  )}
                  {eventParkingNotes && (
                    <p className="flex items-start gap-1.5">
                      <Car className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                      <span>
                        <strong>Parking:</strong> {eventParkingNotes}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {(validEventDirectionsUrl || primaryVenueName || city) && (
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-3.5" style={{ borderColor: `${accentColor}33` }}>
                {validEventDirectionsUrl && (
                  <a
                    href={validEventDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Navigation className="h-3.5 w-3.5" style={{ color: accentColor }} />
                    <span>{directionsLabel?.trim() || 'Get Directions'}</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </a>
                )}

                {(primaryVenueName || city) && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyAddress(
                        'primary-event-venue',
                        [primaryVenueName, city].filter(Boolean).join(', '),
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors hover:opacity-80"
                    style={{ borderColor: `${accentColor}66`, color: primaryColor }}
                  >
                    {copiedId === 'primary-event-venue' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Venue</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </article>
        )}

        {visibleVenues.map((v) => {
          const fullAddress = [v.addressLine, v.city, v.state].filter(Boolean).join(', ');
          const mapsUrl = isValidHttpUrl(v.googleMapsUrl) ? v.googleMapsUrl!.trim() : null;

          return (
            <article
              key={v.id}
              className="flex flex-col justify-between rounded-2xl border p-5 shadow-card sm:p-6"
              style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}55` }}
            >
              <div>
                <div className="flex items-start gap-2.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${accentColor}22`, color: primaryColor }}
                  >
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-semibold" style={{ color: primaryColor }}>
                      {v.name}
                    </h3>
                    <p className="mt-1 text-sm opacity-85" style={{ color: textColor }}>
                      {fullAddress}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs opacity-85" style={{ color: textColor }}>
                  {v.landmark && (
                    <p className="flex items-start gap-1.5">
                      <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                      <span>
                        <strong>Nearby Landmark:</strong> {v.landmark}
                      </span>
                    </p>
                  )}
                  {v.parkingNotes && (
                    <p className="flex items-start gap-1.5">
                      <Car className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                      <span>
                        <strong>Parking:</strong> {v.parkingNotes}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-3.5" style={{ borderColor: `${accentColor}33` }}>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Navigation className="h-3.5 w-3.5" style={{ color: accentColor }} />
                    <span>Get Directions</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyAddress(v.id, [v.name, fullAddress].filter(Boolean).join(', '))}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors hover:opacity-80"
                  style={{ borderColor: `${accentColor}66`, color: primaryColor }}
                >
                  {copiedId === v.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}

        {hasTravelBlock && (
          <div
            id="travel-section"
            className="scroll-mt-16 rounded-2xl border p-5 shadow-card sm:col-span-2 sm:p-6"
            style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}55` }}
          >
            <div className="flex items-center gap-2 font-serif text-xl font-semibold" style={{ color: primaryColor }}>
              <Plane className="h-5 w-5" style={{ color: accentColor }} />
              Travel Information &amp; Arrival Notes
            </div>
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed opacity-85" style={{ color: textColor }}>
              {travelNotes}
            </p>
          </div>
        )}

        {hasHospitalityBlock && (
          <div
            id="hospitality-section"
            className="scroll-mt-16 rounded-2xl border p-5 shadow-card sm:col-span-2 sm:p-6"
            style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}55` }}
          >
            <div className="flex items-center gap-2 font-serif text-xl font-semibold" style={{ color: primaryColor }}>
              <HeartHandshake className="h-5 w-5" style={{ color: accentColor }} />
              Guest Hospitality &amp; Stay Arrangements
            </div>

            {hospitalityMessage && hospitalityMessage.trim() && (
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed opacity-85" style={{ color: textColor }}>
                {hospitalityMessage}
              </p>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {showAccommodation && (
                <div
                  className="rounded-xl border p-4"
                  style={{ borderColor: `${accentColor}44`, backgroundColor: `${accentColor}12` }}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: primaryColor }}>
                    <BedDouble className="h-4 w-4" style={{ color: accentColor }} />
                    Accommodation Details
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-85" style={{ color: textColor }}>
                    Our hospitality desk will arrange comfortable hotel stays for outstation guests. Kindly share your preferences in the RSVP below.
                  </p>
                </div>
              )}
              {showPickupDrop && (
                <div
                  className="rounded-xl border p-4"
                  style={{ borderColor: `${accentColor}44`, backgroundColor: `${accentColor}12` }}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: primaryColor }}>
                    <Car className="h-4 w-4" style={{ color: accentColor }} />
                    Pickup &amp; Drop Service
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-85" style={{ color: textColor }}>
                    Complimentary airport, railway station, and venue shuttle transfers can be coordinated based on your arrival details.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
