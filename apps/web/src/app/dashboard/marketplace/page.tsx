'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Link2, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface OrganizerEnquiryRow {
  id: string;
  providerId: string;
  eventId?: string | null;
  eventTitle: string;
  eventCity: string;
  requirements: string;
  status: string;
  quotedAmountInr?: number | null;
  quoteCurrency: string;
  quoteScope?: string | null;
  quoteValidUntil?: string | null;
  providerResponseNote?: string | null;
  linkedEventVendorId?: string | null;
  shareContactConsent: boolean;
  provider: {
    id: string;
    businessName: string;
    slug: string;
    primaryCity: string;
    categories: string[];
    verificationStatus: string;
    isSponsored: boolean;
  };
}

export default function DashboardMarketplaceQuotesPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: enquiries = [], refetch } = useQuery({
    queryKey: ['my-marketplace-enquiries'],
    queryFn: () => apiFetch<OrganizerEnquiryRow[]>('/marketplace/my/enquiries'),
  });

  const selectMutation = useMutation({
    mutationFn: (enq: OrganizerEnquiryRow) =>
      apiFetch<{ deduplicated: boolean }>(`/marketplace/enquiries/${enq.id}/select`, {
        method: 'POST',
        body: JSON.stringify({
          eventId: activeEventId || enq.eventId,
        }),
      }),
    onSuccess: (res) => {
      setFeedback(
        res.deduplicated
          ? 'Updated existing Event Vendor record (no duplicate vendor or automatic expense created).'
          : 'Vendor associated with Event Vendors cleanly (no automatic expense created).',
      );
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-maroon-800" />
            <h1 className="font-serif text-3xl font-bold text-maroon-900">
              Marketplace Enquiries &amp; Quote Comparison
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-600">
            Compare formal vendor quotes side by side and associate your chosen provider into Event
            Vendors without creating duplicates or unapproved expense commitments.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/marketplace">
            <Button variant="outline">
              <ExternalLink className="h-4 w-4" /> Browse Marketplace
            </Button>
          </Link>
          <Link href="/dashboard/vendors">
            <Button>Open Event Vendors</Button>
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {enquiries.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-serif text-xl font-semibold text-maroon-900">
            No Marketplace Enquiries Sent Yet
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Explore vetted vendors on the Marketplace and request tailored quotations.
          </p>
          <Link href="/marketplace" className="mt-4 inline-block">
            <Button size="sm">Discover Vendors</Button>
          </Link>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-ink-600">
                <tr>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Event &amp; Status</th>
                  <th className="px-4 py-3">Quoted Amount</th>
                  <th className="px-4 py-3">Scope &amp; Response</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((e) => (
                  <tr key={e.id} className="border-b border-ivory-100">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-maroon-900">{e.provider.businessName}</p>
                      <p className="text-ink-500">
                        {e.provider.primaryCity} • {e.provider.categories.slice(0, 2).join(', ')}
                      </p>
                      <div className="mt-1 flex gap-1">
                        {e.provider.isSponsored && <Badge variant="gold">Sponsored</Badge>}
                        {e.provider.verificationStatus === 'VERIFIED' && (
                          <Badge variant="success">
                            <ShieldCheck className="mr-0.5 inline h-3 w-3" /> Verified
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-maroon-900">{e.eventTitle}</p>
                      <Badge variant={e.status === 'SELECTED' ? 'success' : 'gold'}>
                        {e.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-maroon-900">
                      {e.quotedAmountInr !== null && e.quotedAmountInr !== undefined
                        ? `₹${e.quotedAmountInr.toLocaleString('en-IN')}`
                        : 'Awaiting Quote'}
                    </td>
                    <td className="px-4 py-3 text-ink-600">
                      <p>{e.quoteScope || e.providerResponseNote || '—'}</p>
                      {e.quoteValidUntil && (
                        <p className="text-[11px] text-ink-400">
                          Valid until {new Date(e.quoteValidUntil).toLocaleDateString('en-IN')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant={e.status === 'SELECTED' ? 'outline' : 'primary'}
                        disabled={(!activeEventId && !e.eventId) || selectMutation.isPending}
                        onClick={() => selectMutation.mutate(e)}
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        {e.linkedEventVendorId
                          ? 'Sync to Event Vendor'
                          : activeEvent
                            ? `Link to ${activeEvent.title.slice(0, 18)}`
                            : 'Link to Event'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
