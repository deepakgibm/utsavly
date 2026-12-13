'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  getStandardThemePalette,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  STANDARD_THEME_SUBTITLE,
} from '@utsavly/shared';
import { Eye, Sparkles } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { InvitationRenderer } from '@/components/themes/InvitationRenderer';
import { Badge, Button, ModalDialog } from '@/components/ui';

const SIGNATURE_THEME = {
  id: STANDARD_THEME_SLUG,
  slug: STANDARD_THEME_SLUG,
  name: `${STANDARD_THEME_NAME} – ${STANDARD_THEME_SUBTITLE}`,
  category: 'SIGNATURE EDITION',
  description:
    'Velvet emerald, Carrara marble paper, antique gold filigree arches, jasmine & damask rose florals, 3D keepsake box reveal, pull-to-unroll ceremony scroll, and reception showcase.',
  previewImageUrl: '/images/themes/royal-mughal-emerald.svg',
  defaultPalette: getStandardThemePalette(),
};

export default function TemplatesPage() {
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
            Signature Invitation Design
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
            {STANDARD_THEME_NAME} — {STANDARD_THEME_SUBTITLE}
          </h1>
          <p className="mt-4 text-base text-ink-700">
            One timeless design language across every HamarUtsav invitation: deep emerald velvet, antique gold filigree, Carrara marble ivory paper, sacred crests, and customizable card backgrounds.
          </p>
        </div>

        <div className="mt-10">
          <article className="grid overflow-hidden rounded-3xl border border-ivory-300 bg-white shadow-card md:grid-cols-12">
            <div className="relative min-h-[280px] bg-ivory-100 md:col-span-6">
              <img
                src={SIGNATURE_THEME.previewImageUrl}
                alt={`${SIGNATURE_THEME.name} invitation preview`}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-4 top-4 rounded-full bg-[#084c3e] px-3.5 py-1 text-xs font-semibold text-[#f4da93] shadow">
                Standard Platform Design
              </span>
            </div>

            <div className="flex flex-col justify-between p-7 md:col-span-6">
              <div>
                <Badge variant="gold">{SIGNATURE_THEME.category}</Badge>
                <h2 className="mt-3 font-serif text-3xl font-semibold text-[#084c3e]">
                  {SIGNATURE_THEME.name}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-700">
                  {SIGNATURE_THEME.description}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {[
                    { hex: '#084c3e', label: 'Primary Emerald' },
                    { hex: '#b8892f', label: 'Antique Gold' },
                    { hex: '#fbf7ee', label: 'Carrara Ivory' },
                    { hex: '#d8a7a0', label: 'Rose Accent' },
                  ].map((sw) => (
                    <span
                      key={sw.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ivory-300 bg-ivory-50 px-2.5 py-1 text-xs font-medium text-ink-800"
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: sw.hex }}
                      />
                      {sw.label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-ivory-200 pt-5">
                <Button
                  variant="outline"
                  onClick={() => setPreviewOpen(true)}
                  className="flex-1"
                >
                  <Eye className="h-4 w-4" /> Live Preview
                </Button>
                <Link
                  href="/register"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#084c3e] px-4 text-sm font-medium text-[#fffdf8] hover:bg-[#042c24]"
                >
                  <Sparkles className="h-4 w-4" /> Use This Design
                </Link>
              </div>
            </div>
          </article>
        </div>
      </main>

      <ModalDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`${SIGNATURE_THEME.name} — Live Preview`}
        maxWidthClass="max-w-3xl"
      >
        <div className="overflow-hidden rounded-2xl border border-ivory-300">
          <InvitationRenderer
            compact
            data={{
              event: {
                eventType: 'WEDDING',
                title: 'Rahul & Priya Wedding',
                hostNames: 'Kapoor & Mehta Families',
                honoreePrimaryName: 'Rahul',
                honoreeSecondaryName: 'Priya',
                familyNames: 'With love from both families & elders',
                startDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                endDate: new Date(Date.now() + 32 * 86400000).toISOString(),
                timezone: 'Asia/Kolkata',
                city: 'Jaipur',
                primaryVenueName: 'Heritage Courtyard',
              },
              design: {
                themeSlug: SIGNATURE_THEME.slug,
                headline: 'Shubh Vivah',
                subheadline: 'Together with family and friends',
                coupleOrHostNames: 'Rahul & Priya',
                invitationMessage:
                  'We warmly invite your household to share in our joy, blessings, and celebratory feast.',
                customPalette: SIGNATURE_THEME.defaultPalette,
              },
              household: { householdName: 'Sharma Family', maxAttendees: 3 },
              functions: [
                {
                  id: 'fn-demo',
                  title: 'Wedding Ceremony & Grand Reception',
                  functionDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                  startTime: '18:30',
                  venueName: 'Heritage Courtyard, Jaipur',
                  dressCode: 'Traditional Silk & Emerald Accents',
                },
              ],
              venues: [
                {
                  id: 'v-demo',
                  name: 'Heritage Courtyard',
                  addressLine: 'Civil Lines',
                  city: 'Jaipur',
                },
              ],
              announcements: [],
              gifts: [],
            }}
          />
        </div>
      </ModalDialog>

      <SiteFooter />
    </div>
  );
}
