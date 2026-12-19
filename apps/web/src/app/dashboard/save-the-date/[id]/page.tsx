'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui';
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
  const queryClient = useQueryClient();
  const { enabled } = useSaveTheDateFlag();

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
            {[record.groomName, record.brideName].filter(Boolean).join(' & ') || 'Save the Date Studio'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
              record.status === 'PUBLISHED'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-ivory-200 text-ink-700'
            }`}
          >
            {record.status}
          </span>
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
