import type { Metadata } from 'next';
import { APP_BRAND } from '@utsavly/shared';

export const DEFAULT_OG_IMAGE = '/images/og-hamara-utsav.jpg';

export interface PublicSeoOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogImage?: string;
  ogAlt?: string;
  useAbsoluteTitle?: boolean;
}

/**
 * Builds consistent Next.js page metadata with canonical URL, Open Graph, and Twitter card fields.
 */
export function buildPublicMetadata({
  title,
  description,
  path,
  keywords,
  ogImage = DEFAULT_OG_IMAGE,
  ogAlt = APP_BRAND.fullTitle,
  useAbsoluteTitle = false,
}: PublicSeoOptions): Metadata {
  const fullTitle = useAbsoluteTitle ? title : `${title} | ${APP_BRAND.name}`;
  return {
    title: useAbsoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: APP_BRAND.name,
      type: 'website',
      locale: 'en_IN',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImage],
    },
  };
}
