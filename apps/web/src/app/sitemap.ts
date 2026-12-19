import type { MetadataRoute } from 'next';
import { CAMPAIGN_LANDING_SLUGS } from '@utsavly/shared';
import { getServerMetadataOrigin } from '@/lib/app-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getServerMetadataOrigin();
  const routes: Array<{ path: string; priority: number }> = [
    { path: '', priority: 1.0 },
    { path: '/features', priority: 0.9 },
    { path: '/event-types', priority: 0.9 },
    { path: '/templates', priority: 0.9 },
    { path: '/preview', priority: 0.9 },
    { path: '/pricing', priority: 0.9 },
    { path: '/how-it-works', priority: 0.8 },
    { path: '/demo', priority: 0.8 },
    { path: '/partners', priority: 0.8 },
    ...CAMPAIGN_LANDING_SLUGS.map((slug) => ({
      path: `/solutions/${slug}`,
      priority: 0.8,
    })),
    { path: '/about', priority: 0.6 },
    { path: '/contact', priority: 0.6 },
    { path: '/privacy', priority: 0.4 },
    { path: '/terms', priority: 0.4 },
  ];

  const lastModified = new Date();
  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: route.priority,
  }));
}
