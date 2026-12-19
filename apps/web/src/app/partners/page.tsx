import type { Metadata } from 'next';
import { ArrowRight, Briefcase, CheckCircle2, Layers, Palette, Users } from 'lucide-react';
import { LeadCaptureForm } from '@/components/marketing/LeadCaptureForm';
import {
  ActionLink,
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';
import { Badge, Card } from '@/components/ui';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Partner With Hamara Utsav — Wedding Planners, Event Companies & Designers',
  description:
    'Collaborate with Hamara Utsav to streamline client guest lists, household RSVPs, digital invitations, and multi-function event coordination.',
  path: '/partners',
});

const PARTNER_PILLARS = [
  {
    icon: Briefcase,
    title: 'Multi-Client Workspace Control',
    description:
      'Keep every client wedding, corporate summit, or milestone celebration neatly organized with clear roles and team coordination.',
  },
  {
    icon: Users,
    title: 'Household-Ready Guest & RSVP Tracking',
    description:
      'Replace ad-hoc WhatsApp follow-ups and spreadsheets with server-verified household capacity limits and instant headcount reports.',
  },
  {
    icon: Palette,
    title: 'Curated & Bespoke Invitation Delivery',
    description:
      'Launch polished digital invitations cleanly across devices so families focus on hospitality while your studio focuses on production.',
  },
  {
    icon: Layers,
    title: 'Operational Schedules & Downloads',
    description:
      'Consolidate ceremony timelines, travel notes, dress codes, and downloadable multi-sheet Excel attendance rosters in one place.',
  },
];

export default function PartnersPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="tint" spacing="hero">
        <PageContainer>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="champagne">For Planners, Agencies &amp; Studios</Badge>
              <h1 className="hu-display-h1 mt-4 font-serif font-semibold text-plum-950">
                Elevate every client celebration you deliver
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-charcoal-700 sm:text-lg">
                Partner with Hamara Utsav to give your wedding planning firm, event management team,
                or design studio a calm workspace for digital invitations, household RSVPs, and guest
                coordination.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ActionLink href="#partner-enquiry" variant="primary" size="lg">
                  Become a Partner <ArrowRight className="h-4 w-4" />
                </ActionLink>
                <ActionLink href="/demo" variant="outline" size="lg">
                  Experience Live Demo
                </ActionLink>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-canvas-300 bg-white p-2 shadow-soft">
                <img
                  src="/images/showcase/product-desktop-dashboard.webp"
                  alt="Hamara Utsav multi-event planner overview showing live RSVPs and checklist breakdown"
                  width={1120}
                  height={700}
                  className="aspect-[16/10] w-full rounded-2xl object-cover object-top"
                />
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      <PageSection surface="white">
        <PageContainer>
          <SectionHeader
            eyebrow="Partnership Capabilities"
            title="Built for teams who manage high-touch hospitality"
            description="Collaborate directly with families, vendors, and co-hosts while maintaining clean separation between private checklists and guest-facing experiences."
          />

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PARTNER_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-plum-50 text-plum-800">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 font-serif text-xl font-semibold text-plum-900">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-700">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </PageContainer>
      </PageSection>

      <PageSection surface="canvas">
        <PageContainer size="medium">
          <div id="partner-enquiry" className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeader
                align="left"
                eyebrow="Start A Conversation"
                title="Partnership Enquiry"
                description="Tell us about your planning studio, event calendar, or design collaboration goals. Our team reviews every partnership enquiry directly."
              />
              <ul className="mt-6 space-y-2.5 text-sm text-charcoal-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-plum-800" />
                  Dedicated product walkthrough for your coordination team
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-plum-800" />
                  Flexible onboarding for upcoming wedding &amp; corporate seasons
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-plum-800" />
                  Zero unverified claims—we tailor collaboration around your actual workflow
                </li>
              </ul>
            </div>

            <Card className="p-6 sm:p-8 lg:col-span-7">
              <LeadCaptureForm leadType="PARTNER" leadSource="PARTNER_PAGE" />
            </Card>
          </div>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
