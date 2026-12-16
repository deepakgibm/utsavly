import type { Metadata } from 'next';
import { DemoInviteClient } from './DemoInviteClient';

export const metadata: Metadata = {
  title: 'Yash and Anjali — Interactive Wedding Invitation Showcase',
  description:
    'Interactive Hamara Utsav Guest Experience featuring Lord Ganesh blessings, 3D wedding envelope reveal, full-screen hero, multi-function schedule, venue directions, and travel-integrated RSVP.',
  alternates: {
    canonical: '/demo',
  },
  openGraph: {
    title: 'Yash and Anjali — Wedding Invitation (Sample Showcase)',
    description:
      '18 January 2027 • Royal Palace, Udaipur — Open your personalized invitation and share your arrival & RSVP.',
    url: '/demo',
    type: 'website',
    images: [{ url: '/images/hero-indian-wedding.jpg', width: 1200, height: 669, alt: 'Yash and Anjali Wedding' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Yash and Anjali — Wedding Invitation (Sample Showcase)',
    description:
      '18 January 2027 • Royal Palace, Udaipur — Open your personalized invitation and share your arrival & RSVP.',
    images: ['/images/hero-indian-wedding.jpg'],
  },
};

export default function DemoInvitationPage() {
  return <DemoInviteClient />;
}
