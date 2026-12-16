import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RESERVED_EVENT_SLUGS } from '@utsavly/shared';
import { ServerApiError, serverApiFetch } from '@/lib/server-api';
import { GuestInviteClient, PublicGuestInvitePayload } from '../../invite/[token]/GuestInviteClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventSlug: string; guestSlug: string }>;
}): Promise<Metadata> {
  const { eventSlug, guestSlug } = await params;
  if (RESERVED_EVENT_SLUGS.has(eventSlug.toLowerCase())) {
    return { title: 'Not Found | Hamara Utsav', robots: { index: false, follow: false } };
  }
  try {
    const invite = await serverApiFetch<PublicGuestInvitePayload>(
      `/public/event/${encodeURIComponent(eventSlug)}/guest/${encodeURIComponent(guestSlug)}`,
    );
    const formattedDate = new Intl.DateTimeFormat('en-IN', {
      timeZone: invite.event.timezone || 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(invite.event.mainEventDate || invite.event.startDate));
    const ogTitle = invite.household
      ? `${invite.design.coupleOrHostNames} — Personal Invitation for ${invite.household.householdName}`
      : `${invite.design.coupleOrHostNames} — ${invite.event.title}`;
    const ogDesc = `${formattedDate}${invite.event.city ? ` • ${invite.event.city}` : ''} — ${invite.design.invitationMessage.slice(0, 130)}`;
    const ogImage = invite.design.coverImageUrl || '/images/hero-indian-wedding.jpg';

    return {
      title: ogTitle,
      description: ogDesc,
      robots: { index: false, follow: false },
      openGraph: {
        title: ogTitle,
        description: ogDesc,
        type: 'website',
        images: [{ url: ogImage, alt: invite.design.coupleOrHostNames }],
      },
      twitter: {
        card: 'summary_large_image',
        title: ogTitle,
        description: ogDesc,
        images: [ogImage],
      },
    };
  } catch {
    return {
      title: 'Invitation | Hamara Utsav',
      robots: { index: false, follow: false },
    };
  }
}

export default async function BrandedGuestInvitePage({
  params,
}: {
  params: Promise<{ eventSlug: string; guestSlug: string }>;
}) {
  const { eventSlug, guestSlug } = await params;
  if (RESERVED_EVENT_SLUGS.has(eventSlug.toLowerCase())) {
    notFound();
  }
  let data: PublicGuestInvitePayload | null = null;
  let errorTitle = 'Invitation Unavailable';
  let errorDetail =
    'This invitation link may be invalid, unpublished, expired, or revoked by the host.';

  try {
    data = await serverApiFetch<PublicGuestInvitePayload>(
      `/public/event/${encodeURIComponent(eventSlug)}/guest/${encodeURIComponent(guestSlug)}`,
    );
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
            Visit Hamara Utsav
          </Link>
        </div>
      </main>
    );
  }

  return (
    <GuestInviteClient
      mode="slug-guest"
      eventSlug={eventSlug}
      guestSlug={guestSlug}
      initialData={data}
    />
  );
}
