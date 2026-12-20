import type { Metadata } from 'next';
import Link from 'next/link';
import { formatSaveTheDateParts, resolveOrderedCoupleNames } from '@utsavly/shared';
import type { PublicSaveTheDatePayload } from '@/features/wedding/save-the-date/types';
import { ServerApiError, serverApiFetch } from '@/lib/server-api';
import { PublicSaveTheDateClient } from './PublicSaveTheDateClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const card = await serverApiFetch<PublicSaveTheDatePayload>(
      `/save-the-date/public/${encodeURIComponent(slug)}`,
    );
    const ordered =
      card.orderedCoupleNames ||
      resolveOrderedCoupleNames({
        brideName: card.brideName,
        groomName: card.groomName,
        hostSide: card.hostSide,
        coupleNameOrder: card.coupleNameOrder,
      });
    const couple =
      card.groomName || card.brideName ? ordered.combined : 'Save the Date';
    const dateParts = formatSaveTheDateParts(card.weddingDate);
    const title = `Save the Date — ${couple}`;
    const desc = [
      dateParts?.fullDisplay,
      [card.venueName, card.city].filter(Boolean).join(', '),
      card.message,
    ]
      .filter(Boolean)
      .join(' • ')
      .slice(0, 160);

    return {
      title,
      description: desc,
      robots: { index: false, follow: false },
      openGraph: {
        title,
        description: desc,
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description: desc,
      },
    };
  } catch {
    return {
      title: 'Save the Date | Hamara Utsav',
      robots: { index: false, follow: false },
    };
  }
}

export default async function PublicSaveTheDatePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string; invite?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const token = typeof resolvedSearch?.t === 'string' ? resolvedSearch.t : undefined;
  const invite = typeof resolvedSearch?.invite === 'string' ? resolvedSearch.invite : undefined;

  const qs = new URLSearchParams();
  if (token) qs.set('t', token);
  if (invite) qs.set('invite', invite);
  const querySuffix = qs.toString() ? `?${qs.toString()}` : '';

  let card: PublicSaveTheDatePayload | null = null;
  let errorTitle = 'Save the Date Unavailable';
  let errorDetail = 'This Save the Date card may be unpublished, invalid, or removed.';

  try {
    card = await serverApiFetch<PublicSaveTheDatePayload>(
      `/save-the-date/public/${encodeURIComponent(slug)}${querySuffix}`,
    );
  } catch (err) {
    if (err instanceof ServerApiError && err.status === 404) {
      errorTitle = 'Card Not Found or Unpublished';
      errorDetail = err.message;
    }
  }

  if (!card) {
    return (
      <main
        id="main-content"
        className="flex min-h-screen items-center justify-center bg-[#F4EFE8] px-4"
      >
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

  return <PublicSaveTheDateClient card={card} token={token} guestSlug={invite} />;
}
