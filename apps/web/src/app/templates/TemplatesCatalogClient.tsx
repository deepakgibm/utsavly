'use client';

import React, { useState } from 'react';
import {
  getRamMandirThemePalette,
  getStandardThemePalette,
  RAM_MANDIR_THEME_META,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  STANDARD_THEME_SUBTITLE,
} from '@utsavly/shared';
import { Eye, Sparkles } from 'lucide-react';
import { ActionLink, MarketingPageShell, PageContainer, PageSection } from '@/components/marketing/MarketingPrimitives';
import { InvitationRenderer } from '@/components/themes/InvitationRenderer';
import { Badge, Button, ModalDialog } from '@/components/ui';
import { trackConversionEvent } from '@/lib/analytics';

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
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'TRADITIONAL ARCHITECTURAL' | 'SIGNATURE EDITION'>('ALL');
  const [previewThemeSlug, setPreviewThemeSlug] = useState<string | null>(null);
  const filteredCatalog =
    selectedCategory === 'ALL'
      ? TEMPLATES_CATALOG
      : TEMPLATES_CATALOG.filter((t) => t.category === selectedCategory);
  const activePreviewTheme =
    TEMPLATES_CATALOG.find((t) => t.slug === previewThemeSlug) ?? TEMPLATES_CATALOG[0];

  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer>
          <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-700">
            Supported Invitation Gallery
          </p>
          <h1 className="hu-display-h1 mt-2 font-serif font-semibold text-plum-950">
            Curated &amp; Signature Invitation Designs
          </h1>
          <p className="mt-4 text-base text-charcoal-700">
            Preview our featured Ram Mandir – Ayodhya architecture edition or the classic Emerald
            &amp; Ivory Signature Marble &amp; Gold design. Every invitation supports full wording
            customization, optional cultural elements, and personalized household links.
          </p>

          <div
            role="group"
            aria-label="Filter invitation templates by category"
            className="mt-6 flex flex-wrap items-center justify-center gap-2"
          >
            {[
              { id: 'ALL', label: 'All Supported Designs' },
              { id: 'TRADITIONAL ARCHITECTURAL', label: 'Architectural & Heritage' },
              { id: 'SIGNATURE EDITION', label: 'Signature Classic' },
            ].map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat.id as typeof selectedCategory)}
                  className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-plum-800 text-white'
                      : 'border border-canvas-300 bg-white text-charcoal-700 hover:bg-mauve-100'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid gap-8">
          {filteredCatalog.map((themeItem) => (
            <article
              key={themeItem.slug}
              data-testid={`template-card-${themeItem.slug}`}
              className="grid overflow-hidden rounded-3xl border border-canvas-300 bg-white shadow-card md:grid-cols-12"
            >
              <div className="relative min-h-[280px] bg-canvas-200 md:col-span-6">
                <img
                  src={themeItem.previewImageUrl}
                  alt={`${themeItem.name} invitation preview`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-plum-900 px-3.5 py-1 text-xs font-semibold text-canvas-100 shadow">
                  {themeItem.badgeLabel}
                </span>
              </div>

              <div className="flex flex-col justify-between p-7 md:col-span-6">
                <div>
                  <Badge variant="plum">{themeItem.category}</Badge>
                  <h2 className="mt-3 font-serif text-3xl font-semibold text-plum-900">
                    {themeItem.name}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-700">
                    {themeItem.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {themeItem.swatches.map((sw) => (
                      <span
                        key={sw.label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-canvas-300 bg-canvas-100 px-2.5 py-1 text-xs font-medium text-charcoal-700"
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

                <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-canvas-200 pt-5">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPreviewThemeSlug(themeItem.slug);
                      trackConversionEvent('gallery_engagement', {
                        theme_slug: themeItem.slug,
                      });
                    }}
                    className="flex-1"
                  >
                    <Eye className="h-4 w-4" /> Live Preview
                  </Button>
                  <ActionLink href="/preview" variant="outline" size="md" className="flex-1">
                    Personalize Names
                  </ActionLink>
                  <ActionLink href="/register" variant="primary" size="md" className="flex-1">
                    <Sparkles className="h-4 w-4" /> Use This Design
                  </ActionLink>
                </div>
              </div>
            </article>
          ))}
          </div>
        </PageContainer>
      </PageSection>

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
    </MarketingPageShell>
  );
}
