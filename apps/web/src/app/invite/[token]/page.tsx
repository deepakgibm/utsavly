import type { Metadata } from 'next';
import Link from 'next/link';
import { ServerApiError, serverApiFetch } from '@/lib/server-api';
import { GuestInviteClient, PublicGuestInvitePayload } from './GuestInviteClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  try {
    const invite = await serverApiFetch<PublicGuestInvitePayload>(`/public/invite/${token}`);
    return {
      title: `${invite.event.title} — Invitation for ${invite.household.householdName}`,
      description: invite.design.invitationMessage.slice(0, 155),
      robots: { index: false, follow: false },
      openGraph: {
        title: `${invite.event.title} — Utsavly Invitation`,
        description: invite.design.invitationMessage.slice(0, 155),
        type: 'website',
      },
    };
  } catch {
    return {
      title: 'Invitation | Utsavly',
      robots: { index: false, follow: false },
    };
  }
}

export default async function GuestInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  let data: PublicGuestInvitePayload | null = null;
  let errorTitle = 'Invitation Unavailable';
  let errorDetail =
    'This invitation link may be invalid, unpublished, expired, or revoked by the host.';

  try {
    data = await serverApiFetch<PublicGuestInvitePayload>(`/public/invite/${token}`);
  } catch (err) {
    if (err instanceof ServerApiError) {
      if (err.status === 410) {
        errorTitle = 'Invitation Link Revoked or Expired';
        errorDetail = err.message;
      } else if (err.status === 404) {
        errorTitle = 'Invitation Not Found or Unpublished';
        errorDetail = err.message;
      }
    }
  }

  if (!data) {
    return (
      <main id="main-content" className="flex min-h-screen items-center justify-center bg-ivory-100 px-4">
        <div className="max-w-md rounded-2xl border border-ivory-300 bg-white p-8 text-center shadow-soft">
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">{errorTitle}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-700">{errorDetail}</p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-maroon-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-maroon-700"
          >
            Visit Utsavly
          </Link>
        </div>
      </main>
    );
  }

  return <GuestInviteClient token={token} initialData={data} />;
}
