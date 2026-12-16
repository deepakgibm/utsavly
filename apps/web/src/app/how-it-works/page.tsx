import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'How It Works — 5 Steps to Launch Your Digital Invitation',
  description:
    'Create your celebration, design an interactive Hindu wedding card & envelope, import households, share WhatsApp links, and track RSVPs live.',
  path: '/how-it-works',
});

const STEPS = [
  {
    step: '01',
    title: 'Choose your celebration type',
    desc: 'Start with Wedding, Birthday, Anniversary, Engagement, Baby Shower, Housewarming, Corporate Event, or Custom.',
  },
  {
    step: '02',
    title: 'Design your digital invitation',
    desc: 'Pick from 7 distinctive themes, edit wording, upload cover photographs, and preview on desktop and mobile before publishing.',
  },
  {
    step: '03',
    title: 'Add households & functions',
    desc: 'Import guests via CSV or add households with family member allowances, then attach your chronological ceremony schedule.',
  },
  {
    step: '04',
    title: 'Share via WhatsApp, Email or QR',
    desc: 'Each household receives a unique revocable link. Guests open it with zero sign-up, RSVP within capacity, and reserve wishlist gifts.',
  },
  {
    step: '05',
    title: 'Coordinate with your family team',
    desc: 'Track live RSVP headcounts (adults and children), assign private planning checklist tasks, and publish instant venue announcements.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
            Simple Guided Workflow
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
            How Hamara Utsav brings every detail together
          </h1>
        </div>

        <ol className="mt-12 space-y-6">
          {STEPS.map((s) => (
            <li
              key={s.step}
              className="flex flex-col gap-4 rounded-2xl border border-ivory-300 bg-white p-6 shadow-card sm:flex-row sm:items-center"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-maroon-800 font-serif text-2xl font-bold text-gold-300">
                {s.step}
              </div>
              <div>
                <h2 className="font-serif text-2xl font-semibold text-maroon-900">{s.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 text-center">
          <Link
            href="/register"
            className="inline-flex min-h-[48px] items-center rounded-xl bg-maroon-800 px-6 py-3 text-base font-medium text-white hover:bg-maroon-700"
          >
            Create Your First Celebration
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
