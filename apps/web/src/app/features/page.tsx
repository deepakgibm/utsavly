import type { Metadata } from 'next';
import Link from 'next/link';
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
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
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
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
              Platform Capabilities
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
              Everything needed to host memorable celebrations
            </h1>
            <p className="mt-4 text-base text-ink-700">
              Designed for Indian multi-day weddings and versatile enough for birthdays, anniversaries, engagements, housewarmings, and corporate gatherings.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <article
                  key={m.title}
                  className="rounded-2xl border border-ivory-300 bg-white p-6 shadow-card"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-maroon-50 text-maroon-800">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                    {m.title}
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-ink-700">
                    {m.points.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/register"
              className="inline-flex min-h-[48px] items-center rounded-xl bg-maroon-800 px-6 py-3 text-base font-medium text-white hover:bg-maroon-700"
            >
              Start Organizing Free
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
