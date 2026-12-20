'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_GUEST_GROUPS } from '@utsavly/shared';
import { BedDouble, CalendarHeart, Download, Edit3, LockOpen, MailOpen, Plane } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog } from '@/components/ui';
import { SaveTheDateAnalyticsWorkspace } from '@/features/wedding/save-the-date/components/SaveTheDateAnalyticsWorkspace';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { apiFetch } from '@/lib/api';

interface RsvpReportResponse {
  summary: {
    totalHouseholds: number;
    respondedCount?: number;
    accepted: number;
    declined: number;
    maybe: number;
    pending: number;
    totalAdults: number;
    totalChildren: number;
    totalAttendees: number;
  };
  travelAnalytics?: {
    arrivalsByDate: Array<{ date: string; households: number; attendees: number }>;
    transportModes: Record<string, number>;
    expectedArrivalTimes: Array<{
      householdName: string;
      arrivalDate: string;
      arrivalTime: string;
    }>;
    travelAssistanceCount: number;
  } | null;
  hospitalityAnalytics?: {
    accommodationRequiredCount: number;
    pickupRequiredCount: number;
    dropRequiredCount: number;
    staySchedule: Array<{
      householdName: string;
      checkInDate: string | null;
      checkOutDate: string | null;
      pickupLocation: string | null;
      needsAccommodation: boolean;
      needsPickup: boolean;
      needsDrop: boolean;
    }>;
  } | null;
  functionTotals?: Array<{
    functionId: string;
    title: string;
    attendingHouseholds: number;
    adultsCount: number;
    childrenCount: number;
    totalAttendees: number;
  }>;
  items: Array<{
    householdId: string;
    householdName: string;
    guestGroup: string;
    familySide?: string | null;
    rsvp: {
      status: string;
      adultsCount: number;
      childrenCount: number;
      guestMessage?: string | null;
      arrivalDate?: string | null;
      arrivalTime?: string | null;
      arrivalUnconfirmed?: boolean;
      travelGroups?: Array<{
        id: string;
        travellersCount: number;
        transportMode: string;
        departureCity?: string;
        arrivalPoint?: string;
      }>;
      needsAccommodation?: boolean;
      checkInDate?: string | null;
      checkOutDate?: string | null;
      needsPickup?: boolean;
      needsDrop?: boolean;
      pickupLocation?: string | null;
      respondedAt?: string | null;
    };
  }>;
}

export default function RsvpManagementPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const { enabled: saveTheDateEnabled } = useSaveTheDateFlag();
  const [selectedTab, setSelectedTab] = useState<'final' | 'save-the-date'>('final');
  const [selectedStdId, setSelectedStdId] = useState<string>('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [functionFilter, setFunctionFilter] = useState('');
  const [editTarget, setEditTarget] = useState<RsvpReportResponse['items'][0] | null>(null);
  const [editStatus, setEditStatus] = useState('ACCEPTED');
  const [editAdults, setEditAdults] = useState(1);
  const [editChildren, setEditChildren] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    if (tabParam === 'save-the-date') {
      setSelectedTab('save-the-date');
    } else if (tabParam === 'final') {
      setSelectedTab('final');
    }
  }, []);

  const isWedding = activeEvent?.eventType === 'WEDDING';
  const saveTheDates =
    isWedding && saveTheDateEnabled ? activeEvent?.saveTheDates ?? [] : [];
  const hasSaveTheDate = saveTheDates.length > 0;
  const hasFullInvitation = isWedding
    ? (activeEvent?.hasFullInvitation ??
      (!hasSaveTheDate ? Boolean(activeEvent?.invitationDesign) : false))
    : true;
  const hasTwoInvitations = hasSaveTheDate && hasFullInvitation;
  const activeStd =
    saveTheDates.find((s) => s.id === selectedStdId) || saveTheDates[0] || null;

  const effectiveMode: 'final' | 'save-the-date' = hasTwoInvitations
    ? selectedTab
    : hasSaveTheDate && !hasFullInvitation
      ? 'save-the-date'
      : 'final';

  const { data: functions = [] } = useQuery({
    queryKey: ['rsvp-functions', activeEventId],
    queryFn: () =>
      apiFetch<Array<{ id: string; title: string }>>(`/events/${activeEventId}/functions`),
    enabled: Boolean(activeEventId && effectiveMode === 'final'),
  });

  const { data, refetch } = useQuery({
    queryKey: ['event-rsvps', activeEventId, groupFilter, statusFilter, functionFilter],
    queryFn: () => {
      const p = new URLSearchParams();
      if (groupFilter) p.set('guestGroup', groupFilter);
      if (statusFilter) p.set('status', statusFilter);
      if (functionFilter) p.set('functionId', functionFilter);
      return apiFetch<RsvpReportResponse>(`/events/${activeEventId}/rsvps?${p.toString()}`);
    },
    enabled: Boolean(activeEventId && effectiveMode === 'final'),
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const summary = data?.summary || {
    totalHouseholds: 0,
    respondedCount: 0,
    accepted: 0,
    declined: 0,
    maybe: 0,
    pending: 0,
    totalAdults: 0,
    totalChildren: 0,
    totalAttendees: 0,
  };
  const respondedCount =
    summary.respondedCount ?? summary.accepted + summary.declined + summary.maybe;

  const handleExport = async () => {
    const csv = await apiFetch<string>(`/events/${activeEventId}/rsvps/export.csv`);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hamara-utsav-rsvps.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReopen = async () => {
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString();
    await apiFetch(`/events/${activeEventId}/rsvps/reopen`, {
      method: 'POST',
      body: JSON.stringify({ until: nextWeek }),
    });
    window.alert('RSVPs reopened for 7 more days.');
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    await apiFetch(`/events/${activeEventId}/rsvps/${editTarget.householdId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: editStatus,
        adultsCount: editAdults,
        childrenCount: editChildren,
      }),
    });
    setEditTarget(null);
    await refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">RSVP Management</h1>
          <p className="mt-1 text-sm text-ink-700">
            Real-time household response tracking and headcount totals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasTwoInvitations && (
            <div
              role="tablist"
              aria-label="Select RSVP stage"
              data-testid="rsvp-invitation-switcher"
              className="flex w-full flex-col gap-1 rounded-2xl border border-ivory-300 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto sm:flex-row sm:gap-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === 'final'}
                onClick={() => setSelectedTab('final')}
                data-testid="switch-rsvp-final"
                className={`inline-flex w-full items-center justify-between gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:w-auto sm:justify-start ${
                  effectiveMode === 'final'
                    ? 'bg-maroon-800 text-white'
                    : 'text-maroon-900 hover:bg-ivory-100'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <MailOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>Full Wedding RSVP</span>
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] ${
                    effectiveMode === 'final'
                      ? 'bg-white/20 text-white'
                      : 'bg-ivory-200 text-ink-700'
                  }`}
                >
                  Authoritative
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === 'save-the-date'}
                onClick={() => setSelectedTab('save-the-date')}
                data-testid="switch-rsvp-std"
                className={`inline-flex w-full items-center justify-between gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:w-auto sm:justify-start ${
                  effectiveMode === 'save-the-date'
                    ? 'bg-maroon-800 text-white'
                    : 'text-maroon-900 hover:bg-ivory-100'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CalendarHeart className="h-3.5 w-3.5 shrink-0" />
                  <span>Save the Date RSVP</span>
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] ${
                    effectiveMode === 'save-the-date'
                      ? 'bg-white/20 text-white'
                      : 'bg-gold-100 text-maroon-900'
                  }`}
                >
                  Preliminary
                </span>
              </button>
            </div>
          )}

          {effectiveMode === 'final' && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleReopen}>
                <LockOpen className="h-4 w-4" /> Reopen RSVP (+7d)
              </Button>
              <Button size="sm" onClick={handleExport}>
                <Download className="h-4 w-4" /> Export RSVP CSV
              </Button>
            </div>
          )}
        </div>
      </div>

      {effectiveMode === 'save-the-date' && activeStd ? (
        <div className="space-y-4">
          {saveTheDates.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-xs">
              <span className="font-semibold text-maroon-900">Save the Date Card:</span>
              <select
                aria-label="Select Save the Date card for RSVP view"
                value={activeStd.id}
                onChange={(e) => setSelectedStdId(e.target.value)}
                className="h-9 rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 text-xs"
              >
                {saveTheDates.map((s) => (
                  <option key={s.id} value={s.id}>
                    {[s.variantLabel, s.groomName && s.brideName ? `${s.groomName} & ${s.brideName}` : s.id.slice(0, 8)]
                      .filter(Boolean)
                      .join(' — ')}
                  </option>
                ))}
              </select>
            </div>
          )}
          <SaveTheDateAnalyticsWorkspace saveTheDateId={activeStd.id} />
        </div>
      ) : (
        <>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: 'Invited', val: summary.totalHouseholds },
          { label: 'Responded', val: respondedCount },
          { label: 'Attendees', val: summary.totalAttendees },
          { label: 'Adults', val: summary.totalAdults },
          { label: 'Children', val: summary.totalChildren },
          { label: 'Accepted', val: summary.accepted },
          { label: 'Declined', val: summary.declined },
          { label: 'Pending', val: summary.pending },
        ].map((k) => (
          <Card key={k.label} className="p-4 text-center">
            <p className="text-[11px] uppercase tracking-wider text-ink-500">{k.label}</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">{k.val}</p>
          </Card>
        ))}
      </div>

      {/* Private Host/Coordinator Travel & Hospitality Analytics (only rendered when enabled) */}
      {(data?.travelAnalytics || data?.hospitalityAnalytics) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {data?.travelAnalytics && (
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2 border-b border-ivory-200 pb-3">
                <div className="flex items-center gap-2">
                  <Plane className="h-5 w-5 text-maroon-800" />
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-maroon-900">
                      Travel Analytics (Private)
                    </h2>
                    <p className="text-xs text-ink-600">
                      {data.travelAnalytics.travelAssistanceCount} households with arrival/transport plans
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-ink-500">
                    Travellers by Transport Mode
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {Object.entries(data.travelAnalytics.transportModes).map(([mode, count]) => (
                      <div key={mode} className="rounded-xl border border-ivory-200 bg-ivory-50 p-2 text-center">
                        <p className="text-[10px] font-semibold uppercase text-ink-500">{mode}</p>
                        <p className="mt-0.5 font-serif text-xl font-semibold text-maroon-900">{count}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {data.travelAnalytics.arrivalsByDate.length > 0 && (
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-ink-500">
                      Arrivals by Date
                    </p>
                    <div className="mt-1.5 space-y-1">
                      {data.travelAnalytics.arrivalsByDate.map((row) => (
                        <div
                          key={row.date}
                          className="flex items-center justify-between rounded-lg bg-ivory-50 px-3 py-1.5"
                        >
                          <span className="font-medium text-ink-900">{row.date}</span>
                          <span className="text-ink-700">
                            {row.households} households • {row.attendees} guests
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.travelAnalytics.expectedArrivalTimes.length > 0 && (
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-ink-500">
                      Expected Arrival Times
                    </p>
                    <div className="mt-1.5 space-y-1">
                      {data.travelAnalytics.expectedArrivalTimes.slice(0, 6).map((item, idx) => (
                        <div
                          key={`${item.householdName}-${idx}`}
                          className="flex items-center justify-between rounded-lg border border-ivory-200 px-3 py-1.5"
                        >
                          <span className="font-medium text-ink-900">{item.householdName}</span>
                          <span className="text-ink-600">
                            {item.arrivalDate} at {item.arrivalTime}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {data?.hospitalityAnalytics && (
            <Card className="p-5">
              <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
                <BedDouble className="h-5 w-5 text-maroon-800" />
                <div>
                  <h2 className="font-serif text-xl font-semibold text-maroon-900">
                    Hospitality &amp; Stay Analytics (Private)
                  </h2>
                  <p className="text-xs text-ink-600">
                    Accommodation check-ins, pickup &amp; return drop coordination
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 text-center">
                    <p className="text-[10px] font-semibold uppercase text-ink-500">Rooms Needed</p>
                    <p className="mt-0.5 font-serif text-2xl font-semibold text-maroon-900">
                      {data.hospitalityAnalytics.accommodationRequiredCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 text-center">
                    <p className="text-[10px] font-semibold uppercase text-ink-500">Pickup</p>
                    <p className="mt-0.5 font-serif text-2xl font-semibold text-maroon-900">
                      {data.hospitalityAnalytics.pickupRequiredCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 text-center">
                    <p className="text-[10px] font-semibold uppercase text-ink-500">Return Drop</p>
                    <p className="mt-0.5 font-serif text-2xl font-semibold text-maroon-900">
                      {data.hospitalityAnalytics.dropRequiredCount}
                    </p>
                  </div>
                </div>

                {data.hospitalityAnalytics.staySchedule.length > 0 && (
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-ink-500">
                      Stay &amp; Transfer Schedule
                    </p>
                    <div className="mt-1.5 space-y-1.5">
                      {data.hospitalityAnalytics.staySchedule.slice(0, 8).map((s, idx) => (
                        <div
                          key={`${s.householdName}-${idx}`}
                          className="rounded-lg border border-ivory-200 px-3 py-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-medium text-ink-900">{s.householdName}</span>
                            <span className="text-ink-600">
                              {[
                                s.needsAccommodation ? 'Room' : null,
                                s.needsPickup ? 'Pickup' : null,
                                s.needsDrop ? 'Drop' : null,
                              ]
                                .filter(Boolean)
                                .join(' • ')}
                            </span>
                          </div>
                          {(s.checkInDate || s.checkOutDate || s.pickupLocation) && (
                            <p className="mt-0.5 text-[11px] text-ink-600">
                              {s.checkInDate ? `In: ${s.checkInDate}` : ''}
                              {s.checkOutDate ? ` • Out: ${s.checkOutDate}` : ''}
                              {s.pickupLocation ? ` • Point: ${s.pickupLocation}` : ''}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      <Card className="flex flex-wrap gap-3 p-4">
        <select
          aria-label="Filter RSVP by group"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
        >
          <option value="">All Guest Groups</option>
          {DEFAULT_GUEST_GROUPS.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <select
          aria-label="Filter RSVP by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="DECLINED">Declined</option>
          <option value="MAYBE">Maybe</option>
          <option value="PENDING">Pending</option>
        </select>
        <select
          aria-label="Filter RSVP by function"
          value={functionFilter}
          onChange={(e) => setFunctionFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
        >
          <option value="">All Functions</option>
          {functions.map((fn) => (
            <option key={fn.id} value={fn.id}>{fn.title}</option>
          ))}
        </select>
      </Card>

      {data?.functionTotals && data.functionTotals.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.functionTotals.map((ft) => (
            <Card key={ft.functionId} className="p-4">
              <p className="font-serif text-lg font-semibold text-maroon-900">{ft.title}</p>
              <p className="mt-1 text-xs text-ink-600">
                {ft.attendingHouseholds} households • {ft.adultsCount} adults + {ft.childrenCount} children ({ft.totalAttendees} total)
              </p>
            </Card>
          ))}
        </div>
      )}

      <Card className="overflow-hidden">
        <div tabIndex={0} role="region" aria-label="RSVP responses table" className="table-wrapper">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase tracking-wider text-ink-500">
              <tr>
                <th scope="col" className="px-4 py-3">Household</th>
                <th scope="col" className="px-4 py-3">Group</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Adults</th>
                <th scope="col" className="px-4 py-3">Children</th>
                <th scope="col" className="px-4 py-3">Arrival &amp; Travel</th>
                <th scope="col" className="px-4 py-3">Stay / Pickup</th>
                <th scope="col" className="px-4 py-3">Message</th>
                <th scope="col" className="px-4 py-3">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {(data?.items || []).map((row) => (
                <tr key={row.householdId}>
                  <th scope="row" className="px-4 py-3 font-medium text-maroon-900">
                    {row.householdName}
                  </th>
                  <td className="px-4 py-3 text-xs">{row.guestGroup}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        row.rsvp.status === 'ACCEPTED'
                          ? 'success'
                          : row.rsvp.status === 'DECLINED'
                            ? 'danger'
                            : 'gold'
                      }
                    >
                      {row.rsvp.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{row.rsvp.adultsCount}</td>
                  <td className="px-4 py-3">{row.rsvp.childrenCount}</td>
                  <td className="px-4 py-3 text-xs text-ink-700">
                    {row.rsvp.status === 'DECLINED' || row.rsvp.status === 'PENDING'
                      ? '—'
                      : row.rsvp.arrivalUnconfirmed
                        ? 'Unconfirmed'
                        : row.rsvp.arrivalDate
                          ? `${new Date(row.rsvp.arrivalDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}${row.rsvp.arrivalTime ? ` ${row.rsvp.arrivalTime}` : ''}`
                          : 'Not set'}
                    {Array.isArray(row.rsvp.travelGroups) && row.rsvp.travelGroups.length > 0 && (
                      <span className="block text-[11px] text-ink-500">
                        {row.rsvp.travelGroups
                          .map((g) => `${g.transportMode} (${g.travellersCount})`)
                          .join(', ')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-700">
                    {row.rsvp.status === 'DECLINED' || row.rsvp.status === 'PENDING'
                      ? '—'
                      : [
                          row.rsvp.needsAccommodation ? 'Room' : null,
                          row.rsvp.needsPickup ? 'Pickup' : null,
                          row.rsvp.needsDrop ? 'Drop' : null,
                        ]
                          .filter(Boolean)
                          .join(' + ') || 'Self'}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-600">{row.rsvp.guestMessage || '—'}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditTarget(row);
                        setEditStatus(row.rsvp.status);
                        setEditAdults(row.rsvp.adultsCount);
                        setEditChildren(row.rsvp.childrenCount);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-maroon-800 hover:bg-ivory-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ModalDialog
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `Update RSVP — ${editTarget.householdName}` : 'Update RSVP'}
      >
        <form onSubmit={handleSaveOverride} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="override-status" className="text-sm font-medium">Response Status</label>
            <select
              id="override-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              className="min-h-[44px] rounded-xl border border-ivory-300 px-3 text-sm"
            >
              <option value="ACCEPTED">Accepted</option>
              <option value="DECLINED">Declined</option>
              <option value="MAYBE">Maybe</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Adults"
              type="number"
              min={0}
              max={50}
              value={editAdults}
              onChange={(e) => setEditAdults(Number(e.target.value) || 0)}
            />
            <Input
              label="Children"
              type="number"
              min={0}
              max={50}
              value={editChildren}
              onChange={(e) => setEditChildren(Number(e.target.value) || 0)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit">Save Override</Button>
          </div>
        </form>
      </ModalDialog>
        </>
      )}
    </div>
  );
}
