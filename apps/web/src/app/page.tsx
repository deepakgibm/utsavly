import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_BRAND } from '@utsavly/shared';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Lock,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ActionLink,
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';
import { JsonLd } from '@/components/seo/JsonLd';
import { getConfiguredAppOrigin } from '@/lib/app-url';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Hamara Utsav — Every Celebration. Perfectly Planned.',
  description:
    'Create digital invitations, collect household RSVPs without guest logins, and coordinate multi-day celebrations smoothly—for weddings, milestones, and gatherings.',
  path: '/',
  useAbsoluteTitle: true,
  keywords: [
    'Hamara Utsav',
    'digital invitation platform India',
    'household guest list RSVP',
    'wedding and celebration planner',
    'WhatsApp event RSVP link',
  ],
});

const KEY_BENEFITS = [
  {
    icon: MessageCircleHeart,
    title: 'Zero Sign-Up for Invited Guests',
    description:
      'Share personal WhatsApp, SMS, or QR links that open smoothly on any phone—even elders RSVP in seconds.',
  },
  {
    icon: Users,
    title: 'Household-Level Guest Capacity',
    description:
      'Manage families together with adult and child counts enforced on the server, ending messy spreadsheet tracking.',
  },
  {
    icon: CalendarCheck,
    title: 'Multi-Day Schedules & Directions',
    description:
      'Present ceremony timings, attire notes, Google Maps links, and arrival logistics clearly in one serene place.',
  },
  {
    icon: Sparkles,
    title: 'Inclusive Across Every Tradition',
    description:
      'Designed for weddings across cultures, milestone birthdays, anniversaries, corporate galas, and custom family events.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create & Personalize',
    description:
      'Choose your celebration type, add main dates and venues, and customize an interactive digital invitation.',
  },
  {
    step: '02',
    title: 'Share Unique Guest Links',
    description:
      'Send tailored household invitations via WhatsApp, email, or printable QR cards with clear attendee allowances.',
  },
  {
    step: '03',
    title: 'Coordinate Effortlessly',
    description:
      'Watch RSVPs update live, organize private planning tasks with family co-hosts, and export clean Excel reports.',
  },
];

const TRUST_GUARANTEES = [
  {
    icon: Lock,
    title: 'Private Contact Isolation',
    description:
      'Public guest links show only published details for that household. Phone numbers and private checklists stay hidden.',
  },
  {
    icon: ShieldCheck,
    title: 'Server-Verified Allowances',
    description:
      'Confirmed headcounts never exceed household invites thanks to built-in capacity limits and deadline controls.',
  },
  {
    icon: Eye,
    title: 'Preview Everything Before Sharing',
    description:
      'Inspect desktop and mobile invitation flows—or test the live interactive showcase—before sending a single link.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Free Forever Starter Tier',
    description:
      'Launch up to 2 events and 75 households at ₹0, with optional single-event or annual INR plans as you grow.',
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
        highPrice: '5000',
        offerCount: '4',
      },
    },
  ];

  return (
    <MarketingPageShell>
      <JsonLd data={structuredData} />

      {/* 2. HERO SECTION */}
      <PageSection surface="tint" spacing="hero" className="relative overflow-hidden">
        <PageContainer>
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-champagne-300 bg-champagne-100 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-plum-900">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-champagne-700" />
                Every Celebration. Perfectly Planned.
              </span>

              <h1 className="hu-display-h1 mt-5 font-serif font-semibold tracking-tight text-plum-950">
                Your Celebration. Your Vision. One Platform.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-charcoal-700 sm:text-lg">
                Create thoughtful digital invitations, collect household RSVPs without guest logins,
                and coordinate every detail calmly—from weddings to milestone gatherings.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <ActionLink href="/register" variant="primary" size="lg">
                  Start Planning Free
                  <ArrowRight className="h-4 w-4" />
                </ActionLink>
                <ActionLink href="/demo" variant="outline" size="lg">
                  Preview Live Invitation
                </ActionLink>
              </div>

              <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-charcoal-700">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-plum-800" /> Free forever starter plan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-plum-800" /> Zero guest login required
                </span>
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl pb-6 sm:pb-8 sm:pr-8">
                <div className="overflow-hidden rounded-3xl border border-canvas-300 bg-white p-2 shadow-soft">
                  <img
                    src="/images/showcase/celebration-gathering.webp"
                    alt="Multi-generational family and friends celebrating together around a warm evening dinner table lit by fairy lights"
                    width={1120}
                    height={630}
                    fetchPriority="high"
                    className="aspect-[16/10] w-full rounded-2xl object-cover"
                  />
                </div>

                {/* Desktop & Tablet inset live mobile invitation screen */}
                <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-canvas-300 bg-white/95 p-3 shadow-soft backdrop-blur sm:absolute sm:-bottom-2 sm:right-0 sm:mt-0 sm:w-56 sm:flex-col sm:items-stretch sm:p-2.5">
                  <div className="hidden overflow-hidden rounded-xl border border-canvas-200 bg-canvas-100 sm:block">
                    <img
                      src="/images/showcase/product-mobile-invite.webp"
                      alt="Hamara Utsav mobile invitation preview screen"
                      width={520}
                      height={919}
                      className="aspect-[9/14] w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 sm:px-1">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-champagne-700">
                        Live Guest Link
                      </p>
                      <p className="font-serif text-sm font-semibold text-plum-950">
                        WhatsApp RSVP
                      </p>
                    </div>
                    <Link
                      href="/demo"
                      className="shrink-0 whitespace-nowrap rounded-lg bg-plum-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-plum-900"
                    >
                      Try Demo
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      {/* 3. KEY BENEFITS */}
      <PageSection surface="white">
        <PageContainer>
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-canvas-300 bg-canvas-100 p-2 shadow-card">
                <img
                  src="/images/showcase/celebration-heritage.webp"
                  alt="Couple walking beneath sandstone arches decorated with marigold garlands"
                  width={1000}
                  height={558}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <SectionHeader
                align="left"
                eyebrow="Why Hamara Utsav"
                title="Built to replace messy spreadsheets and endless follow-ups"
                description="Everything families and organizers need to welcome guests gracefully—without overwhelming anyone with complexity."
              />

              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                {KEY_BENEFITS.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <div key={benefit.title} className="flex items-start gap-3.5">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-800">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-serif text-xl font-semibold text-plum-900">
                          {benefit.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-charcoal-700">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8">
                <Link
                  href="/features"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-plum-800 hover:underline"
                >
                  Explore all platform capabilities <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      {/* 4. PRODUCT EXPERIENCE (ALTERNATING MOCKUPS) */}
      <PageSection surface="canvas">
        <PageContainer className="space-y-16 sm:space-y-24">
          <SectionHeader
            eyebrow="Inside The Experience"
            title="Delightful for your guests. Calm for your planning team."
            description="See how real invitations feel on your guests’ phones alongside the clear overview that keeps your family aligned."
          />

          {/* Experience Row 1: Guest Invite Mobile Showcase */}
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-700">
                For Your Guests
              </span>
              <h3 className="hu-display-h2 mt-2 font-serif font-semibold text-plum-950">
                An invitation they genuinely enjoy opening
              </h3>
              <p className="mt-3 text-base leading-relaxed text-charcoal-700">
                Instead of static PDFs or generic forms, guests open a personalized celebration space
                with custom greetings, multi-day function timings, one-tap map directions, and an
                effortless RSVP card.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-charcoal-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-plum-800" />
                  Tailored cultural editions or clean modern minimalist themes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-plum-800" />
                  Works seamlessly in WhatsApp &amp; mobile browsers across generations
                </li>
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <ActionLink href="/preview" variant="primary">
                  Try Personalized Preview <ArrowRight className="h-4 w-4" />
                </ActionLink>
                <ActionLink href="/templates" variant="outline">
                  Explore Invitation Designs
                </ActionLink>
              </div>
            </div>

            <div className="order-1 flex justify-center lg:order-2 lg:col-span-6">
              <div className="w-full max-w-[290px] rounded-[2.25rem] border-[6px] border-plum-950 bg-plum-950 p-1.5 shadow-soft">
                <div className="overflow-hidden rounded-[1.75rem] bg-white">
                  <img
                    src="/images/showcase/product-mobile-invite.webp"
                    alt="Actual Hamara Utsav mobile invitation greeting and floral arch layout"
                    width={520}
                    height={919}
                    loading="lazy"
                    className="aspect-[9/16] w-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Experience Row 2: Host Workspace Desktop Showcase */}
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-canvas-300 bg-white shadow-soft">
                <div className="flex items-center gap-1.5 border-b border-canvas-200 bg-canvas-100 px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-plum-300" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-champagne-300" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-canvas-300" aria-hidden="true" />
                  <span className="ml-2 text-[11px] font-medium text-charcoal-500">
                    Host Celebration Overview
                  </span>
                </div>
                <img
                  src="/images/showcase/product-desktop-dashboard.webp"
                  alt="Hamara Utsav desktop host dashboard showing live RSVP response breakdown, headcount, and ceremony readiness"
                  width={1120}
                  height={700}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover object-top"
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-700">
                For Hosts &amp; Planners
              </span>
              <h3 className="hu-display-h2 mt-2 font-serif font-semibold text-plum-950">
                Every headcount and arrangement in clear view
              </h3>
              <p className="mt-3 text-base leading-relaxed text-charcoal-700">
                Track confirmed adults and children across functions, coordinate travel arrivals and
                private checklists with co-hosts, and download clean reports anytime.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-charcoal-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-plum-800" />
                  Real-time Accepted, Declined, Maybe &amp; Pending RSVP clarity
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-plum-800" />
                  Built-in event switcher for multi-event families &amp; planners
                </li>
              </ul>
              <div className="mt-7">
                <ActionLink href="/event-types" variant="outline">
                  See Supported Event Types <ArrowRight className="h-4 w-4" />
                </ActionLink>
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      {/* 5. HOW IT WORKS (3 SIMPLE STEPS) */}
      <PageSection surface="white">
        <PageContainer>
          <SectionHeader
            eyebrow="How It Works"
            title="From idea to live celebration in three simple steps"
          />

          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((s) => (
              <li
                key={s.step}
                className="rounded-2xl border border-canvas-300 bg-canvas-100/70 p-6 sm:p-7"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-plum-800 font-serif text-lg font-bold text-champagne-300">
                  {s.step}
                </span>
                <h3 className="mt-4 font-serif text-2xl font-semibold text-plum-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-700">{s.description}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 text-center">
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-plum-800 hover:underline"
            >
              Read the detailed step-by-step guide <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </PageContainer>
      </PageSection>

      {/* 6. TRUST & VERIFIABLE GUARANTEES */}
      <PageSection surface="canvas">
        <PageContainer>
          <SectionHeader
            eyebrow="Privacy & Trust"
            title="Designed to protect your guests and respect your budget"
            description="Every capability is transparent, verifiable, and built with strict household data isolation."
          />

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_GUARANTEES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-canvas-300 bg-white p-6 shadow-card"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-plum-50 text-plum-800">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-xl font-semibold text-plum-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-700">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </PageSection>

      {/* 7. FINAL CALL TO ACTION */}
      <PageSection surface="plum">
        <PageContainer size="medium" className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-300">
            Begin Today
          </p>
          <h2 className="hu-display-h2 mt-3 font-serif font-semibold text-white">
            Ready to bring your celebration together?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-mauve-200">
            Create a free workspace in seconds, customize your first invitation, and see how calm
            guest management feels.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <ActionLink href="/register" variant="champagne" size="lg">
              Start Planning Free <ArrowRight className="h-4 w-4" />
            </ActionLink>
            <ActionLink href="/contact?type=demo" variant="ghostDark" size="lg">
              Request a Demo
            </ActionLink>
          </div>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
