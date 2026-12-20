'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui';
import { SaveTheDateAnalyticsWorkspace } from '@/features/wedding/save-the-date/components/SaveTheDateAnalyticsWorkspace';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';

export default function SaveTheDateAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { enabled } = useSaveTheDateFlag();

  if (!enabled) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold text-maroon-900">
          Analytics Unavailable
        </h1>
        <Link
          href={`/dashboard/save-the-date/${id}`}
          className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-maroon-800 px-5 text-sm font-medium text-white"
        >
          Back to Designer
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href={`/dashboard/save-the-date/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Studio
        </Link>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
          Save the Date Analytics &amp; Early RSVPs
        </h1>
      </div>

      <SaveTheDateAnalyticsWorkspace saveTheDateId={id} />
    </div>
  );
}
