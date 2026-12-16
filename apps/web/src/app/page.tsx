import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_BRAND } from '@utsavly/shared';
import {
  ArrowRight,
  CalendarHeart,
  CheckCircle2,
  ClipboardCheck,
  Gift,
  MessageCircleHeart,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { JsonLd } from '@/components/seo/JsonLd';
import { getConfiguredAppOrigin } from '@/lib/app-url';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Hamara Utsav — Digital Wedding Invitations, Guest Lists & RSVP Platform',
  description:
    'Create interactive Indian wedding invitations, manage household guest lists, track function-wise RSVPs, and share personalized WhatsApp & QR links.',
  path: '/',
  useAbsoluteTitle: true,
  keywords: [
    'Hamara Utsav',
    'digital wedding invitation India',
    'Hindu wedding invitation card online',
    'WhatsApp wedding invitation RSVP',
    'event guest list management',
    'multi-function wedding microsite',
  ],
});

const FEATURE_PILLARS = [
  {
    icon: Sparkles,
    title: 'Temple Arch & Signature Crafts',
    description:
      'Choose Ram Mandir – Ayodhya inspired Nagara sandstone architecture & saffron elegance, or the classic Emerald & Ivory Marble & Gold edition.',
  },
  {
    icon: Users,
    title: 'Household-First Guest Lists',
    description:
      'Organize families with adults, children, guest groups, CSV import with duplicate detection, and private host notes.',
  },
  {
    icon: CheckCircle2,
    title: 'Capacity-Enforced RSVPs',
    description:
      'Collect instant responses without guest logins, enforce family allowances on the server, and export live totals.',
  },
  {
    icon: CalendarHeart,
    title: 'Multi-Function Schedules',
    description:
      'Coordinate Haldi, Mehendi, Sangeet, Wedding, and Reception with venues, Google Maps links, and dress codes.',
  },
  {
    icon: QrCode,
    title: 'WhatsApp & QR Sharing',
    description:
      'Share personalized household invitation links via WhatsApp, SMS, email, or printable QR cards in one tap.',
  },
  {
    icon: ClipboardCheck,
    title: 'Private Planning & Wishlist',
    description:
      'Track vendor checklists across 10 categories privately and publish a no-payment gift wishlist for loved ones.',
  },
];

const THEME_PREVIEWS = [
  {
    name: 'Ram Mandir – Ayodhya Royal Wedding',
    category: 'Featured Wedding Theme',
    image: '/images/themes/ram-mandir-ayodhya.svg',
    palette: 'Primary Saffron (#D97732), Sandstone (#E9D5B0), Ivory (#F9F3E7) & Antique Gold (#B58A42)',
  },
  {
    name: 'Emerald & Ivory – Signature Marble & Gold',
    category: 'Signature Classic',
    image: '/images/themes/royal-mughal-emerald.svg',
    palette: 'Primary Emerald (#084c3e), Antique Gold (#b8892f) & Carrara Ivory (#fbf7ee)',
  },
];

const DEMO_TESTIMONIALS = [
  {
    quote:
      'Sharing separate WhatsApp links for 140 households made our Udaipur wedding RSVPs effortless. Elders loved opening it with zero sign-up.',
    author: 'Meera & Siddharth (Demo Showcase)',
    event: '3-Day Destination Wedding',
  },
  {
    quote:
      'Having Haldi, Sangeet, and Reception timings plus dress codes on one mobile link saved us hundreds of repetitive family phone calls.',
    author: 'Kapoor Family (Demo Showcase)',
    event: 'Jaipur Heritage Wedding',
  },
  {
    quote:
      'We used Hamara Utsav for our parents’ 25th Anniversary and our son’s 5th birthday. Switching between events in one workspace is seamless.',
    author: 'Rohan & Kavya (Demo Showcase)',
    event: 'Multi-Event Hosts',
  },
];

const FAQS = [
  {
    q: 'Do my guests need to download an app or create an account to RSVP?',
    a: 'No. Every household receives a secure personal invitation link. They open it directly in any mobile or desktop browser and RSVP in seconds.',
  },
  {
    q: 'Can I manage celebrations other than weddings?',
    a: 'Yes. Hamara Utsav supports weddings, birthdays, anniversaries, engagements, baby showers, housewarmings, corporate galas, and custom reunions.',
  },
  {
    q: 'How do household attendee limits work?',
    a: 'You set a maximum guest allowance per household (e.g., 3 guests for the Sharma Family). Our backend validates submissions so totals stay accurate.',
  },
  {
    q: 'Is Hamara Utsav safe for private guest phone numbers and planning notes?',
    a: 'Yes. Public guest links only return published details for that household. Phone numbers, other guests, and planning checklists are strictly private.',
  },
];

export default function HomePage() {
  const origin = getConfiguredAppOrigin();
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: APP_BRAND.name,
      url: origin,
      logo: `${origin}${APP_BRAND.assets.icon}`,
      description: APP_BRAND.description,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: APP_BRAND.name,
      url: origin,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: APP_BRAND.name,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Web',
      url: origin,
      description: APP_BRAND.description,
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'INR',
        lowPrice: '0',
        highPrice: '4999',
        offerCount: '4',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={structuredData} />
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-b from-ivory-50 via-ivory-100 to-ivory-200/60 py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold-300 bg-gold-100/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-maroon-800">
                <Sparkles className="h-3.5 w-3.5 text-gold-600" />
                Every celebration, beautifully connected
              </span>

              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-maroon-900 sm:text-5xl lg:text-6xl">
                Your celebrations deserve more than an invitation.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-700 sm:text-lg">
                Create beautiful digital invitations, manage your guest list, collect RSVPs and organize every celebration in one place.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-maroon-800 px-6 py-3 text-base font-medium text-ivory-50 shadow-soft transition-colors hover:bg-maroon-700"
                >
                  Create Your Invitation
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/templates"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-6 py-3 text-base font-medium text-maroon-900 transition-colors hover:bg-ivory-100"
                >
                  Explore Templates
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-ink-700">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-maroon-700" />
                  Zero guest login required
                </span>
                <span className="inline-flex items-center gap-2">
                  <MessageCircleHeart className="h-4 w-4 text-maroon-700" />
                  WhatsApp &amp; QR ready
                </span>
                <span className="inline-flex items-center gap-2">
                  <Gift className="h-4 w-4 text-maroon-700" />
                  Installable PWA
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border-4 border-gold-300/70 bg-white p-2 shadow-soft">
                <img
                  src="/images/hero-indian-wedding.jpg"
                  alt="Indian wedding couple celebrating beneath heritage sandstone arches adorned with marigold garlands"
                  width={1200}
                  height={669}
                  fetchPriority="high"
                  className="h-[340px] w-full rounded-2xl object-cover sm:h-[440px]"
                />
                <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-gold-300/60 bg-ivory-50/95 p-4 backdrop-blur-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-700">
                        Live Guest Experience
                      </p>
                      <p className="font-serif text-xl font-semibold text-maroon-900">
                        Yash &amp; Anjali • 5 Functions • Udaipur
                      </p>
                    </div>
                    <Link
                      href="/demo"
                      className="rounded-xl bg-maroon-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-maroon-700"
                    >
                      Preview Guest Link
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INVITATION TEMPLATES SHOWCASE */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
                Curated Temple &amp; Heritage Themes
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
                Ram Mandir – Ayodhya &amp; Signature Designs
              </h2>
            </div>
            <Link
              href="/templates"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-maroon-800 hover:underline"
            >
              Explore invitation templates <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {THEME_PREVIEWS.map((t) => (
              <div
                key={t.name}
                className="group overflow-hidden rounded-2xl border border-ivory-300 bg-white shadow-card transition-shadow hover:shadow-soft"
              >
                <div className="h-52 overflow-hidden bg-ivory-100">
                  <img
                    src={t.image}
                    alt={`${t.name} invitation theme preview`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <span className="rounded-full bg-maroon-50 px-2.5 py-0.5 text-xs font-medium text-maroon-800">
                    {t.category}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-maroon-900">
                    {t.name}
                  </h3>
                  <p className="mt-1 text-sm text-ink-500">{t.palette}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CORE CAPABILITIES */}
        <section className="border-y border-ivory-300 bg-white/75 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
                Complete Event Platform
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
                From invitation design to wedding day coordination
              </h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURE_PILLARS.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="rounded-2xl border border-ivory-300 bg-ivory-50/70 p-6 shadow-card"
                  >
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-maroon-800 text-gold-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                      {f.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-700">
                      {f.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* DEMO TESTIMONIALS */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700">
              Demo Showcase Stories
            </span>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
              Built for warm family hospitality
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {DEMO_TESTIMONIALS.map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col justify-between rounded-2xl border border-ivory-300 bg-white p-6 shadow-card"
              >
                <p className="text-sm leading-relaxed text-ink-700">“{item.quote}”</p>
                <footer className="mt-5 border-t border-ivory-200 pt-3">
                  <div className="font-semibold text-sm text-maroon-900">{item.author}</div>
                  <div className="text-xs text-ink-500">{item.event}</div>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-ivory-300 bg-ivory-50 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-center font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 space-y-4">
              {FAQS.map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card"
                >
                  <h3 className="font-serif text-xl font-semibold text-maroon-900">{faq.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
