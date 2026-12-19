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
  title: 'How It Works — Steps to Plan Your Celebration & Invitations',
  description:
    'Choose your celebration type, customize interactive invitations, import households, share WhatsApp & QR links, and coordinate every detail live.',
  path: '/how-it-works',
});

const STEPS = [
  {
    step: '01',
    title: 'Create your event workspace',
    desc: 'Start with Wedding (across traditions), Birthday, Anniversary, Engagement, Corporate Event, or Custom Celebration.',
  },
  {
    step: '02',
    title: 'Customize invitation & ceremony details',
    desc: 'Tailor supported themes, wording, ceremony schedules, maps, and media previews on desktop and mobile before publishing.',
  },
  {
    step: '03',
    title: 'Import households & invite lists',
    desc: 'Import guests via CSV or add households with family member allowances, dietary tags, and audience function scoping.',
  },
  {
    step: '04',
    title: 'Share via WhatsApp, Email or QR',
    desc: 'Each household receives a unique revocable link. Guests open it with zero sign-up, RSVP within capacity, and submit travel notes.',
  },
  {
    step: '05',
    title: 'Coordinate arrangements & reports',
    desc: 'Track live RSVP headcounts (adults and children), organize private checklists with co-hosts, and download structured Excel reports.',
  },
];

export default function HowItWorksPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer size="medium">
          <SectionHeader
            titleAs="h1"
            eyebrow="Personal Organizer & Celebration Journey"
            title="How Hamara Utsav brings every detail together"
            description="Available today for families and personal organizers, with modular multi-client planner and vendor workflows rolling out selectively."
          />

          <ol className="mt-12 space-y-6">
            {STEPS.map((s) => (
              <li
                key={s.step}
                className="flex flex-col gap-4 rounded-2xl border border-canvas-300 bg-white p-6 shadow-card sm:flex-row sm:items-center"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-plum-800 font-serif text-2xl font-bold text-champagne-300">
                  {s.step}
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-plum-900">{s.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal-700">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <ActionLink href="/register" variant="primary" size="lg">
              Start Planning Free
            </ActionLink>
            <ActionLink href="/demo" variant="outline" size="lg">
              Preview Live Invitation
            </ActionLink>
          </div>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
