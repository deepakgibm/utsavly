import type { MetadataRoute } from 'next';
import { CAMPAIGN_LANDING_SLUGS } from '@utsavly/shared';
import { getServerMetadataOrigin } from '@/lib/app-url';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getServerMetadataOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/features',
          '/event-types',
          '/templates',
          '/how-it-works',
          '/pricing',
          '/demo',
          '/preview',
          '/partners',
          '/about',
          '/contact',
          '/privacy',
          '/terms',
          ...CAMPAIGN_LANDING_SLUGS.map((s) => `/solutions/${s}`),
        ],
        disallow: [
          '/invite/',
          '/client-portal/',
          '/dashboard/',
          '/admin/',
          '/super-admin/',
          '/api/',
          '/login',
          '/register',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
