'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, MapPin, Navigation } from 'lucide-react';
import { isValidHttpUrl } from '@utsavly/shared';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';
import {
  resolvePrimaryMapsUrl,
  ROYAL_MUGHAL_EMERALD_PALETTE,
} from '../config/royalMughalEmeraldConfig';

export function Location({ data }: { data: InvitationRenderData }) {
  const { event, venues } = data;
  const routeRef = useRef<SVGPathElement | null>(null);
  const [routeVisible, setRouteVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const node = routeRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setRouteVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRouteVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const primaryVenue = venues[0];
  const venueHeading = primaryVenue?.name || event.primaryVenueName || 'Celebration Venue';
  const addressParts = [
    primaryVenue?.addressLine,
    primaryVenue?.city || event.city,
    primaryVenue?.state,
  ].filter(Boolean);
  const formattedAddress = addressParts.join(', ');
  const mapsUrl = resolvePrimaryMapsUrl(data);

  const handleCopyAddress = async () => {
    const copyText = [venueHeading, formattedAddress].filter(Boolean).join(', ');
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Ignore clipboard failures on non-HTTPS previews
    }
  };

  return (
    <section
      id="venue-section"
      aria-labelledby="rme-location-heading"
      className="px-4 py-10 sm:py-14"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p
          className="text-xs font-semibold uppercase tracking-[0.24em]"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
        >
          Destination &amp; Directions
        </p>
        <h2
          id="rme-location-heading"
          className="rme-serif mt-1 text-3xl font-semibold sm:text-4xl"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
        >
          Location &amp; Venues
        </h2>

        <div className="rme-section-card mx-auto mt-6 overflow-hidden p-6 sm:p-8">
          {/* Stylized Mughal Arch Map Illustration */}
          <div className="mx-auto max-w-sm rounded-[140px_140px_20px_20px] border border-[#b8892f]/45 bg-[#fbf7ee] px-6 py-6">
            <svg
              aria-hidden="true"
              viewBox="0 0 280 120"
              className="mx-auto h-24 w-full max-w-[260px]"
              fill="none"
            >
              <circle cx="42" cy="86" r="6" fill="#d8a7a0" stroke="#0b5d4b" strokeWidth="2" />
              <path
                ref={routeRef}
                d="M42 86 C86 82 98 38 148 48 C190 56 206 28 238 30"
                stroke="#0b5d4b"
                strokeWidth="3"
                strokeLinecap="round"
                className={`rme-route-path ${routeVisible ? 'is-visible' : ''}`}
              />
              <circle cx="238" cy="30" r="8" fill="#b8892f" stroke="#fffdf8" strokeWidth="2" />
              <circle cx="238" cy="30" r="3" fill="#063b2f" />
            </svg>

            <h3
              className="rme-serif mt-2 text-2xl font-bold"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
            >
              {venueHeading}
            </h3>

            {formattedAddress && (
              <p
                className="mt-1.5 text-sm leading-relaxed"
                style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
              >
                {formattedAddress}
              </p>
            )}

            {primaryVenue?.landmark && (
              <p
                className="mt-1 text-xs font-medium"
                style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
              >
                Landmark: {primaryVenue.landmark}
              </p>
            )}
          </div>

          {(event.directionsNotes || event.parkingNotes || primaryVenue?.parkingNotes) && (
            <div className="mx-auto mt-5 max-w-xl space-y-1.5 text-xs leading-relaxed text-[#585348]">
              {event.directionsNotes && <p>{event.directionsNotes}</p>}
              {(event.parkingNotes || primaryVenue?.parkingNotes) && (
                <p>
                  <strong className="text-[#0b5d4b]">Parking:</strong>{' '}
                  {event.parkingNotes || primaryVenue?.parkingNotes}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rme-btn-primary"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>{event.directionsLabel?.trim() || 'Get Directions'}</span>
              </a>
            )}

            {(formattedAddress || venueHeading) && (
              <button
                type="button"
                onClick={handleCopyAddress}
                className="rme-btn-outline"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Address Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>
            )}
          </div>

          {copied && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 text-xs font-semibold"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
            >
              Venue address copied to your clipboard.
            </p>
          )}

          {venues.length > 1 && (
            <div className="mt-7 grid gap-3 border-t border-[#b8892f]/25 pt-5 text-left sm:grid-cols-2">
              {venues.slice(1).map((venue) => {
                const vMap = isValidHttpUrl(venue.googleMapsUrl) ? venue.googleMapsUrl!.trim() : null;
                return (
                  <div
                    key={venue.id}
                    className="rounded-xl border border-[#b8892f]/30 bg-[#fbf7ee] p-3.5"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-[#0b5d4b]">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{venue.name}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#585348]">
                      {[venue.addressLine, venue.city, venue.state].filter(Boolean).join(', ')}
                    </p>
                    {vMap && (
                      <a
                        href={vMap}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex text-xs font-semibold text-[#0b5d4b] underline underline-offset-4"
                      >
                        Directions
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
