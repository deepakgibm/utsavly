import type { Metadata } from 'next';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Gift,
  Lock,
  QrCode,
  Share2,
  Shield,
  Users,
} from 'lucide-react';
import {
  ActionLink,
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Features — Household Guest Lists, RSVPs & Multi-Function Schedules',
  description:
    'Explore Hamara Utsav features: capacity-enforced RSVPs, WhatsApp & QR sharing, travel & hospitality tracking, Excel/PDF reports, and private checklists.',
  path: '/features',
});

const MODULES = [
  {
    icon: Users,
    title: 'Household-Centric Guest Lists',
    points: [
      'Group families together with adults & children breakdown',
      'Default groups (Bride Family, Groom Family, Friends, Colleagues, Relatives)',
      'Bulk CSV import with automatic duplicate detection and CSV export',
    ],
  },
  {
    icon: CheckCircle2,
    title: 'Capacity-Enforced RSVP Engine',
    points: [
      'Server-side enforcement of maximum attendees per household',
      'Function-level attendance tracking and configurable Maybe option',
      'RSVP deadlines, host manual overrides with audit log, and reopen support',
    ],
  },
  {
    icon: Share2,
    title: 'WhatsApp, SMS, Email & QR Sharing',
    points: [
      'Unique cryptographic token link per household (revocable & regenerable)',
      'Prefilled warm invitation message for WhatsApp & native browser share',
      'Downloadable QR codes for printed cards and table tents',
    ],
  },
  {
    icon: CalendarCheck,
    title: 'Multi-Function & Venue Coordination',
    points: [
      'Prebuilt Indian wedding presets: Haldi, Mehendi, Sangeet, Wedding, Reception',
      'Custom functions for birthdays, anniversaries, housewarmings & corporate events',
      'Dress codes, Google Maps directions, parking notes, and audience filtering',
    ],
  },
  {
    icon: ClipboardList,
    title: 'Private Event Planning Checklist',
    points: [
      '10 default categories from Venue & Catering to Photography & Transport',
      'Task assignments, due dates, priority badges, and overdue filters',
      'Strictly isolated from guest-facing APIs so private notes stay private',
    ],
  },
  {
    icon: Gift,
    title: 'No-Payment Gift Wishlist',
    points: [
      'Publish curated items or honeymoon/experience contributions',
      'Transactional reservations & pledges prevent double-booking conflicts',
      'Zero payment or card data collection in MVP',
    ],
  },
  {
    icon: Shield,
    title: 'Granular Collaborator Roles',
    points: [
      'Invite family coordinators or wedding planners with specific permissions',
      'Separate permissions for Guests, Functions, Tasks, Wishlist & Reports',
      'Full tenant isolation across multiple independent events',
    ],
  },
  {
    icon: Lock,
    title: 'Security & Privacy by Design',
    points: [
      'Hashed household tokens with revocation & expiry support',
      'Guests never see other households’ phone numbers or emails',
      'Audit trail for sensitive host and administrator actions',
    ],
  },
  {
    icon: QrCode,
    title: 'Installable Progressive Web App',
    points: [
      'Responsive mobile-first invitation & host dashboard experience',
      'Installable on Android, iOS, and desktop browsers from the same Next.js app',
      'Graceful offline fallback and fast image loading',
    ],
  },
];

export default function FeaturesPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer>
          <SectionHeader
            titleAs="h1"
            eyebrow="Platform Capabilities"
            title="Everything needed to host memorable celebrations"
            description="Designed for multi-day Indian weddings across traditions and versatile enough for birthdays, anniversaries, engagements, housewarmings, and corporate gatherings."
          />

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <article
                  key={m.title}
                  className="rounded-2xl border border-canvas-300 bg-white p-6 shadow-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-plum-50 text-plum-800">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
                      Released Today
                    </span>
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-semibold text-plum-900">
                    {m.title}
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-charcoal-700">
                    {m.points.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne-500" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <ActionLink href="/register" variant="primary" size="lg">
              Start Organizing Free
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
