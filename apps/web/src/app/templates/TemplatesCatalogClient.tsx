'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  getRamMandirThemePalette,
  getStandardThemePalette,
  RAM_MANDIR_THEME_META,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  STANDARD_THEME_SUBTITLE,
} from '@utsavly/shared';
import { Eye, Sparkles } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { InvitationRenderer } from '@/components/themes/InvitationRenderer';
import { Badge, Button, ModalDialog } from '@/components/ui';

const TEMPLATES_CATALOG = [
  {
    id: RAM_MANDIR_THEME_META.slug,
    slug: RAM_MANDIR_THEME_META.slug,
    name: RAM_MANDIR_THEME_META.name,
    subtitle: RAM_MANDIR_THEME_META.subtitle,
    badgeLabel: 'Featured Wedding Theme',
    category: 'TRADITIONAL ARCHITECTURAL',
    description:
      'Inspired by Shri Ram Janmabhoomi Mandir, Ayodhya: Nagara-style sandstone arches, carved pillars, marigold & lotus floral motifs, optional Sanskrit shloka & Hindi invitation, customizable 4 colour variations, and interactive temple entrance.',
    previewImageUrl: RAM_MANDIR_THEME_META.previewImageUrl,
    defaultPalette: getRamMandirThemePalette(),
    swatches: [
      { hex: '#D97732', label: 'Primary Saffron' },
      { hex: '#E9D5B0', label: 'Ayodhya Sandstone' },
      { hex: '#F9F3E7', label: 'Warm Ivory' },
      { hex: '#B58A42', label: 'Antique Gold' },
      { hex: '#7C2923', label: 'Temple Red' },
    ],
  },
  {
    id: STANDARD_THEME_SLUG,
    slug: STANDARD_THEME_SLUG,
    name: `${STANDARD_THEME_NAME} – ${STANDARD_THEME_SUBTITLE}`,
    subtitle: STANDARD_THEME_SUBTITLE,
    badgeLabel: 'Signature Classic',
    category: 'SIGNATURE EDITION',
    description:
      'Velvet emerald, Carrara marble paper, antique gold filigree arches, jasmine & damask rose florals, 3D keepsake box reveal, pull-to-unroll ceremony scroll, and reception showcase.',
    previewImageUrl: '/images/themes/royal-mughal-emerald.svg',
    defaultPalette: getStandardThemePalette(),
    swatches: [
      { hex: '#084c3e', label: 'Primary Emerald' },
      { hex: '#b8892f', label: 'Antique Gold' },
      { hex: '#fbf7ee', label: 'Carrara Ivory' },
      { hex: '#d8a7a0', label: 'Rose Accent' },
    ],
  },
];

export function TemplatesCatalogClient() {
  const [previewThemeSlug, setPreviewThemeSlug] = useState<string | null>(null);
  const activePreviewTheme =
    TEMPLATES_CATALOG.find((t) => t.slug === previewThemeSlug) ?? TEMPLATES_CATALOG[0];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
            Curated Indian Wedding Templates
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
            Ram Mandir – Ayodhya &amp; Signature Designs
          </h1>
          <p className="mt-4 text-base text-ink-700">
            Begin with our featured Ram Mandir – Ayodhya royal temple architecture or choose the classic Emerald &amp; Ivory Signature Marble &amp; Gold edition. Every invitation supports full customization, live preview, and personalized household links.
          </p>
        </div>

        <div className="mt-10 grid gap-8">
          {TEMPLATES_CATALOG.map((themeItem) => (
            <article
              key={themeItem.slug}
              data-testid={`template-card-${themeItem.slug}`}
              className="grid overflow-hidden rounded-3xl border border-ivory-300 bg-white shadow-card md:grid-cols-12"
            >
              <div className="relative min-h-[280px] bg-ivory-100 md:col-span-6">
                <img
                  src={themeItem.previewImageUrl}
                  alt={`${themeItem.name} invitation preview`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-[#7C2923] px-3.5 py-1 text-xs font-semibold text-[#F9F3E7] shadow">
                  {themeItem.badgeLabel}
                </span>
              </div>

              <div className="flex flex-col justify-between p-7 md:col-span-6">
                <div>
                  <Badge variant="gold">{themeItem.category}</Badge>
                  <h2 className="mt-3 font-serif text-3xl font-semibold text-maroon-900">
                    {themeItem.name}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-700">
                    {themeItem.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {themeItem.swatches.map((sw) => (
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
                    onClick={() => setPreviewThemeSlug(themeItem.slug)}
                    className="flex-1"
                  >
                    <Eye className="h-4 w-4" /> Live Preview
                  </Button>
                  <Link
                    href="/register"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-maroon-800 px-4 text-sm font-medium text-white hover:bg-maroon-900"
                  >
                    <Sparkles className="h-4 w-4" /> Use This Design
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      <ModalDialog
        open={Boolean(previewThemeSlug)}
        onClose={() => setPreviewThemeSlug(null)}
        title={`${activePreviewTheme.name} — Live Preview`}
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
                themeSlug: activePreviewTheme.slug,
                headline: 'Shubh Vivah',
                subheadline: 'Together with family and friends',
                coupleOrHostNames: 'Rahul & Priya',
                invitationMessage:
                  'We warmly invite your household to share in our joy, blessings, and celebratory feast.',
                customPalette: activePreviewTheme.defaultPalette,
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
