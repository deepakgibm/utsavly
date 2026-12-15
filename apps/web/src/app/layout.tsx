import type { Metadata, Viewport } from 'next';
import { APP_BRAND } from '@utsavly/shared';
import './globals.css';
import { Providers } from '@/components/providers';
import { getServerMetadataOrigin } from '@/lib/app-url';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(getServerMetadataOrigin()),
  title: {
    default: APP_BRAND.fullTitle,
    template: `%s | ${APP_BRAND.name}`,
  },
  description: APP_BRAND.description,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: APP_BRAND.assets.icon, type: 'image/svg+xml' },
      { url: APP_BRAND.assets.iconDark, type: 'image/svg+xml', media: '(prefers-color-scheme: dark)' },
    ],
    shortcut: APP_BRAND.assets.icon,
    apple: APP_BRAND.assets.icon,
  },
  openGraph: {
    title: APP_BRAND.fullTitle,
    description: APP_BRAND.description,
    siteName: APP_BRAND.name,
    type: 'website',
    images: [{ url: APP_BRAND.assets.icon, alt: APP_BRAND.name }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: APP_BRAND.name,
  },
};

export const viewport: Viewport = {
  themeColor: APP_BRAND.colors.primary,
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-ivory-100 text-ink-900 antialiased">
        <a
          href="#main-content"
          className="visually-hidden fixed left-4 top-4 z-50 rounded-xl bg-maroon-800 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
