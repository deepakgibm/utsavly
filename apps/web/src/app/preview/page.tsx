import type { Metadata } from 'next';
import { buildPublicMetadata } from '@/lib/seo';
import { PreviewStudioClient } from './PreviewStudioClient';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Personalized Invitation Preview — Enter Your Names & Wedding Date',
  description:
    'Preview your digital wedding invitation immediately with Bride name, Groom name, and wedding date—zero sign-up required before creating an account.',
  path: '/preview',
});

export default function PreviewPage() {
  return <PreviewStudioClient />;
}
