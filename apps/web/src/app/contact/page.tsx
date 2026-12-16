import type { Metadata } from 'next';
import { buildPublicMetadata } from '@/lib/seo';
import { ContactFormClient } from './ContactFormClient';

export const metadata: Metadata = buildPublicMetadata({
  title: 'Contact Us',
  description:
    'Reach the Hamara Utsav team for help with multi-function celebrations, custom wedding themes, or event planner partnerships.',
  path: '/contact',
});

export default function ContactPage() {
  return <ContactFormClient />;
}
