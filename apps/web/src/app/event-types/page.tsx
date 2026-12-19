import type { Metadata } from 'next';
import {
  ActionLink,
  MarketingPageShell,
  PageContainer,
  PageSection,
} from '@/components/marketing/MarketingPrimitives';
import {
  ArrowRight,
  Briefcase,
  Cake,
  CalendarHeart,
  CheckCircle2,
  Gem,
  Heart,
  Sparkles,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Event Types — Weddings Across Traditions, Milestones & Corporate Events',
  description:
    'Discover how Hamara Utsav adapts with culturally neutral defaults or tradition-specific ceremony presets for weddings, birthdays, anniversaries, and corporate gatherings.',
  path: '/event-types',
});

const EVENT_TYPE_COLLECTIONS = [
  {
    id: 'weddings',
    icon: Heart,
    badge: 'Inclusive Marriage Templates',
    title: 'Weddings Across Traditions',
    subtitle: 'Hindu · Sikh · Muslim · Christian · Jain · Interfaith · Civil',
    description:
      'Start with a multi-day celebration framework or pick tradition-specific presets. Cultural motifs, deities, and Sanskrit headings remain completely optional and theme-controlled.',
    sampleSchedule: [
      'Pre-Wedding Gatherings / Mehendi / Anand Karaj Prep',
      'Ceremony / Nikah / Vows / Pheras with custom timings',
      'Grand Reception, Dress Codes & Household Transport Coordination',
    ],
  },
  {
    id: 'milestones',
    icon: Cake,
    badge: 'Birthdays & Anniversaries',
    title: 'Milestone Birthdays & Anniversaries',
    subtitle: '1st Birthdays · 25th Silver & 50th Golden Jubilees · Vow Renewals',
    description:
      'Use clean, modern typography without religious iconography by default. Manage multi-generational family RSVPs, kid counts, and optional no-payment gift wishlists.',
    sampleSchedule: [
      'Welcome Drinks & Family Photo Hour',
      'Milestone Tribute, Cake & Toast',
      'Dinner Seating, Dietary Notes & Venue Directions',
    ],
  },
  {
    id: 'corporate',
    icon: Briefcase,
    badge: 'Professional Gatherings',
    title: 'Corporate Events, Offsites & Galas',
    subtitle: 'Founders Dinners · Annual Meets · Partner Summits',
    description:
      'Coordinate multi-session agendas, attendee capacities, dress codes, and structured Excel attendance sheets for operations teams.',
    sampleSchedule: [
      'Registration & Welcome Networking',
      'Keynote Session & Fireside Panel',
      'Formal Banquet & VIP Travel Pickup Coordination',
    ],
  },
  {
    id: 'custom',
    icon: CalendarHeart,
    badge: 'Custom Celebrations',
    title: 'Engagements, Housewarmings & Family Reunions',
    subtitle: 'Roka · Baby Showers · Griha Pravesh · Naming Ceremonies · Custom',
    description:
      'Create any single-evening or multi-day event with flexible function names, custom invite copy, and dedicated WhatsApp or QR sharing links.',
    sampleSchedule: [
      'Flexible Custom Function Titles & Dates',
      'Audience-Scoped Invitations (Core Family vs All Guests)',
      'Private Organizer Checklist & Live RSVP Dashboard',
    ],
  },
];

export default function EventTypesPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer>
          <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-champagne-300 bg-champagne-100 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-plum-900">
            <Sparkles className="h-3.5 w-3.5 text-champagne-700" />
            Culturally Neutral Defaults · Optional Tradition Presets
          </span>
          <h1 className="hu-display-h1 mt-4 font-serif font-semibold text-plum-950">
            One platform built for every kind of celebration
          </h1>
          <p className="mt-4 text-base text-charcoal-700">
            Hamara Utsav adapts to your ceremony structure, language preference, guest groups, and
            visual tone—whether traditional, contemporary, or formal.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {EVENT_TYPE_COLLECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.id} id={item.id} className="flex flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-plum-100 text-plum-800">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge variant="plum">{item.badge}</Badge>
                  </div>
                  <h2 className="mt-4 font-serif text-3xl font-semibold text-plum-900">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-champagne-700">
                    {item.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-700">
                    {item.description}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-canvas-200 pt-4 text-sm text-charcoal-700">
                    {item.sampleSchedule.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-plum-800" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-canvas-200 pt-4">
                  <ActionLink href="/register" variant="primary" size="md">
                    Plan This Celebration <ArrowRight className="h-4 w-4" />
                  </ActionLink>
                  <ActionLink href="/templates" variant="outline" size="md">
                    Browse Themes
                  </ActionLink>
                </div>
              </Card>
            );
          })}
        </div>

        <section className="mt-14 rounded-3xl border border-plum-200 bg-plum-50 p-7 text-center sm:p-10">
          <Gem className="mx-auto h-7 w-7 text-plum-800" />
          <h2 className="mt-3 font-serif text-3xl font-semibold text-plum-950">
            Have a custom multi-day itinerary?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-charcoal-700">
            Start with any template and add unlimited custom ceremonies, venue maps, dress codes,
            and household-specific invitations inside the event wizard.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ActionLink href="/register" variant="primary" size="lg">
              Start Planning Free
            </ActionLink>
            <ActionLink href="/demo" variant="outline" size="lg">
              Preview Guest Experience
            </ActionLink>
          </div>
        </section>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
