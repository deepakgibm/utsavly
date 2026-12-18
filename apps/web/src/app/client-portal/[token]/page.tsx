'use client';

import React, { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Clock, ShieldAlert, Users, Wallet } from 'lucide-react';
import { APP_BRAND } from '@utsavly/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { Badge, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface PublicClientPortalData {
  portalLabel: string;
  allowedSections: string[];
  organization: { name: string; city?: string | null; brandColor?: string | null };
  client?: { name: string; companyName?: string | null } | null;
  approvedSummaryNote?: string | null;
  expiresAt?: string | null;
  overview?: {
    title: string;
    eventType: string;
    traditionCode?: string | null;
    operationalStatus: string;
    mainEventDate: string;
    city?: string | null;
    primaryVenueName?: string | null;
  };
  functions?: Array<{
    id: string;
    title: string;
    functionDate: string;
    startTime: string;
    endTime?: string | null;
    venueName?: string | null;
    dressCode?: string | null;
  }>;
  milestones?: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    dueDate?: string | null;
    category: string;
  }>;
  budgetSummary?: {
    currency: string;
    approvedBudgetTotal: number;
    paymentsClearedTotal: number;
  };
  rsvpSummary?: {
    totalHouseholds: number;
    acceptedHouseholds: number;
    declinedHouseholds: number;
    pendingHouseholds: number;
    expectedAttendees: number;
  };
  vendorsPublic?: Array<{
    id: string;
    vendorName: string;
    category: string;
    status: string;
  }>;
}

export default function ClientPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { data, isLoading, error } = useQuery({
    queryKey: ['public-client-portal', token],
    queryFn: () =>
      apiFetch<PublicClientPortalData>(`/public/client-portal/${encodeURIComponent(token)}`, {
        skipAuth: true,
      }),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory-100 p-6">
        <BrandLogo variant="compact" surface="light" />
        <p className="mt-4 text-sm text-ink-600">Loading client portal summary...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-100 p-6">
        <Card className="max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-700" />
          <h1 className="mt-3 font-serif text-2xl font-bold text-maroon-900">
            Client Portal Unavailable
          </h1>
          <p className="mt-2 text-sm text-ink-600">
            {(error as Error)?.message ||
              'This read-only client portal link has expired or been revoked by your event planner.'}
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-100 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <Card className="border-gold-300/80 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                {data.organization.name} • Client Portal
              </p>
              <h1 className="mt-1 font-serif text-3xl font-bold text-maroon-900">
                {data.overview?.title || data.portalLabel}
              </h1>
              {data.client && (
                <p className="mt-1 text-sm text-ink-600">
                  Prepared for <strong>{data.client.name}</strong>
                </p>
              )}
            </div>
            <Badge variant="gold">Read-Only Client View</Badge>
          </div>
          {data.approvedSummaryNote && (
            <div className="mt-4 rounded-xl border border-ivory-200 bg-ivory-50 p-4 text-sm text-ink-700">
              {data.approvedSummaryNote}
            </div>
          )}
        </Card>

        {data.overview && (
          <Card className="p-5">
            <h2 className="font-serif text-xl font-semibold text-maroon-900">Event Snapshot</h2>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-ink-500">Main Date</p>
                <p className="font-semibold text-maroon-900">
                  {new Date(data.overview.mainEventDate).toLocaleDateString('en-IN', {
                    dateStyle: 'long',
                  })}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-500">Venue / City</p>
                <p className="font-semibold text-maroon-900">
                  {[data.overview.primaryVenueName, data.overview.city].filter(Boolean).join(', ') ||
                    'TBD'}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-500">Planning Stage</p>
                <Badge variant="success">{data.overview.operationalStatus}</Badge>
              </div>
            </div>
          </Card>
        )}

        {data.budgetSummary && (
          <Card className="p-5" data-testid="portal-budget-section">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <Wallet className="h-5 w-5 text-maroon-700" /> Approved Budget Summary
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-4">
                <p className="text-xs text-ink-500">Approved Estimate</p>
                <p className="mt-1 text-2xl font-bold text-maroon-900">
                  ₹{data.budgetSummary.approvedBudgetTotal.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-4">
                <p className="text-xs text-ink-500">Payments Cleared</p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  ₹{data.budgetSummary.paymentsClearedTotal.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </Card>
        )}

        {data.rsvpSummary && (
          <Card className="p-5" data-testid="portal-rsvp-section">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <Users className="h-5 w-5 text-maroon-700" /> Guest &amp; RSVP Progress (Aggregate)
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-ivory-50 p-3 text-center">
                <p className="text-xs text-ink-500">Households Invited</p>
                <p className="text-xl font-bold text-maroon-900">
                  {data.rsvpSummary.totalHouseholds}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-xs text-emerald-800">Accepted</p>
                <p className="text-xl font-bold text-emerald-900">
                  {data.rsvpSummary.acceptedHouseholds}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-center">
                <p className="text-xs text-amber-800">Pending</p>
                <p className="text-xl font-bold text-amber-900">
                  {data.rsvpSummary.pendingHouseholds}
                </p>
              </div>
              <div className="rounded-xl bg-ivory-50 p-3 text-center">
                <p className="text-xs text-ink-500">Expected Guests</p>
                <p className="text-xl font-bold text-maroon-900">
                  {data.rsvpSummary.expectedAttendees}
                </p>
              </div>
            </div>
          </Card>
        )}

        {data.functions && data.functions.length > 0 && (
          <Card className="p-5" data-testid="portal-functions-section">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <CalendarDays className="h-5 w-5 text-maroon-700" /> Functions &amp; Ceremonies
            </h2>
            <div className="mt-3 space-y-2">
              {data.functions.map((fn) => (
                <div
                  key={fn.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-ivory-50/70 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-maroon-900">{fn.title}</p>
                    <p className="text-xs text-ink-600">
                      {new Date(fn.functionDate).toLocaleDateString('en-IN', {
                        dateStyle: 'medium',
                      })}{' '}
                      • {fn.startTime}
                      {fn.venueName ? ` • ${fn.venueName}` : ''}
                    </p>
                  </div>
                  {fn.dressCode && <Badge variant="gold">{fn.dressCode}</Badge>}
                </div>
              ))}
            </div>
          </Card>
        )}

        {data.milestones && (
          <Card className="p-5" data-testid="portal-milestones-section">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <CheckCircle2 className="h-5 w-5 text-maroon-700" /> Planning Milestones
            </h2>
            {data.milestones.length === 0 ? (
              <p className="mt-2 text-xs text-ink-500">No shared milestones posted yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {data.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-white px-4 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-maroon-900">{m.title}</p>
                      <p className="text-xs text-ink-500">
                        {m.category}
                        {m.dueDate
                          ? ` • Target: ${new Date(m.dueDate).toLocaleDateString('en-IN')}`
                          : ''}
                      </p>
                    </div>
                    <Badge variant={m.status === 'COMPLETED' ? 'success' : 'gold'}>
                      {m.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {data.vendorsPublic && (
          <Card className="p-5" data-testid="portal-vendors-section">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <Clock className="h-5 w-5 text-maroon-700" /> Confirmed Vendor Partners
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {data.vendorsPublic.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50/70 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-maroon-900">{v.vendorName}</p>
                    <p className="text-ink-500">{v.category}</p>
                  </div>
                  <Badge variant={v.status === 'CONFIRMED' ? 'success' : 'gold'}>
                    {v.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        )}

        <footer className="pb-6 text-center text-xs text-ink-500">
          Powered by {APP_BRAND.name} • Scoped Read-Only Client Summary
        </footer>
      </div>
    </div>
  );
}
