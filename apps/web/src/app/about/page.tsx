import type { Metadata } from 'next';
import {
  ActionLink,
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'About Us',
  description:
    'Learn how Hamara Utsav blends inclusive celebration warmth with household guest lists, RSVPs, and collaborative event planning.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer size="medium">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionHeader
                align="left"
                titleAs="h1"
                eyebrow="Our Mission"
                title="Honoring diverse celebration traditions with calm modern craft"
              />
              <div className="mt-6 space-y-5 text-base leading-relaxed text-charcoal-700">
                <p>
                  Every memorable gathering brings together rituals, family travel, dietary care,
                  shared responsibilities, and heartfelt hospitality. Yet families and organizers
                  often juggle disconnected spreadsheets, chat threads, and generic forms.
                </p>
                <p>
                  Hamara Utsav unites bespoke digital invitations with a practical planning
                  workspace—built to welcome weddings across traditions, milestone anniversaries,
                  birthdays, corporate galas, and custom family occasions without forcing guests to
                  create accounts or install apps.
                </p>
                <p>
                  Whether you are hosting a multi-day celebration at home or coordinating guest
                  arrivals across cities, Hamara Utsav helps every detail stay organized from first
                  invite to closing toast.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <ActionLink href="/register" variant="primary" size="lg">
                  Start Planning Free
                </ActionLink>
                <ActionLink href="/event-types" variant="outline" size="lg">
                  Explore Event Types
                </ActionLink>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-canvas-300 bg-white p-2 shadow-soft">
                <img
                  src="/images/showcase/celebration-gathering.webp"
                  alt="Multi-generational family and friends sharing dinner and laughter under festive evening lights"
                  width={1120}
                  height={630}
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
