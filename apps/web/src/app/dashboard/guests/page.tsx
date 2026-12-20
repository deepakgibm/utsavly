'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_GUEST_GROUPS } from '@utsavly/shared';
import { ArrowLeft, Download, Edit3, Plus, RefreshCw, Search, ShieldOff, Trash2, Upload } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface HouseholdRow {
  id: string;
  householdName: string;
  primaryContactName?: string | null;
  phone?: string | null;
  email?: string | null;
  familySide?: string | null;
  guestGroup: string;
  maxAttendees: number;
  internalNotes?: string | null;
  invitationStatus: string;
  isRevoked: boolean;
  members: Array<{ id: string; fullName: string; isChild: boolean }>;
  rsvp?: { status: string; adultsCount: number; childrenCount: number } | null;
}

export default function GuestsPage() {
  const queryClient = useQueryClient();
  const { activeEventId, activeEvent, refetchEvents } = useDashboardEvent();
  const [returnTo, setReturnTo] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = new URLSearchParams(window.location.search).get('returnTo');
    if (raw && raw.startsWith('/dashboard/')) {
      setReturnTo(raw);
    }
  }, []);

  const invalidateSharedGuestViews = async () => {
    await Promise.all([
      refetch(),
      queryClient.invalidateQueries({ queryKey: ['save-the-date-share-households'] }),
      queryClient.invalidateQueries({ queryKey: ['sharing-households'] }),
      queryClient.invalidateQueries({ queryKey: ['household-share'] }),
    ]);
    await refetchEvents();
  };
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [householdName, setHouseholdName] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [familySide, setFamilySide] = useState('Bride Family');
  const [guestGroup, setGuestGroup] = useState('Friends');
  const [maxAttendees, setMaxAttendees] = useState(3);
  const [membersText, setMembersText] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const [csvText, setCsvText] = useState(
    'householdName,primaryContactName,phone,email,familySide,guestGroup,maxAttendees\nGupta Family,Amit Gupta,+919800112233,amit@example.com,Groom Family,Relatives,4',
  );

  const { data, refetch, isLoading } = useQuery({
    queryKey: ['event-households', activeEventId, search, groupFilter, rsvpFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (groupFilter) params.set('guestGroup', groupFilter);
      if (rsvpFilter) params.set('rsvpStatus', rsvpFilter);
      return apiFetch<{ items: HouseholdRow[]; meta: { total: number } }>(
        `/events/${activeEventId}/households?${params.toString()}`,
      );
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

  const openCreateHousehold = () => {
    setEditingId(null);
    setHouseholdName('');
    setPrimaryContactName('');
    setPhone('');
    setEmail('');
    setFamilySide('Bride Family');
    setGuestGroup('Friends');
    setMaxAttendees(3);
    setMembersText('');
    setInternalNotes('');
    setAddOpen(true);
  };

  const openEditHousehold = (h: HouseholdRow) => {
    setEditingId(h.id);
    setHouseholdName(h.householdName);
    setPrimaryContactName(h.primaryContactName || '');
    setPhone(h.phone || '');
    setEmail(h.email || '');
    setFamilySide(h.familySide || '');
    setGuestGroup(h.guestGroup || 'Friends');
    setMaxAttendees(h.maxAttendees);
    setMembersText(
      h.members.map((m) => `${m.fullName}${m.isChild ? ' (Child)' : ''}`).join('\n'),
    );
    setInternalNotes(h.internalNotes || '');
    setAddOpen(true);
  };

  const handleSaveHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const members = membersText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const isChild = line.toLowerCase().includes('(child)');
          return {
            fullName: line.replace(/\(child\)/gi, '').replace(/\(adult\)/gi, '').trim(),
            isChild,
          };
        });

      const payload = {
        householdName,
        primaryContactName: primaryContactName || undefined,
        phone: phone || undefined,
        email: email || undefined,
        familySide: familySide || undefined,
        guestGroup,
        maxAttendees,
        internalNotes: internalNotes || undefined,
        members,
      };

      if (editingId) {
        await apiFetch(`/events/${activeEventId}/households/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setStatusMsg('Household updated.');
      } else {
        await apiFetch(`/events/${activeEventId}/households`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setStatusMsg('Household added with a unique invitation token.');
      }
      setAddOpen(false);
      await invalidateSharedGuestViews();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save household');
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ importedCount: number; duplicateCount: number }>(
        `/events/${activeEventId}/households/import`,
        {
          method: 'POST',
          body: JSON.stringify({ csvText }),
        },
      );
      setImportOpen(false);
      setStatusMsg(
        `Imported ${res.importedCount} households (${res.duplicateCount} duplicates skipped).`,
      );
      await invalidateSharedGuestViews();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV import failed');
    }
  };

  const handleExportCsv = async () => {
    const csv = await apiFetch<string>(`/events/${activeEventId}/households/export.csv`);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hamara-utsav-guests.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRegenerate = async (id: string) => {
    await apiFetch(`/events/${activeEventId}/households/${id}/regenerate-token`, {
      method: 'POST',
    });
    setStatusMsg('Invitation link regenerated.');
    await invalidateSharedGuestViews();
  };

  const handleRevoke = async (id: string) => {
    if (!window.confirm('Revoke this household invitation link?')) return;
    await apiFetch(`/events/${activeEventId}/households/${id}/revoke-token`, {
      method: 'POST',
    });
    setStatusMsg('Invitation link revoked.');
    await invalidateSharedGuestViews();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this household from the guest list?')) return;
    await apiFetch(`/events/${activeEventId}/households/${id}`, { method: 'DELETE' });
    await invalidateSharedGuestViews();
  };

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {returnTo && (
            <Link
              href={returnTo}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Selected Invitation
            </Link>
          )}
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">
            Guests &amp; Households
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Manage families, member counts, allowances, and tokens for {activeEvent?.title}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" /> Import CSV
          </Button>
          <Button size="sm" onClick={openCreateHousehold}>
            <Plus className="h-4 w-4" /> Add Household
          </Button>
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <Card className="p-4">
        <search>
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                type="search"
                aria-label="Search households"
                placeholder="Search household, contact, phone, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-ivory-300 bg-white pl-9 pr-3 text-sm"
              />
            </div>
            <select
              aria-label="Filter by guest group"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
            >
              <option value="">All Guest Groups</option>
              {DEFAULT_GUEST_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by RSVP status"
              value={rsvpFilter}
              onChange={(e) => setRsvpFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
            >
              <option value="">All RSVP Statuses</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="DECLINED">Declined</option>
              <option value="MAYBE">Maybe</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>
        </search>
      </Card>

      <Card className="overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Guest households table" className="table-wrapper">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="visually-hidden">Guest households and invitation statuses</caption>
            <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase tracking-wider text-ink-500">
              <tr>
                <th scope="col" className="px-4 py-3">Household</th>
                <th scope="col" className="px-4 py-3">Members</th>
                <th scope="col" className="px-4 py-3">Group / Side</th>
                <th scope="col" className="px-4 py-3">Allowance</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-500">
                    Loading households...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-500">
                    No households match your filter. Add a household to begin.
                  </td>
                </tr>
              ) : (
                items.map((h) => (
                  <tr key={h.id} className="hover:bg-ivory-50/60">
                    <th scope="row" className="px-4 py-3 font-medium text-maroon-900">
                      <div>{h.householdName}</div>
                      <div className="text-xs font-normal text-ink-500">
                        {h.phone || h.email || h.primaryContactName || '—'}
                      </div>
                    </th>
                    <td className="px-4 py-3 text-xs text-ink-700">
                      {h.members.length > 0
                        ? h.members.map((m) => m.fullName).join(', ')
                        : 'Not listed'}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <Badge variant="maroon">{h.guestGroup}</Badge>
                      {h.familySide && <div className="mt-1 text-ink-500">{h.familySide}</div>}
                    </td>
                    <td className="px-4 py-3 font-semibold text-maroon-900">
                      {h.maxAttendees}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge
                          variant={
                            h.invitationStatus === 'RESPONDED'
                              ? 'success'
                              : h.invitationStatus === 'OPENED'
                                ? 'gold'
                                : 'default'
                          }
                        >
                          {h.invitationStatus}
                        </Badge>
                        {h.isRevoked && <Badge variant="danger">Token Revoked</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Edit household"
                          aria-label={`Edit ${h.householdName}`}
                          onClick={() => openEditHousehold(h)}
                          className="rounded-lg p-2 text-maroon-800 hover:bg-ivory-200"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Regenerate invitation link"
                          aria-label={`Regenerate token for ${h.householdName}`}
                          onClick={() => handleRegenerate(h.id)}
                          className="rounded-lg p-2 text-ink-700 hover:bg-ivory-200"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Revoke invitation link"
                          aria-label={`Revoke token for ${h.householdName}`}
                          onClick={() => handleRevoke(h.id)}
                          className="rounded-lg p-2 text-amber-700 hover:bg-amber-50"
                        >
                          <ShieldOff className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete household"
                          aria-label={`Delete ${h.householdName}`}
                          onClick={() => handleDelete(h.id)}
                          className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ModalDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={editingId ? 'Edit Guest Household' : 'Add Guest Household'}
      >
        <form onSubmit={handleSaveHousehold} className="space-y-4">
          <Input
            label="Household name"
            required
            placeholder="Sharma Family"
            value={householdName}
            onChange={(e) => setHouseholdName(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Primary contact name"
              value={primaryContactName}
              onChange={(e) => setPrimaryContactName(e.target.value)}
            />
            <Input
              label="Maximum attendees"
              type="number"
              min={1}
              max={30}
              required
              value={maxAttendees}
              onChange={(e) => setMaxAttendees(Number(e.target.value) || 1)}
            />
            <Input
              label="Phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Family side"
              value={familySide}
              onChange={(e) => setFamilySide(e.target.value)}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="hh-group" className="text-sm font-medium text-ink-900">
                Guest group
              </label>
              <select
                id="hh-group"
                value={guestGroup}
                onChange={(e) => setGuestGroup(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                {DEFAULT_GUEST_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Textarea
            label="Household members (one per line, add (Child) for children)"
            placeholder={'Raj Sharma\nNeha Sharma\nAarav Sharma (Child)'}
            value={membersText}
            onChange={(e) => setMembersText(e.target.value)}
          />
          <Textarea
            label="Private host notes (never visible to guests)"
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Add Household'}</Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog open={importOpen} onClose={() => setImportOpen(false)} title="Bulk Import CSV">
        <form onSubmit={handleImportCsv} className="space-y-4">
          <p className="text-xs text-ink-700">
            Columns: householdName, primaryContactName, phone, email, familySide, guestGroup, maxAttendees. Duplicates by phone, email, or name are automatically skipped.
          </p>
          <Textarea
            label="CSV Content"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="font-mono text-xs min-h-[160px]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button type="submit">Import Households</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
