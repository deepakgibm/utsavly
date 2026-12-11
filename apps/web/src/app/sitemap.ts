import type { MetadataRoute } from 'next';
import { getServerMetadataOrigin } from '@/lib/app-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getServerMetadataOrigin();
  const routes = [
    '',
    '/features',
    '/templates',
    '/how-it-works',
    '/pricing',
    '/about',
    '/contact',
    '/login',
    '/register',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: route === '' ? 1 : 0.7,
  }));
}
