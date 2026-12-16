import type { Metadata } from 'next';
import { buildPublicMetadata } from '@/lib/seo';
import { TemplatesCatalogClient } from './TemplatesCatalogClient';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Invitation Templates — Royal Hindu Wedding, Birthday & Festive Designs',
  description:
    'Preview interactive Hamara Utsav invitation themes including Ram Mandir – Ayodhya, Royal Mughal Emerald & Ivory, Modern Indian, and Anniversary editions.',
  path: '/templates',
  keywords: [
    'Hindu wedding invitation templates',
    'Ram Mandir Ayodhya wedding card',
    'digital wedding invitation themes India',
    'interactive Indian wedding card preview',
  ],
});

export default function TemplatesPage() {
  return <TemplatesCatalogClient />;
}
