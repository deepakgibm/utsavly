import type { MetadataRoute } from 'next';
import { getServerMetadataOrigin } from '@/lib/app-url';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getServerMetadataOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/features', '/templates', '/how-it-works', '/pricing', '/about', '/contact'],
        disallow: ['/invite/', '/dashboard/', '/admin/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
