'use client';

import React, { useMemo, useState } from 'react';
import {
  getRamMandirThemePalette,
  getStandardThemePalette,
  normalizeGuestExperienceConfig,
  RAM_MANDIR_THEME_META,
  RAM_MANDIR_THEME_SLUG,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  STANDARD_THEME_SUBTITLE,
} from '@utsavly/shared';
import { ArrowRight, CalendarHeart, MessageSquareQuote, Sparkles } from 'lucide-react';
import { LeadCaptureForm } from '@/components/marketing/LeadCaptureForm';
import {
  ActionLink,
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';
import { InvitationRenderData, InvitationRenderer } from '@/components/themes/InvitationRenderer';
import { Badge, Button, Card, Input, ModalDialog } from '@/components/ui';
import { trackConversionEvent } from '@/lib/analytics';

export function PreviewStudioClient() {
  const [brideName, setBrideName] = useState('Ananya');
  const [groomName, setGroomName] = useState('Kabir');
  const [weddingDate, setWeddingDate] = useState('2027-01-24');
  const [themeSlug, setThemeSlug] = useState<string>(STANDARD_THEME_SLUG);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const safeBride = brideName.trim() || 'Ananya';
  const safeGroom = groomName.trim() || 'Kabir';
  const formattedIso = useMemo(() => {
    const parsed = new Date(`${weddingDate || '2027-01-24'}T18:00:00+05:30`);
    return Number.isNaN(parsed.getTime()) ? '2027-01-24T12:30:00.000Z' : parsed.toISOString();
  }, [weddingDate]);

  const previewData: InvitationRenderData = useMemo(
    () => ({
      event: {
        eventType: 'WEDDING',
        title: `${safeBride} & ${safeGroom} Wedding`,
        hostNames: 'Together with our families',
        honoreePrimaryName: safeBride,
        honoreeSecondaryName: safeGroom,
        familyNames: 'With love and warm blessings from both families',
        startDate: formattedIso,
        mainEventDate: formattedIso,
        endDate: formattedIso,
        timezone: 'Asia/Kolkata',
        city: 'Udaipur',
        primaryVenueName: 'The Courtyard Palace',
      },
      design: {
        themeSlug,
        headline: 'Shubh Vivah',
        subheadline: 'With warm family blessings',
        coupleOrHostNames: `${safeBride} & ${safeGroom}`,
        invitationMessage: `Together with our families, ${safeBride} and ${safeGroom} warmly invite your household to share in our joy and celebration.`,
        coverImageUrl: '/images/hero-indian-wedding.jpg',
        customPalette:
          themeSlug === RAM_MANDIR_THEME_SLUG
            ? getRamMandirThemePalette()
            : getStandardThemePalette(),
      },
      guestConfig: normalizeGuestExperienceConfig(
        {
          sections: {
            showEnvelopeAnimation: false,
            showCoupleHandsAnimation: false,
            showGaneshBlessing: themeSlug === RAM_MANDIR_THEME_SLUG,
            showMainCover: true,
            showFunctions: true,
          },
        },
        'WEDDING',
      ),
      household: { householdName: 'Guest Family', maxAttendees: 4 },
      functions: [
        {
          id: 'preview-fn-1',
          title: 'Wedding Ceremony & Celebration Dinner',
          functionDate: formattedIso,
          startTime: '18:30',
          venueName: 'The Courtyard Palace, Udaipur',
          dressCode: 'Festive Silk & Evening Elegance',
        },
      ],
      venues: [
        {
          id: 'preview-venue-1',
          name: 'The Courtyard Palace',
          addressLine: 'Heritage Lakefront Road',
          city: 'Udaipur',
        },
      ],
      announcements: [],
      gifts: [],
    }),
    [safeBride, safeGroom, formattedIso, themeSlug],
  );

  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer>
          <SectionHeader
            titleAs="h1"
            eyebrow="Instant No-Login Preview"
            title="Preview your personalized invitation in seconds"
            description="Enter your names and celebration date to test how your interactive invitation looks—no account required until you are ready to save, customize, and share."
          />

          <div className="mt-12 grid items-start gap-8 lg:grid-cols-12">
            {/* Form Controls */}
            <Card className="space-y-5 p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-2xl font-semibold text-plum-900">
                  Personalize Your Card
                </h2>
                <Badge variant="plum">Instant Preview</Badge>
              </div>

              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  trackConversionEvent('personalized_preview_created', {
                    theme_slug: themeSlug,
                  });
                }}
              >
                <Input
                  label="Bride's name"
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  maxLength={40}
                  required
                />
                <Input
                  label="Groom's name"
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  maxLength={40}
                  required
                />
                <Input
                  label="Wedding date"
                  type="date"
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  required
                />

                <div className="space-y-2">
                  <span className="block text-sm font-medium text-charcoal-900">
                    Select invitation theme
                  </span>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={themeSlug === STANDARD_THEME_SLUG}
                      onClick={() => {
                        setThemeSlug(STANDARD_THEME_SLUG);
                        trackConversionEvent('personalized_preview_created', {
                          theme_slug: STANDARD_THEME_SLUG,
                        });
                      }}
                      className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                        themeSlug === STANDARD_THEME_SLUG
                          ? 'border-plum-800 bg-plum-50 text-plum-950'
                          : 'border-canvas-300 bg-white text-charcoal-700 hover:bg-canvas-100'
                      }`}
                    >
                      <span className="block font-semibold">{STANDARD_THEME_NAME}</span>
                      <span className="mt-0.5 block opacity-80">{STANDARD_THEME_SUBTITLE}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={themeSlug === RAM_MANDIR_THEME_SLUG}
                      onClick={() => {
                        setThemeSlug(RAM_MANDIR_THEME_SLUG);
                        trackConversionEvent('personalized_preview_created', {
                          theme_slug: RAM_MANDIR_THEME_SLUG,
                        });
                      }}
                      className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                        themeSlug === RAM_MANDIR_THEME_SLUG
                          ? 'border-plum-800 bg-plum-50 text-plum-950'
                          : 'border-canvas-300 bg-white text-charcoal-700 hover:bg-canvas-100'
                      }`}
                    >
                      <span className="block font-semibold">{RAM_MANDIR_THEME_META.name}</span>
                      <span className="mt-0.5 block opacity-80">Traditional Architectural</span>
                    </button>
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full">
                  <Sparkles className="h-4 w-4" /> Refresh Preview
                </Button>
              </form>

              <div className="space-y-3 border-t border-canvas-200 pt-5">
                <p className="text-xs leading-relaxed text-charcoal-700">
                  Ready to customize ceremony timings, upload photographs, and send personal
                  WhatsApp RSVP links?
                </p>
                <div className="flex flex-col gap-2.5">
                  <ActionLink href="/register" variant="primary" size="md" className="w-full">
                    Create Account to Save &amp; Share <ArrowRight className="h-4 w-4" />
                  </ActionLink>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setQuoteModalOpen(true)}
                  >
                    <MessageSquareQuote className="h-4 w-4" /> Get Custom Design Quote
                  </Button>
                </div>
              </div>
            </Card>

            {/* Live Card Output */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-3xl border border-canvas-300 bg-white p-3 shadow-soft sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-plum-900">
                    <CalendarHeart className="h-4 w-4 text-champagne-700" />
                    Live Preview: {safeBride} &amp; {safeGroom}
                  </span>
                  <span className="text-xs text-charcoal-500">
                    Reuses live guest invitation renderer
                  </span>
                </div>
                <div
                  data-testid="personalized-preview-canvas"
                  className="max-h-[760px] overflow-y-auto rounded-2xl border border-canvas-200"
                >
                  <InvitationRenderer compact data={previewData} />
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      <ModalDialog
        open={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        title="Request Custom Invitation Help"
      >
        <p className="mb-4 text-sm text-charcoal-700">
          Tell us about {safeBride} &amp; {safeGroom}’s upcoming celebration and any bespoke
          stationery or multi-function needs.
        </p>
        <LeadCaptureForm
          leadType="CUSTOM_INVITATION"
          leadSource="HERO_PREVIEW"
          defaultEventType="Wedding"
        />
      </ModalDialog>
    </MarketingPageShell>
  );
}
