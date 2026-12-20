'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  HelpCircle,
  Link2,
  Share2,
  Users,
  XCircle,
} from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { saveTheDateApi } from '../services/saveTheDateApi';

const STATUS_BADGE: Record<string, string> = {
  PLANNING_TO_ATTEND: 'bg-emerald-100 text-emerald-800',
  TENTATIVE: 'bg-amber-100 text-amber-800',
  UNABLE_TO_ATTEND: 'bg-rose-100 text-rose-800',
};

const STATUS_LABEL: Record<string, string> = {
  PLANNING_TO_ATTEND: 'Planning to Attend',
  TENTATIVE: 'Tentative',
  UNABLE_TO_ATTEND: 'Unable to Attend',
};

export function SaveTheDateAnalyticsWorkspace({
  saveTheDateId,
}: {
  saveTheDateId: string;
}) {
  const queryClient = useQueryClient();

  const [familySide, setFamilySide] = useState('');
  const [guestGroup, setGuestGroup] = useState('');
  const [responseStatus, setResponseStatus] = useState('');
  const [search, setSearch] = useState('');
  const [mergeSelections, setMergeSelections] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const { data: analytics, isLoading, error } = useQuery({
    queryKey: [
      'save-the-date-analytics',
      saveTheDateId,
      familySide,
      guestGroup,
      responseStatus,
      search,
    ],
    queryFn: () =>
      saveTheDateApi.getAnalytics(saveTheDateId, {
        familySide: familySide || undefined,
        guestGroup: guestGroup || undefined,
        responseStatus: responseStatus || undefined,
        search: search || undefined,
      }),
    enabled: Boolean(saveTheDateId),
  });

  const handleMatch = async (rsvpId: string, action: 'MERGED' | 'DISMISSED') => {
    setActionMsg(null);
    setBusyId(rsvpId);
    try {
      const targetHousehold = mergeSelections[rsvpId];
      await saveTheDateApi.matchRsvp(
        saveTheDateId,
        rsvpId,
        action,
        action === 'MERGED' ? targetHousehold : undefined,
      );
      setActionMsg(
        action === 'MERGED'
          ? 'Early RSVP matched and merged with household.'
          : 'Public submission dismissed from headcount.',
      );
      await queryClient.invalidateQueries({
        queryKey: ['save-the-date-analytics', saveTheDateId],
      });
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCsvExport = async () => {
    setDownloading(true);
    try {
      const csv = await saveTheDateApi.downloadAnalyticsCsv(saveTheDateId, {
        familySide: familySide || undefined,
        guestGroup: guestGroup || undefined,
        responseStatus: responseStatus || undefined,
        search: search || undefined,
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `save-the-date-early-rsvps-${saveTheDateId.slice(0, 8)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="p-8 text-center text-sm text-ink-600">
        Loading Save the Date RSVPs &amp; Analytics...
      </Card>
    );
  }

  if (error || !analytics) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">
          Early RSVPs Unavailable
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          {error instanceof Error ? error.message : 'Unable to load Save the Date responses.'}
        </p>
      </Card>
    );
  }

  const m = analytics.metrics;
  const pendingReviewRows = analytics.responses.filter(
    (r) => r.matchedStatus === 'PENDING_REVIEW',
  );

  return (
    <div className="space-y-6" data-testid="std-rsvp-analytics-workspace">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
            Save the Date · Preliminary Responses
          </p>
          <p className="text-xs text-ink-600">
            {analytics.title || 'Save the Date'}
            {analytics.variantLabel ? ` • ${analytics.variantLabel}` : ''}
          </p>
        </div>

        <Button onClick={handleCsvExport} disabled={downloading} variant="outline" size="sm">
          <Download className="h-4 w-4" />
          {downloading ? 'Exporting...' : 'Export Early RSVP CSV'}
        </Button>
      </div>

      {actionMsg && (
        <div
          role="status"
          className="rounded-xl border border-gold-300 bg-ivory-100 px-4 py-2.5 text-xs font-medium text-maroon-900"
        >
          {actionMsg}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Card Views</span>
            <Eye className="h-4 w-4 text-gold-600" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-bold text-maroon-900">{m.viewCount}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Shares Tracked</span>
            <Share2 className="h-4 w-4 text-gold-600" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-bold text-maroon-900">{m.shareCount}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Early Responses</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-bold text-maroon-900">
            {m.totalEarlyResponses}
          </p>
          <p className="text-[11px] text-ink-500">
            {m.responseRate}% of {m.invitedHouseholds} invited
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Preliminary Headcount</span>
            <Users className="h-4 w-4 text-maroon-800" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-bold text-maroon-900">
            {m.totalExpectedAttendance}
          </p>
          <p className="text-[11px] text-ink-500">
            {m.expectedAdults} Adults · {m.expectedChildren} Children
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Awaiting Early Reply</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 font-serif text-2xl font-bold text-maroon-900">{m.awaitingCount}</p>
          <p className="text-[11px] text-ink-500">
            {m.pendingReviewCount} pending host review
          </p>
        </Card>
      </div>

      {/* Preliminary vs Authoritative Comparison Banner */}
      <Card className="border-gold-300 bg-ivory-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
              Preliminary vs. Final Wedding RSVP (Isolated Stages — No Double Counting)
            </p>
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-700">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                Planning: <strong>{m.planningCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <HelpCircle className="h-3.5 w-3.5 text-amber-700" />
                Tentative: <strong>{m.tentativeCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3.5 w-3.5 text-rose-700" />
                Unable: <strong>{m.unableCount}</strong>
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-right">
            <p className="text-[11px] text-ink-500">Authoritative Final Confirmed (Separate)</p>
            <p className="font-serif text-xl font-bold text-maroon-900">
              {m.finalStage.confirmedAttendees} guests ({m.finalStage.confirmedHouseholds} households)
            </p>
          </div>
        </div>
      </Card>

      {/* Pending Review Queue */}
      {pendingReviewRows.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-maroon-900">
              Public Submissions Awaiting Host Match ({pendingReviewRows.length})
            </h2>
          </div>
          <div className="space-y-2">
            {pendingReviewRows.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-maroon-900">
                    {row.respondentName || 'Unnamed Guest'}{' '}
                    <span className="font-normal text-ink-500">
                      ({STATUS_LABEL[row.responseStatus] || row.responseStatus},{' '}
                      {row.responseStatus === 'UNABLE_TO_ATTEND'
                        ? 0
                        : (row.adultsCount || 0) + (row.childrenCount || 0)}{' '}
                      expected)
                    </span>
                  </p>
                  <p className="text-[11px] text-ink-500">
                    {[row.respondentPhone, row.respondentEmail].filter(Boolean).join(' • ') ||
                      'No contact info'}
                    {row.guestMessage ? ` — "${row.guestMessage}"` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Select household for ${row.respondentName || 'guest'}`}
                    value={mergeSelections[row.id] || ''}
                    onChange={(e) =>
                      setMergeSelections((prev) => ({ ...prev, [row.id]: e.target.value }))
                    }
                    className="h-8 rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                  >
                    <option value="">Select Household to Link...</option>
                    {analytics.households.map((hh) => (
                      <option key={hh.id} value={hh.id}>
                        {hh.householdName} ({hh.guestGroup})
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    disabled={!mergeSelections[row.id] || busyId === row.id}
                    onClick={() => handleMatch(row.id, 'MERGED')}
                  >
                    <Link2 className="h-3.5 w-3.5" /> Link &amp; Merge
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === row.id}
                    onClick={() => handleMatch(row.id, 'DISMISSED')}
                    className="text-red-700"
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filters & Response Table */}
      <Card className="p-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            type="search"
            aria-label="Search early RSVP responses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guest, email, or note..."
            className="h-9 rounded-lg border border-ivory-300 px-3 text-xs"
          />
          <select
            aria-label="Filter early RSVP by side"
            value={familySide}
            onChange={(e) => setFamilySide(e.target.value)}
            className="h-9 rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
          >
            <option value="">All Family Sides</option>
            <option value="BRIDE">Bride&apos;s Side</option>
            <option value="GROOM">Groom&apos;s Side</option>
            <option value="BOTH">Both Sides</option>
          </select>
          <input
            type="text"
            aria-label="Filter early RSVP by guest group"
            value={guestGroup}
            onChange={(e) => setGuestGroup(e.target.value)}
            placeholder="Filter Guest Group (e.g., VIP)"
            className="h-9 rounded-lg border border-ivory-300 px-3 text-xs"
          />
          <select
            aria-label="Filter early RSVP by status"
            value={responseStatus}
            onChange={(e) => setResponseStatus(e.target.value)}
            className="h-9 rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
          >
            <option value="">All Early Statuses</option>
            <option value="PLANNING_TO_ATTEND">Planning to Attend</option>
            <option value="TENTATIVE">Tentative</option>
            <option value="UNABLE_TO_ATTEND">Unable to Attend</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-ivory-200 text-[11px] uppercase tracking-wider text-ink-500">
              <tr>
                <th className="py-2.5 pr-3">Guest / Household</th>
                <th className="py-2.5 px-3">Side / Group</th>
                <th className="py-2.5 px-3">Early Status</th>
                <th className="py-2.5 px-3">Expected</th>
                <th className="py-2.5 px-3">Match</th>
                <th className="py-2.5 px-3">Arrival / Wishes</th>
                <th className="py-2.5 pl-3">Responded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-100">
              {analytics.responses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-ink-500">
                    No early Save the Date responses match these filters yet.
                  </td>
                </tr>
              ) : (
                analytics.responses.map((r) => {
                  const isUnable = r.responseStatus === 'UNABLE_TO_ATTEND';
                  return (
                    <tr key={r.id} className="hover:bg-ivory-50/70">
                      <td className="py-3 pr-3 font-medium text-maroon-900">
                        <div>{r.householdName || r.respondentName || 'Guest'}</div>
                        {(r.respondentPhone || r.respondentEmail) && (
                          <div className="text-[11px] font-normal text-ink-500">
                            {[r.respondentPhone, r.respondentEmail].filter(Boolean).join(' • ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-ink-600">
                        {[r.familySide, r.guestGroup].filter(Boolean).join(' / ') || 'Public'}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            STATUS_BADGE[r.responseStatus] || 'bg-ivory-200 text-ink-700'
                          }`}
                        >
                          {STATUS_LABEL[r.responseStatus] || r.responseStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-ink-700">
                        {isUnable ? '0' : `${r.adultsCount}A + ${r.childrenCount}C`}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-ink-600">{r.matchedStatus}</td>
                      <td className="py-3 px-3 max-w-xs text-ink-600">
                        {!isUnable && r.expectedArrivalDate && (
                          <span className="mr-1.5 rounded bg-ivory-100 px-1.5 py-0.5 text-[10px]">
                            Arrival: {r.expectedArrivalDate.slice(0, 10)}
                          </span>
                        )}
                        {r.guestMessage}
                      </td>
                      <td className="py-3 pl-3 text-[11px] text-ink-500">
                        {new Date(r.respondedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
