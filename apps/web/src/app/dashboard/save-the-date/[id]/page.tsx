'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_SAVE_THE_DATE_RSVP_CONFIG, resolveOrderedCoupleNames } from '@utsavly/shared';
import { ArrowLeft, BarChart3, CopyPlus, EyeOff, ExternalLink, Share2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Button, Card } from '@/components/ui';
import { SaveTheDateDesigner } from '@/features/wedding/save-the-date/components/SaveTheDateDesigner';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { saveTheDateApi } from '@/features/wedding/save-the-date/services/saveTheDateApi';
import type { SaveTheDateFormData } from '@/features/wedding/save-the-date/types';

export default function EditSaveTheDatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setActiveEventId } = useDashboardEvent();
  const { enabled } = useSaveTheDateFlag();
  const [actionBusy, setActionBusy] = useState(false);
  const [openTemplatesOnInit, setOpenTemplatesOnInit] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('openTemplates') === '1') {
        setOpenTemplatesOnInit(true);
      }
    }
  }, []);

  const { data: record, isLoading, error, refetch } = useQuery({
    queryKey: ['save-the-date-record', id],
    queryFn: () => saveTheDateApi.getById(id),
    enabled,
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['save-the-date-templates'],
    queryFn: () => saveTheDateApi.listTemplates(),
    enabled,
  });

  useEffect(() => {
    if (record?.eventId) {
      setActiveEventId(record.eventId);
    }
  }, [record?.eventId, setActiveEventId]);

  if (isLoading) {
    return (
      <Card className="p-8 text-center text-sm text-ink-600">
        Loading Save the Date Studio...
      </Card>
    );
  }

  if (error || !record) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold text-maroon-900">
          Save the Date Not Found
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          {error instanceof Error ? error.message : 'Unable to load this Save the Date card.'}
        </p>
        <Link
          href="/dashboard/save-the-date"
          className="mt-5 inline-flex min-h-[40px] items-center rounded-xl bg-maroon-800 px-5 text-sm font-medium text-white"
        >
          Back to Cards
        </Link>
      </Card>
    );
  }

  const initialForm: SaveTheDateFormData = {
    eventId: record.eventId,
    groomName: record.groomName || '',
    brideName: record.brideName || '',
    hostSide: record.hostSide || 'BOTH_FAMILIES',
    coupleNameOrder: record.coupleNameOrder || 'BRIDE_FIRST',
    variantLabel: record.variantLabel || '',
    introMessage: record.introMessage || '',
    weddingDate: record.weddingDate ? record.weddingDate.slice(0, 10) : '',
    weddingTime: record.weddingTime || '',
    showTime: record.showTime,
    venueName: record.venueName || '',
    venueAddress: record.venueAddress || '',
    city: record.city || '',
    state: record.state || '',
    pinCode: record.pinCode || '',
    message: record.message || '',
    familyNames: record.familyNames || '',
    contactDetails: record.contactDetails || '',
    backgroundMusicUrl: record.backgroundMusicUrl || '',
    rsvpEnabled: Boolean(record.rsvpEnabled),
    rsvpConfig: record.rsvpConfig || { ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG },
    showFormalInviteLink: Boolean(record.showFormalInviteLink),
  };

  const ordered =
    record.orderedCoupleNames ||
    resolveOrderedCoupleNames({
      brideName: record.brideName,
      groomName: record.groomName,
      hostSide: record.hostSide,
      coupleNameOrder: record.coupleNameOrder,
    });

  const handleDuplicate = async () => {
    setActionBusy(true);
    try {
      const nextSide = record.hostSide === 'BRIDE_FAMILY' ? 'GROOM_FAMILY' : 'BRIDE_FAMILY';
      const copy = await saveTheDateApi.duplicate(record.id, {
        hostSide: nextSide,
        coupleNameOrder: nextSide === 'GROOM_FAMILY' ? 'GROOM_FIRST' : 'BRIDE_FIRST',
        variantLabel: nextSide === 'GROOM_FAMILY' ? "Groom's Family" : "Bride's Family",
      });
      await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
      router.push(`/dashboard/save-the-date/${copy.id}`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleUnpublish = async () => {
    setActionBusy(true);
    try {
      await saveTheDateApi.unpublish(record.id);
      await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
      await refetch();
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/save-the-date"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Save the Date Cards
          </Link>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            {record.groomName || record.brideName ? ordered.combined : 'Save the Date Studio'}
          </h1>
          {record.variantLabel && (
            <p className="text-xs font-medium text-gold-700">{record.variantLabel}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
              record.status === 'PUBLISHED'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-ivory-200 text-ink-700'
            }`}
          >
            {record.status}
          </span>
          <Link
            href={`/dashboard/save-the-date/${record.id}/analytics`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
          >
            <BarChart3 className="h-3.5 w-3.5" /> Analytics &amp; Early RSVPs
          </Link>
          <Button variant="outline" size="sm" onClick={handleDuplicate} disabled={actionBusy}>
            <CopyPlus className="h-3.5 w-3.5" /> Create Family Variant
          </Button>
          {record.status === 'PUBLISHED' && (
            <Button variant="ghost" size="sm" onClick={handleUnpublish} disabled={actionBusy}>
              <EyeOff className="h-3.5 w-3.5" /> Unpublish
            </Button>
          )}
          {record.status === 'PUBLISHED' && record.slug && (
            <Link
              href={`/save-the-date/${record.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open Public Card
            </Link>
          )}
        </div>
      </div>

      <SaveTheDateDesigner
        templates={templates}
        initialForm={initialForm}
        initialTemplateSlug={record.selectedTemplateSlug}
        initialTemplateId={record.selectedTemplateId}
        initialConfig={record.customizationConfig}
        record={record}
        initialShowTemplateDrawer={openTemplatesOnInit}
        onAutosave={async ({ form, templateSlug, templateId, config }) => {
          return saveTheDateApi.update(record.id, {
            ...form,
            selectedTemplateId: templateId && !templateId.startsWith('std-tpl-') ? templateId : undefined,
            selectedTemplateSlug: templateSlug,
            customizationConfig: config,
            isAutosave: true,
          });
        }}
        onSaveDraft={async ({ form, templateSlug, templateId, config }) => {
          const updated = await saveTheDateApi.update(record.id, {
            ...form,
            selectedTemplateId: templateId && !templateId.startsWith('std-tpl-') ? templateId : undefined,
            selectedTemplateSlug: templateSlug,
            customizationConfig: config,
          });
          await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
          await refetch();
          return updated;
        }}
        onPublish={async ({ form, templateSlug, templateId, config }) => {
          await saveTheDateApi.update(record.id, {
            ...form,
            selectedTemplateId: templateId && !templateId.startsWith('std-tpl-') ? templateId : undefined,
            selectedTemplateSlug: templateSlug,
            customizationConfig: config,
          });
          const published = await saveTheDateApi.publish(record.id);
          await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
          await refetch();
          return published;
        }}
      />
    </div>
  );
}
