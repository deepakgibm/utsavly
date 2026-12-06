'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_GUEST_GROUPS } from '@utsavly/shared';
import { Download, Edit3, LockOpen } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface RsvpReportResponse {
  summary: {
    totalHouseholds: number;
    accepted: number;
    declined: number;
    maybe: number;
    pending: number;
    totalAdults: number;
    totalChildren: number;
    totalAttendees: number;
  };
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
    maxAttendees: number;
    rsvp: {
      status: string;
      adultsCount: number;
      childrenCount: number;
      guestMessage?: string | null;
      respondedAt?: string | null;
    };
  }>;
}

export default function RsvpManagementPage() {
  const { activeEventId } = useDashboardEvent();
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [functionFilter, setFunctionFilter] = useState('');
  const [editTarget, setEditTarget] = useState<RsvpReportResponse['items'][0] | null>(null);
  const [editStatus, setEditStatus] = useState('ACCEPTED');
  const [editAdults, setEditAdults] = useState(1);
  const [editChildren, setEditChildren] = useState(0);

  const { data: functions = [] } = useQuery({
    queryKey: ['rsvp-functions', activeEventId],
    queryFn: () =>
      apiFetch<Array<{ id: string; title: string }>>(`/events/${activeEventId}/functions`),
    enabled: Boolean(activeEventId),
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
    enabled: Boolean(activeEventId),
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
    accepted: 0,
    declined: 0,
    maybe: 0,
    pending: 0,
    totalAdults: 0,
    totalChildren: 0,
    totalAttendees: 0,
  };

  const handleExport = async () => {
    const csv = await apiFetch<string>(`/events/${activeEventId}/rsvps/export.csv`);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'utsavly-rsvps.csv';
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
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleReopen}>
            <LockOpen className="h-4 w-4" /> Reopen RSVP (+7d)
          </Button>
          <Button size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export RSVP CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'Households', val: summary.totalHouseholds },
          { label: 'Accepted', val: summary.accepted },
          { label: 'Declined', val: summary.declined },
          { label: 'Maybe', val: summary.maybe },
          { label: 'Pending', val: summary.pending },
          { label: 'Adults', val: summary.totalAdults },
          { label: 'Children', val: summary.totalChildren },
        ].map((k) => (
          <Card key={k.label} className="p-4 text-center">
            <p className="text-[11px] uppercase tracking-wider text-ink-500">{k.label}</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">{k.val}</p>
          </Card>
        ))}
      </div>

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
              max={editTarget?.maxAttendees || 10}
              value={editAdults}
              onChange={(e) => setEditAdults(Number(e.target.value) || 0)}
            />
            <Input
              label="Children"
              type="number"
              min={0}
              max={editTarget?.maxAttendees || 10}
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
    </div>
  );
}
