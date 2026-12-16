import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Super Admin Portal',
  description: 'Hamara Utsav platform administration portal for users, events, invitations, guests, RSVPs, and settings.',
  robots: { index: false, follow: false },
};

export default function SuperAdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900"
      style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      {children}
    </div>
  );
}
