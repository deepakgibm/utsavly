'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { resolveOrderedCoupleNames } from '@utsavly/shared';
import { BarChart3, EyeOff, Pencil } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { saveTheDateApi } from '../services/saveTheDateApi';
import type { PublicSaveTheDatePayload } from '../types';
import { SaveTheDatePreview } from './SaveTheDatePreview';
import { SaveTheDateShareHouseholdsPanel } from './SaveTheDateShareHouseholdsPanel';

interface SubscriptionMeSummary {
  limits?: {
    allowPremiumThemes?: boolean;
  };
}

export function SaveTheDateSharingWorkspace({
  saveTheDateId,
  onStatusChanged,
}: {
  saveTheDateId: string;
  onStatusChanged?: () => void;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<'publish' | 'unpublish' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: record, isLoading, error, refetch } = useQuery({
    queryKey: ['save-the-date-record', saveTheDateId],
    queryFn: () => saveTheDateApi.getById(saveTheDateId),
    enabled: Boolean(saveTheDateId),
  });

  const { data: subSummary } = useQuery({
    queryKey: ['subscriptions-me'],
    queryFn: () => apiFetch<SubscriptionMeSummary>('/subscriptions/me'),
    retry: false,
  });

  if (isLoading) {
    return (
      <Card className="p-8 text-center text-sm text-ink-600">
        Loading Save the Date Preview &amp; Share...
      </Card>
    );
  }

  if (error || !record) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">
          Save the Date Not Found
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          {error instanceof Error ? error.message : 'Unable to load this Save the Date card.'}
        </p>
      </Card>
    );
  }

  const ordered =
    record.orderedCoupleNames ||
    resolveOrderedCoupleNames({
      brideName: record.brideName,
      groomName: record.groomName,
      hostSide: record.hostSide,
      coupleNameOrder: record.coupleNameOrder,
    });

  const fileSlug =
    [ordered.firstName, ordered.secondName]
      .filter(Boolean)
      .join('-')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-') || 'save-the-date';

  const isPremiumTemplate = Boolean(record.selectedTemplate?.isPremium);
  const allowPremiumThemes = subSummary?.limits?.allowPremiumThemes ?? true;
  const canDownload = !isPremiumTemplate || allowPremiumThemes;

  const guestPreviewCard: PublicSaveTheDatePayload = {
    id: record.id,
    slug: record.slug,
    groomName: record.groomName,
    brideName: record.brideName,
    hostSide: record.hostSide,
    coupleNameOrder: record.coupleNameOrder,
    orderedCoupleNames: ordered,
    variantLabel: record.variantLabel,
    introMessage: record.introMessage,
    weddingDate: record.weddingDate,
    weddingTime: record.weddingTime,
    showTime: record.showTime,
    timezone: record.timezone,
    venueName: record.venueName,
    venueAddress: record.venueAddress,
    city: record.city,
    state: record.state,
    pinCode: record.pinCode,
    message: record.message,
    familyNames: record.familyNames,
    contactDetails: record.contactDetails,
    backgroundMusicUrl: record.backgroundMusicUrl,
    rsvpEnabled: record.rsvpEnabled,
    rsvpConfig: record.rsvpConfig,
    showFormalInviteLink: record.showFormalInviteLink,
    formalInvitation: null,
    household: null,
    earlyRsvp: null,
    selectedTemplateSlug: record.selectedTemplateSlug,
    selectedTemplateName: record.selectedTemplate?.templateName || record.selectedTemplateSlug,
    customizationConfig: record.customizationConfig,
    publishedUrl: record.publishedUrl,
    publishedAt: record.publishedAt,
  };

  const handlePublish = async () => {
    setBusy('publish');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await saveTheDateApi.publish(record.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] }),
        queryClient.invalidateQueries({ queryKey: ['save-the-date-share-households', record.id] }),
        queryClient.invalidateQueries({ queryKey: ['host-events'] }),
      ]);
      await refetch();
      onStatusChanged?.();
      setStatusMsg('Your Save the Date invitation is now published and ready to share!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish Save the Date.');
    } finally {
      setBusy(null);
    }
  };

  const handleUnpublish = async () => {
    setBusy('unpublish');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await saveTheDateApi.unpublish(record.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] }),
        queryClient.invalidateQueries({ queryKey: ['save-the-date-share-households', record.id] }),
        queryClient.invalidateQueries({ queryKey: ['host-events'] }),
      ]);
      await refetch();
      onStatusChanged?.();
      setStatusMsg('Save the Date reverted to draft.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to unpublish.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6" data-testid="std-sharing-workspace">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white p-4">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
            Save the Date · {record.groomName || record.brideName ? ordered.combined : 'Draft Card'}
          </p>
          <p className="text-xs text-ink-600">
            {record.status === 'PUBLISHED'
              ? 'Published and ready for personalized guest sharing and downloads.'
              : 'Draft — preview and download exports anytime; publish to unlock shareable links.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="std-sharing-status-badge"
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
              record.status === 'PUBLISHED'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-ivory-200 text-ink-700'
            }`}
          >
            {record.status}
          </span>
          <Link
            href={`/dashboard/save-the-date/${record.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Design
          </Link>
          <Link
            href={`/dashboard/save-the-date/${record.id}/analytics`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
          >
            <BarChart3 className="h-3.5 w-3.5" /> Analytics &amp; RSVPs
          </Link>
          {record.status === 'PUBLISHED' && (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy !== null}
              onClick={handleUnpublish}
            >
              <EyeOff className="h-3.5 w-3.5" /> Unpublish
            </Button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      )}

      <SaveTheDatePreview
        data={{
          groomName: record.groomName,
          brideName: record.brideName,
          hostSide: record.hostSide,
          coupleNameOrder: record.coupleNameOrder,
          introMessage: record.introMessage,
          weddingDate: record.weddingDate ? record.weddingDate.slice(0, 10) : '',
          weddingTime: record.weddingTime,
          showTime: record.showTime,
          venueName: record.venueName,
          venueAddress: record.venueAddress,
          city: record.city,
          state: record.state,
          pinCode: record.pinCode,
          message: record.message,
          familyNames: record.familyNames,
          contactDetails: record.contactDetails,
          backgroundMusicUrl: record.backgroundMusicUrl,
        }}
        config={record.customizationConfig}
        shareUrl={record.publishedUrl}
        isSaved={true}
        isPublished={record.status === 'PUBLISHED'}
        showShareActions={record.status === 'PUBLISHED'}
        fileNameBase={`${fileSlug}-save-the-date`}
        canDownload={canDownload}
        downloadLockedReason="This design uses a Premium template. Upgrade your plan to export or publish."
        guestPreviewCard={guestPreviewCard}
        onPublish={record.status !== 'PUBLISHED' ? handlePublish : undefined}
        publishing={busy === 'publish'}
      />

      <SaveTheDateShareHouseholdsPanel
        record={record}
        onRecordLinked={() => {
          void refetch();
        }}
      />
    </div>
  );
}
