'use client';

import React from 'react';
import { Calendar, CalendarCheck2, Mail, Navigation, Phone } from 'lucide-react';
import type { SacredCrestType } from '@utsavly/shared';
import { PoweredByFooter } from '@/components/guest/PoweredByFooter';
import { GoldDivider, SacredCrest } from './MughalOrnaments';
import { ROYAL_MUGHAL_EMERALD_PALETTE } from '../config/royalMughalEmeraldConfig';

export function ClosingSection({
  signOffNames,
  guestContactPhone,
  guestContactEmail,
  showContacts = true,
  hasRsvp = false,
  hasFunctions = false,
  primaryMapsUrl = null,
  sacredCrest = 'om',
  monogram = 'A & A',
  showHangingLanterns = true,
}: {
  signOffNames: string;
  guestContactPhone?: string | null;
  guestContactEmail?: string | null;
  showContacts?: boolean;
  hasRsvp?: boolean;
  hasFunctions?: boolean;
  primaryMapsUrl?: string | null;
  sacredCrest?: SacredCrestType;
  monogram?: string;
  showHangingLanterns?: boolean;
}) {
  return (
    <footer
      aria-label="Closing blessings and hospitality contact"
      className="mx-auto max-w-3xl px-4 pb-14 pt-6 text-center"
    >
      <div className="rme-section-card px-6 py-8 sm:px-10">
        <div className="mx-auto mb-3 flex justify-center">
          <SacredCrest crest={sacredCrest} monogram={monogram} className="h-14 w-14" />
        </div>
        <GoldDivider />

        <p
          className="text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
        >
          With Warmth &amp; Blessings
        </p>

        <p
          className="rme-serif mt-2 text-2xl font-semibold sm:text-3xl"
          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
        >
          {signOffNames}
        </p>

        {(hasRsvp || hasFunctions || primaryMapsUrl) && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {hasRsvp && (
              <a href="#rsvp-section" className="rme-btn-outline">
                <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Update RSVP</span>
              </a>
            )}
            {hasFunctions && (
              <a href="#celebrations-section" className="rme-btn-outline">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <span>Celebrations</span>
              </a>
            )}
            {primaryMapsUrl && (
              <a
                href={primaryMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rme-btn-outline"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>Venue Directions</span>
              </a>
            )}
          </div>
        )}

        {showContacts && (guestContactPhone || guestContactEmail) && (
          <div className="mt-6 border-t border-[#b8892f]/25 pt-5">
            <h3
              className="rme-serif text-lg font-semibold"
              style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
            >
              Hospitality &amp; Guest Assistance
            </h3>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-sm text-[#2b2a26]">
              {guestContactPhone && (
                <a
                  href={`tel:${guestContactPhone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }} aria-hidden="true" />
                  <span>{guestContactPhone}</span>
                </a>
              )}
              {guestContactEmail && (
                <a
                  href={`mailto:${guestContactEmail}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }} aria-hidden="true" />
                  <span>{guestContactEmail}</span>
                </a>
              )}
            </div>
          </div>
        )}

        {showHangingLanterns && (
          <div aria-hidden="true" className="mt-6 flex justify-center gap-6">
            <span className="inline-block h-7 w-5 rounded-[42%] border border-[#f4da93] bg-gradient-to-b from-[#f4da93] to-[#b8892f] shadow-[0_0_18px_4px_rgba(244,218,147,0.48)]" />
            <span className="inline-block h-7 w-5 rounded-[42%] border border-[#f4da93] bg-gradient-to-b from-[#f4da93] to-[#b8892f] shadow-[0_0_18px_4px_rgba(244,218,147,0.48)]" />
            <span className="inline-block h-7 w-5 rounded-[42%] border border-[#f4da93] bg-gradient-to-b from-[#f4da93] to-[#b8892f] shadow-[0_0_18px_4px_rgba(244,218,147,0.48)]" />
          </div>
        )}

        <PoweredByFooter
          textColor={ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk}
          accentColor={ROYAL_MUGHAL_EMERALD_PALETTE.emerald}
          className="mt-5"
        />
      </div>
    </footer>
  );
}
