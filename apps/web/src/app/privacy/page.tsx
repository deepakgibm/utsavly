import type { Metadata } from 'next';
import Link from 'next/link';
import {
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';
import { StateBanner } from '@/components/ui';
import { buildPublicMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Privacy Policy',
  description:
    'Learn how Hamara Utsav collects, isolates, and protects host account data, household guest lists, RSVPs, and private planning checklists.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer size="narrow">
          <SectionHeader
            align="left"
            titleAs="h1"
            eyebrow="Legal & Data Protection"
            title="Privacy Policy"
          />
          <p className="mt-2 text-xs text-charcoal-500">
            Baseline summary aligned with current platform architecture. Last updated: December 2026.
          </p>

        <StateBanner
          tone="info"
          className="mt-6"
          title="Owner / Legal Review Notice"
          description="This summary documents implemented privacy boundaries in the Hamara Utsav application and is flagged for final legal entity review before public policy sign-off."
        />

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-charcoal-700">
          <section>
            <h2 className="font-serif text-2xl font-semibold text-plum-900">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              For hosts and organizers, Hamara Utsav stores account details you provide during
              registration (name, email address, optional phone number) along with event details,
              ceremonies, household rosters, checklists, and media uploads you create inside your
              workspace.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold text-plum-900">
              2. Guest Privacy &amp; Token Isolation
            </h2>
            <p className="mt-2">
              Invited guests access their invitation through unique cryptographic household links
              without creating an account. Public invitation endpoints return only published event
              information and that household’s specific greeting and RSVP limits—never other guests’
              phone numbers, emails, or internal host checklists.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold text-plum-900">
              3. Access Controls, Exports &amp; Deletion
            </h2>
            <p className="mt-2">
              Event records are scoped to the owning host and explicitly invited collaborators.
              Hosts can export guest lists and RSVP summaries in CSV/Excel formats or manage
              event content directly from their workspace. For privacy requests or data removal
              inquiries, please contact our team via the{' '}
              <Link href="/contact" className="font-semibold text-plum-800 underline">
                Contact page
              </Link>
              .
            </p>
          </section>
        </div>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
