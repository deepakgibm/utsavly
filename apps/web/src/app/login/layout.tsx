import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Host Sign In',
  description: 'Sign in to your Hamara Utsav host workspace to design invitations, manage households, and track RSVPs.',
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
