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
  title: 'Terms of Service',
  description:
    'Review the Hamara Utsav Terms of Service covering event workspaces, invitation publishing, subscription plans, and acceptable use.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer size="narrow">
          <SectionHeader
            align="left"
            titleAs="h1"
            eyebrow="Platform Agreement"
            title="Terms of Service"
          />
          <p className="mt-2 text-xs text-charcoal-500">
            Baseline summary aligned with current platform rules. Last updated: December 2026.
          </p>

        <StateBanner
          tone="info"
          className="mt-6"
          title="Owner / Legal Review Notice"
          description="This baseline Terms summary reflects implemented product rules and is flagged for final legal entity review by the Hamara Utsav team."
        />

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-charcoal-700">
          <section>
            <h2 className="font-serif text-2xl font-semibold text-plum-900">
              1. Acceptable Use of Invitations &amp; Guest Data
            </h2>
            <p className="mt-2">
              Hosts are responsible for the accuracy and lawful permission of guest contact
              details, uploaded imagery, audio files, and celebration text published through Hamara
              Utsav. Unsolicited bulk messaging, impersonation, or abuse of tokenized guest links is
              prohibited.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold text-plum-900">
              2. Plans, Quotas &amp; Billing Disclosures
            </h2>
            <p className="mt-2">
              Workspace limits (active events, households per event, collaborators, and media
              storage) follow the plan displayed on the{' '}
              <Link href="/pricing" className="font-semibold text-plum-800 underline">
                Pricing page
              </Link>
              . Paid features operate either in MVP Preview Mode or via authorized INR checkout
              only when enabled by the platform owner.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold text-plum-900">
              3. Support &amp; Questions
            </h2>
            <p className="mt-2">
              Questions regarding account access, event moderation, or these terms may be sent
              through our{' '}
              <Link href="/contact" className="font-semibold text-plum-800 underline">
                Contact form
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
