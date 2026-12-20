'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatSaveTheDateParts,
  resolveOrderedCoupleNames,
  type InvitationHostSide,
} from '@utsavly/shared';
import {
  BarChart3,
  CalendarHeart,
  CopyPlus,
  ExternalLink,
  Pencil,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { SaveTheDateRenderer } from '@/features/wedding/save-the-date/components/SaveTheDateRenderer';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { saveTheDateApi } from '@/features/wedding/save-the-date/services/saveTheDateApi';

export default function SaveTheDateListPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { enabled, isLoading: loadingFlag } = useSaveTheDateFlag();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const { data: cards = [], isLoading, error } = useQuery({
    queryKey: ['save-the-date-list'],
    queryFn: () => saveTheDateApi.list(),
    enabled,
  });

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this Save the Date card? Your existing wedding invitations will NOT be affected.')) {
      return;
    }
    setDeletingId(id);
    try {
      await saveTheDateApi.remove(id);
      await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
    } finally {
      setDeletingId(null);
    }
  };

  const handleDuplicateVariant = async (id: string, hostSide?: InvitationHostSide) => {
    setDuplicatingId(id);
    try {
      const created = await saveTheDateApi.duplicate(
        id,
        hostSide
          ? {
              hostSide,
              coupleNameOrder: hostSide === 'GROOM_FAMILY' ? 'GROOM_FIRST' : 'BRIDE_FIRST',
              variantLabel:
                hostSide === 'BRIDE_FAMILY'
                  ? "Bride's Family"
                  : hostSide === 'GROOM_FAMILY'
                    ? "Groom's Family"
                    : 'Variant Copy',
            }
          : {},
      );
      await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
      router.push(`/dashboard/save-the-date/${created.id}`);
    } finally {
      setDuplicatingId(null);
    }
  };

  if (loadingFlag) {
    return (
      <Card className="p-8 text-center text-sm text-ink-600">
        Checking Save the Date availability...
      </Card>
    );
  }

  if (!enabled) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <CalendarHeart className="mx-auto h-10 w-10 text-gold-600" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
          Save the Date is Currently Disabled
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          This feature is behind the <code>SAVE_THE_DATE_ENABLED</code> flag until staged validation is complete. Your existing wedding invitations continue working normally.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex min-h-[42px] items-center rounded-xl bg-maroon-800 px-5 text-sm font-medium text-white"
        >
          Back to Overview
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Independent Wedding Product
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
            Save the Date Cards
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            Create, customize, and share announcement cards completely separately from your full Wedding Invitations.
          </p>
        </div>
        <Link
          href="/dashboard/save-the-date/new"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-maroon-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-maroon-700"
        >
          <Plus className="h-4 w-4" /> Create Save the Date
        </Link>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error instanceof Error ? error.message : 'Unable to load Save the Date cards.'}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-ivory-200" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-maroon-50 text-maroon-800">
            <CalendarHeart className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
            No Save the Date cards yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-600">
            Choose from 8 handcrafted floral, royal, Mughal, minimalist, and destination templates — customize every detail and share in minutes.
          </p>
          <Link
            href="/dashboard/save-the-date/new"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-maroon-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-maroon-700"
          >
            <Plus className="h-4 w-4" /> Create Your First Card
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const ordered =
              card.orderedCoupleNames ||
              resolveOrderedCoupleNames({
                brideName: card.brideName,
                groomName: card.groomName,
                hostSide: card.hostSide,
                coupleNameOrder: card.coupleNameOrder,
              });
            const couple =
              card.groomName || card.brideName ? ordered.combined : 'Untitled Couple';
            const dateParts = formatSaveTheDateParts(card.weddingDate);
            const previewConfig = {
              ...card.customizationConfig,
              layout: { ...card.customizationConfig.layout, orientation: 'portrait' as const },
            };
            return (
              <Card key={card.id} className="flex flex-col overflow-hidden">
                <div className="relative flex justify-center bg-ivory-100 p-4">
                  <div className="overflow-hidden rounded-lg shadow-md">
                    <SaveTheDateRenderer
                      data={{
                        groomName: card.groomName,
                        brideName: card.brideName,
                        hostSide: card.hostSide,
                        coupleNameOrder: card.coupleNameOrder,
                        introMessage: card.introMessage,
                        weddingDate: card.weddingDate,
                        weddingTime: card.weddingTime,
                        showTime: card.showTime,
                        venueName: card.venueName,
                        venueAddress: card.venueAddress,
                        city: card.city,
                        state: card.state,
                        pinCode: card.pinCode,
                        message: card.message,
                        familyNames: card.familyNames,
                        contactDetails: card.contactDetails,
                      }}
                      config={previewConfig}
                      scale={0.44}
                      interactiveAudio={false}
                    />
                  </div>
                  <div className="absolute right-3 top-3 flex flex-col items-end gap-1">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        card.status === 'PUBLISHED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-ivory-200 text-ink-700'
                      }`}
                    >
                      {card.status}
                    </span>
                    {card.variantLabel && (
                      <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[10px] font-semibold text-maroon-900">
                        {card.variantLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-maroon-900">{couple}</h3>
                    <p className="mt-0.5 text-xs text-ink-600">
                      {dateParts ? dateParts.fullDisplay : 'Date not set'}
                      {card.city ? ` • ${card.city}` : ''}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-gold-700">
                      Template: {card.selectedTemplate?.templateName || card.selectedTemplateSlug}
                    </p>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px] text-ink-500">
                      <span>{card.viewCount ?? 0} views</span>
                      <span>•</span>
                      <span>{card.shareCount ?? 0} shares</span>
                      {card.rsvpEnabled && (
                        <>
                          <span>•</span>
                          <span className="font-medium text-emerald-700">Early RSVP On</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-ivory-200 pt-3">
                    <Link
                      href={`/dashboard/save-the-date/${card.id}`}
                      className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-maroon-800 px-3 text-xs font-semibold text-white hover:bg-maroon-700"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Open Designer
                    </Link>
                    <Link
                      href={`/dashboard/save-the-date/${card.id}/share`}
                      className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-gold-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                      title="Preview & Share"
                      aria-label={`Preview and Share ${couple}`}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/dashboard/save-the-date/${card.id}/analytics`}
                      className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                      title="Analytics & Early RSVPs"
                      aria-label={`Analytics for ${couple}`}
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={duplicatingId === card.id}
                      onClick={() =>
                        handleDuplicateVariant(
                          card.id,
                          card.hostSide === 'BRIDE_FAMILY' ? 'GROOM_FAMILY' : 'BRIDE_FAMILY',
                        )
                      }
                      title="Create alternate family variant copy"
                      aria-label={`Duplicate ${couple} Save the Date`}
                      className="text-maroon-900 hover:bg-ivory-100"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </Button>
                    {card.status === 'PUBLISHED' && card.slug && (
                      <Link
                        href={`/save-the-date/${card.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-ink-700 hover:bg-ivory-50"
                        title="Open public card"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={deletingId === card.id}
                      onClick={() => handleDelete(card.id)}
                      aria-label={`Delete ${couple} Save the Date`}
                      className="text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
