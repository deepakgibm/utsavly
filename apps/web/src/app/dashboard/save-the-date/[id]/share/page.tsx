'use client';

import React, { use, useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Card } from '@/components/ui';
import { SaveTheDateSharingWorkspace } from '@/features/wedding/save-the-date/components/SaveTheDateSharingWorkspace';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { saveTheDateApi } from '@/features/wedding/save-the-date/services/saveTheDateApi';

export default function SaveTheDateSharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { setActiveEventId } = useDashboardEvent();
  const { enabled } = useSaveTheDateFlag();

  const { data: record, isLoading, error } = useQuery({
    queryKey: ['save-the-date-record', id],
    queryFn: () => saveTheDateApi.getById(id),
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
        Loading Save the Date Preview &amp; Share...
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
          href="/dashboard/events"
          className="mt-5 inline-flex min-h-[40px] items-center rounded-xl bg-maroon-800 px-5 text-sm font-medium text-white"
        >
          Back to My Events
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          href={record.eventId ? '/dashboard/events' : '/dashboard/save-the-date'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />{' '}
          {record.eventId ? 'Back to My Events' : 'All Save the Date Cards'}
        </Link>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
          Preview &amp; Share: Save the Date
        </h1>
      </div>

      <SaveTheDateSharingWorkspace saveTheDateId={id} />
    </div>
  );
}
