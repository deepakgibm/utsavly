import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CAMPAIGN_LANDING_SLUGS, CampaignLandingSlug } from '@utsavly/shared';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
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

interface CampaignConfig {
  slug: CampaignLandingSlug;
  badge: string;
  seoTitle: string;
  seoDescription: string;
  h1: string;
  lead: string;
  image: string;
  imageAlt: string;
  highlights: Array<{ title: string; body: string }>;
  leadType: 'DEMO_REQUEST' | 'CUSTOM_INVITATION' | 'PARTNER';
  formHeading: string;
}

const CAMPAIGN_DATA: Record<CampaignLandingSlug, CampaignConfig> = {
  'digital-wedding-invitations': {
    slug: 'digital-wedding-invitations',
    badge: 'Digital Stationery & Cards',
    seoTitle: 'Digital Wedding Invitations — Interactive Online Cards & WhatsApp Links',
    seoDescription:
      'Create mobile-friendly digital wedding invitations with interactive reveals, ceremony schedules, venue directions, and instant WhatsApp sharing.',
    h1: 'Interactive Digital Wedding Invitations Designed to Delight',
    lead: 'Go beyond flat PDFs. Welcome each household by name with personalized ceremony timelines, Google Maps links, and instant mobile RSVPs.',
    image: '/images/showcase/product-mobile-invite.webp',
    imageAlt: 'Interactive digital wedding invitation mobile preview on Hamara Utsav',
    highlights: [
      {
        title: 'Personalized Household Greetings',
        body: 'Each family receives a private link displaying their household name and exact ceremony invitations.',
      },
      {
        title: 'Zero App Install Required',
        body: 'Opens effortlessly inside WhatsApp and mobile browsers across iPhone, Android, and desktop.',
      },
      {
        title: 'Live Personalized Preview',
        body: 'Test Bride and Groom names and wedding dates immediately before creating an account.',
      },
    ],
    leadType: 'CUSTOM_INVITATION',
    formHeading: 'Get a personalized invitation quote or design walkthrough',
  },
  'wedding-rsvp-management': {
    slug: 'wedding-rsvp-management',
    badge: 'Capacity-Enforced RSVPs',
    seoTitle: 'Wedding RSVP Management — Household Limits & Live Function Counts',
    seoDescription:
      'Track accurate wedding RSVPs by household with adults, children, function-wise attendance, travel arrival details, and Excel downloads.',
    h1: 'Accurate Wedding RSVP Management Without Spreadsheet Chaos',
    lead: 'Stop chasing relatives over group chats. Enforce household invite allowances on the server and watch function-wise headcounts update live.',
    image: '/images/showcase/product-desktop-dashboard.webp',
    imageAlt: 'Hamara Utsav RSVP response breakdown and headcount tracker',
    highlights: [
      {
        title: 'Server-Verified Attendee Limits',
        body: 'Set maximum invited guests per household so confirmed numbers stay accurate for catering.',
      },
      {
        title: 'Function-by-Function Attendance',
        body: 'Collect separate confirmations across Welcome Dinner, Haldi, Mehendi, Sangeet, Ceremony, and Reception.',
      },
      {
        title: 'Travel & Arrival Collection',
        body: 'Optionally capture arrival dates, transport modes, and pickup assistance inside the same RSVP flow.',
      },
    ],
    leadType: 'DEMO_REQUEST',
    formHeading: 'Request a guided RSVP workflow demonstration',
  },
  'wedding-guest-management': {
    slug: 'wedding-guest-management',
    badge: 'Household Guest Directory',
    seoTitle: 'Wedding Guest Management — CSV Import, Families & Sharing Links',
    seoDescription:
      'Organize family guest lists by household, import CSV contacts with duplicate detection, manage private host notes, and export multi-sheet Excel reports.',
    h1: 'Organize Every Household Guest List in One Calm Workspace',
    lead: 'Import families in seconds, separate Bride, Groom, Friends, and Colleague groups, and protect private phone numbers from public exposure.',
    image: '/images/showcase/celebration-gathering.webp',
    imageAlt: 'Family and friends celebrating together around a warm candlelit table',
    highlights: [
      {
        title: 'Bulk CSV Import & Duplicate Guard',
        body: 'Upload existing spreadsheets smoothly without creating duplicate household rows.',
      },
      {
        title: 'Co-Host Permissions',
        body: 'Invite family coordinators with controlled permissions for guest edits, RSVPs, or reports.',
      },
      {
        title: 'Consolidated Excel & PDF Reports',
        body: 'Download ready-to-print operational sheets covering confirmed guests, pending follow-ups, and travel.',
      },
    ],
    leadType: 'DEMO_REQUEST',
    formHeading: 'Talk to us about organizing your wedding guest roster',
  },
  'indian-wedding-invitations': {
    slug: 'indian-wedding-invitations',
    badge: 'Heritage & Contemporary Editions',
    seoTitle: 'Indian Wedding Invitations Online — Multi-Function Digital Cards',
    seoDescription:
      'Craft culturally authentic Indian wedding invitations with optional Hindi & English greetings, patrika details, festivities carousels, and RSVP tracking.',
    h1: 'Indian Wedding Invitations Crafted With Heritage & Modern Grace',
    lead: 'Support Hindu, Sikh, Muslim, Christian, Jain, Interfaith, and Civil ceremonies with optional cultural motifs, dress codes, and multi-day itineraries.',
    image: '/images/showcase/celebration-heritage.webp',
    imageAlt: 'Indian wedding couple walking beneath sandstone palace arches adorned with marigolds',
    highlights: [
      {
        title: 'Optional Cultural & Devotional Motifs',
        body: 'Include devotional blessings, Hindi typography, or keep minimalist styling completely neutral by choice.',
      },
      {
        title: 'Multi-Function Festivities Guide',
        body: 'Present Haldi, Mehendi, Sangeet, Anand Karaj, Nikah, Pheras, and Reception with color swatches.',
      },
      {
        title: 'WhatsApp-First Family Sharing',
        body: 'Generate unique revocable invitation links formatted cleanly for warm family WhatsApp messages.',
      },
    ],
    leadType: 'CUSTOM_INVITATION',
    formHeading: 'Request a custom Indian wedding invitation design quote',
  },
  'wedding-planners': {
    slug: 'wedding-planners',
    badge: 'Built For Wedding Planners',
    seoTitle: 'Platform For Wedding Planners — Client Invites, RSVPs & Checklists',
    seoDescription:
      'Empower your wedding planning team with structured household guest management, client-ready invitations, RSVP reporting, and planning checklists.',
    h1: 'Give Your Wedding Planning Clients Effortless Guest & RSVP Clarity',
    lead: 'Spend less time reconciling Excel tabs and more time crafting unforgettable celebrations across every client family you serve.',
    image: '/images/showcase/product-desktop-dashboard.webp',
    imageAlt: 'Hamara Utsav wedding planner workspace overview',
    highlights: [
      {
        title: 'Clean Client Separation',
        body: 'Manage multiple client weddings independently inside one unified planner login.',
      },
      {
        title: 'Live Headcount & Export Clarity',
        body: 'Share accurate function-wise confirmations and travel rosters with catering and hospitality desks.',
      },
      {
        title: 'Partnership Onboarding',
        body: 'Connect with our product team to align Hamara Utsav with your upcoming wedding calendar.',
      },
    ],
    leadType: 'PARTNER',
    formHeading: 'Connect with our partner team for wedding planners',
  },
  'event-management-companies': {
    slug: 'event-management-companies',
    badge: 'For Event Management Agencies',
    seoTitle: 'Event Management Companies — Multi-Event Invitations & Guest Coordination',
    seoDescription:
      'Coordinate corporate galas, milestone celebrations, and weddings at scale with structured guest groups, check-in lists, and invitation microsites.',
    h1: 'Scale Multi-Event Invitations, RSVPs & Coordination Smoothly',
    lead: 'From corporate annual summits to multi-day destination weddings, streamline invitee communication and operational readiness from one workspace.',
    image: '/images/showcase/celebration-gathering.webp',
    imageAlt: 'Curated evening celebration dinner hosted smoothly across teams',
    highlights: [
      {
        title: 'Weddings, Milestones & Corporate Galas',
        body: 'Culturally neutral defaults adapt effortlessly to corporate branding or private family events.',
      },
      {
        title: 'Role-Based Collaborators',
        body: 'Assign operations leads to checklists, guest lists, and downloadable operational spreadsheets.',
      },
      {
        title: 'Verified Security & Privacy',
        body: 'Protect executive and VIP invitee details behind tokenized guest access links.',
      },
    ],
    leadType: 'PARTNER',
    formHeading: 'Request an agency demonstration or partnership call',
  },
};

export function generateStaticParams() {
  return CAMPAIGN_LANDING_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = CAMPAIGN_DATA[slug as CampaignLandingSlug];
  if (!item) return {};
  return buildPublicMetadata({
    title: item.seoTitle,
    description: item.seoDescription,
    path: `/solutions/${item.slug}`,
  });
}

export default async function CampaignLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const campaign = CAMPAIGN_DATA[slug as CampaignLandingSlug];
  if (!campaign) notFound();

  return (
    <MarketingPageShell>
      <PageSection surface="tint" spacing="hero">
        <PageContainer>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="champagne">{campaign.badge}</Badge>
              <h1 className="hu-display-h1 mt-4 font-serif font-semibold text-plum-950">
                {campaign.h1}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-charcoal-700 sm:text-lg">
                {campaign.lead}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ActionLink href="/preview" variant="primary" size="lg">
                  Try Personalized Preview <ArrowRight className="h-4 w-4" />
                </ActionLink>
                <ActionLink href="/demo" variant="outline" size="lg">
                  Experience Live Invite
                </ActionLink>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-canvas-300 bg-white p-2 shadow-soft">
                <img
                  src={campaign.image}
                  alt={campaign.imageAlt}
                  className="aspect-[16/10] w-full rounded-2xl object-cover object-top"
                />
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      <PageSection surface="white">
        <PageContainer>
          <div className="grid gap-6 md:grid-cols-3">
            {campaign.highlights.map((hl) => (
              <Card key={hl.title} className="p-6">
                <CheckCircle2 className="h-5 w-5 text-plum-800" />
                <h2 className="mt-3 font-serif text-2xl font-semibold text-plum-900">
                  {hl.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-700">{hl.body}</p>
              </Card>
            ))}
          </div>
        </PageContainer>
      </PageSection>

      <PageSection surface="canvas">
        <PageContainer size="medium">
          <SectionHeader
            eyebrow="Talk With Hamara Utsav"
            title={campaign.formHeading}
            description="Share a few details below and our celebration support team will reply with tailored guidance."
          />
          <Card className="mx-auto mt-8 max-w-2xl p-6 sm:p-8">
            <LeadCaptureForm
              leadType={campaign.leadType}
              leadSource="CAMPAIGN_LP"
            />
          </Card>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
