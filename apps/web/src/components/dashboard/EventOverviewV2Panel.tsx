'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Store, Workflow } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

const OPERATIONAL_STATUS_OPTIONS = [
  { value: 'PLANNING', label: 'Planning' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

export function EventOverviewV2Panel({
  eventId,
  overview,
  showPlanning,
  showVendors,
  onUpdated,
}: {
  eventId: string;
  overview: {
    operationalStatus?: string;
    traditionCode?: string | null;
    estimatedGuests?: number | null;
    totalAttending?: number;
    taskBreakdown?: Record<string, number>;
    manualVendorSummary?: {
      total: number;
      confirmed: number;
      shortlisted: number;
    };
    functionReadiness?: Array<{
      functionId: string;
      title: string;
      functionDate: string;
      readinessPercent: number;
      activeTasks: number;
      completedTasks: number;
      blockedTasks: number;
      requiredItems: number;
      arrangedRequiredItems: number;
      confirmedVendors: number;
    }>;
  };
  showPlanning: boolean;
  showVendors: boolean;
  onUpdated: () => Promise<unknown> | void;
}) {
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleLifecycleChange = async (operationalStatus: string) => {
    setUpdatingStatus(true);
    try {
      await apiFetch(`/events/${eventId}/lifecycle`, {
        method: 'PATCH',
        body: JSON.stringify({ operationalStatus }),
      });
      await onUpdated();
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSyncEstimatedGuests = async () => {
    if (typeof overview.totalAttending !== 'number') return;
    setUpdatingStatus(true);
    try {
      await apiFetch(`/events/${eventId}/lifecycle`, {
        method: 'PATCH',
        body: JSON.stringify({ estimatedGuests: overview.totalAttending }),
      });
      await onUpdated();
    } finally {
      setUpdatingStatus(false);
    }
  };

  const readinessList = overview.functionReadiness || [];
  const headcountMismatch =
    typeof overview.totalAttending === 'number' &&
    overview.totalAttending > 0 &&
    overview.estimatedGuests !== overview.totalAttending;

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <Workflow className="h-5 w-5 text-gold-700" /> Operational Lifecycle &amp; Readiness
            </h2>
            <p className="mt-0.5 text-xs text-ink-600">
              Operational planning status is tracked separately from your public invitation card
              visibility.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="op-status-select" className="text-xs font-semibold text-ink-700">
              Phase:
            </label>
            <select
              id="op-status-select"
              disabled={updatingStatus}
              value={overview.operationalStatus || 'PLANNING'}
              onChange={(e) => void handleLifecycleChange(e.target.value)}
              className="min-h-[38px] rounded-xl border border-ivory-300 bg-white px-3 text-xs font-semibold text-maroon-900"
            >
              {OPERATIONAL_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {headcountMismatch && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-950">
            <span>
              Confirmed RSVP headcount ({overview.totalAttending}) differs from your estimated
              guests ({overview.estimatedGuests ?? 'unset'}). Sync planning estimate?
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={updatingStatus}
              onClick={() => void handleSyncEstimatedGuests()}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Sync Estimate to {overview.totalAttending}
            </Button>
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {showPlanning && overview.taskBreakdown && (
            <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-maroon-900">Checklist Breakdown</span>
                <Link href="/dashboard/planning" className="text-maroon-800 hover:underline">
                  Open Checklist
                </Link>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="default">To Do: {overview.taskBreakdown.todo ?? 0}</Badge>
                <Badge variant="default">In Progress: {overview.taskBreakdown.inProgress ?? 0}</Badge>
                <Badge variant="gold">
                  Waiting Confirm: {overview.taskBreakdown.waitingConfirmation ?? 0}
                </Badge>
                <Badge variant="danger">Blocked: {overview.taskBreakdown.blocked ?? 0}</Badge>
                <Badge variant="success">Done: {overview.taskBreakdown.completed ?? 0}</Badge>
              </div>
            </div>
          )}

          {showVendors && overview.manualVendorSummary && (
            <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-maroon-900">
                  <Store className="h-3.5 w-3.5" /> Private Vendor Roster
                </span>
                <Link href="/dashboard/vendors" className="text-maroon-800 hover:underline">
                  Manage Vendors
                </Link>
              </div>
              <p className="mt-2 text-ink-700">
                <strong>{overview.manualVendorSummary.confirmed}</strong> confirmed •{' '}
                <strong>{overview.manualVendorSummary.shortlisted}</strong> shortlisted •{' '}
                <strong>{overview.manualVendorSummary.total}</strong> total
              </p>
            </div>
          )}
        </div>

        {showPlanning && readinessList.length > 0 && (
          <div className="mt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Function Readiness
            </h3>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {readinessList.map((fn) => (
                <div
                  key={fn.functionId}
                  className="rounded-xl border border-ivory-200 bg-white p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base font-semibold text-maroon-900">
                      {fn.title}
                    </span>
                    <Badge
                      variant={
                        fn.readinessPercent >= 80
                          ? 'success'
                          : fn.blockedTasks > 0
                            ? 'danger'
                            : 'gold'
                      }
                    >
                      {fn.readinessPercent}% ready
                    </Badge>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
                    <div
                      style={{ width: `${fn.readinessPercent}%` }}
                      className="h-full bg-maroon-800 transition-all"
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-ink-600">
                    Tasks: {fn.completedTasks}/{fn.activeTasks} • Required Items:{' '}
                    {fn.arrangedRequiredItems}/{fn.requiredItems} • Vendors: {fn.confirmedVendors}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export function EventOverviewV2Gate({
  eventId,
  overview,
}: {
  eventId?: string | null;
  overview?: any;
}) {
  const v2Flags = useV2FeatureFlags();
  const queryClient = useQueryClient();

  if (!eventId || !overview) return null;
  if (!v2Flags['v2.planningV2'] && !v2Flags['v2.manualVendors']) return null;

  return (
    <EventOverviewV2Panel
      eventId={eventId}
      overview={overview}
      showPlanning={v2Flags['v2.planningV2']}
      showVendors={v2Flags['v2.manualVendors']}
      onUpdated={() => queryClient.invalidateQueries({ queryKey: ['event-overview'] })}
    />
  );
}
