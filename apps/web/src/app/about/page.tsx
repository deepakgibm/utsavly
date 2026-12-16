import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'About Us',
  description:
    'Learn how Hamara Utsav blends traditional Indian celebration warmth with zero-login household guest lists, RSVPs, and event coordination.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
          Our Story
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
          Honoring Indian celebration traditions with calm modern craft
        </h1>
        <div className="mt-6 space-y-5 text-base leading-relaxed text-ink-700">
          <p>
            In Indian families, a celebration is rarely a single evening—it is a tapestry of rituals, relatives travelling across cities, heartfelt WhatsApp messages, dietary care, and shared family planning.
          </p>
          <p>
            Hamara Utsav was designed to unite the warmth of bespoke wedding stationery with the clarity of a modern SaaS workspace—without forcing your grandparents or busy friends to install apps or remember passwords.
          </p>
          <p>
            Whether you are planning a five-function destination wedding, a milestone 50th anniversary, a child’s birthday, or a housewarming puja, Hamara Utsav keeps every detail connected in one serene workspace.
          </p>
        </div>
        <div className="mt-10">
          <Link
            href="/register"
            className="inline-flex min-h-[46px] items-center rounded-xl bg-maroon-800 px-6 py-3 text-sm font-semibold text-white hover:bg-maroon-700"
          >
            Start Planning with Hamara Utsav
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
