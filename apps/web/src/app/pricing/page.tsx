import type { Metadata } from 'next';
import { APP_BRAND, SUBSCRIPTION_PLAN_CATALOG } from '@utsavly/shared';
import { JsonLd } from '@/components/seo/JsonLd';
import { getConfiguredAppOrigin } from '@/lib/app-url';
import { buildPublicMetadata } from '@/lib/seo';
import { PricingClient } from './PricingClient';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Pricing — Free, Event Pass & Annual Event Plans',
  description:
    'Start free on Hamara Utsav or upgrade to Single Event Pass, Premium Annual, or Professional Annual plans in INR with zero guest fees.',
  path: '/pricing',
});

export default function PricingPage() {
  const origin = getConfiguredAppOrigin();
  const plans = Object.values(SUBSCRIPTION_PLAN_CATALOG);
  const pricingSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${APP_BRAND.name} Digital Invitations & RSVP Platform`,
    description: metadata.description,
    url: `${origin}/pricing`,
    brand: {
      '@type': 'Brand',
      name: APP_BRAND.name,
    },
    offers: plans.map((plan) => ({
      '@type': 'Offer',
      name: plan.displayName,
      description: plan.description,
      priceCurrency: 'INR',
      price: String(plan.priceInr),
      availability: 'https://schema.org/InStock',
      url: `${origin}/pricing`,
    })),
  };

  return (
    <>
      <JsonLd data={pricingSchema} />
      <PricingClient />
    </>
  );
}
