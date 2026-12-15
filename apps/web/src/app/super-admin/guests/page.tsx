'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi, SuperAdminEventRow } from '@/lib/super-admin-api';

export default function SuperAdminGuestsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<SuperAdminEventRow[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    eventId: '',
    householdName: '',
    primaryContactName: '',
    phone: '',
    email: '',
    familySide: '',
    guestGroup: 'Family & Friends',
    maxAttendees: 4,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.listGuests({
        page,
        limit: 20,
        search: search.trim() || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const openAdd = async () => {
    setEditId(null);
    setForm({
      eventId: events[0]?.id || '',
      householdName: '',
      primaryContactName: '',
      phone: '',
      email: '',
      familySide: '',
      guestGroup: 'Family & Friends',
      maxAttendees: 4,
    });
    setModalOpen(true);
    if (events.length === 0) {
      const evRes = await superAdminApi.listEvents({ limit: 100 });
      setEvents(evRes.items);
      if (evRes.items[0]) {
        setForm((f) => ({ ...f, eventId: evRes.items[0].id }));
      }
    }
  };

  const openEdit = (g: any) => {
    setEditId(g.id);
    setForm({
      eventId: g.eventId,
      householdName: g.householdName,
      primaryContactName: g.primaryContactName || '',
      phone: g.phone || '',
      email: g.email || '',
      familySide: g.familySide || '',
      guestGroup: g.guestGroup || 'Family & Friends',
      maxAttendees: g.maxAttendees || 4,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      await superAdminApi.updateGuest(editId, {
        householdName: form.householdName,
        primaryContactName: form.primaryContactName || null,
        phone: form.phone || null,
        email: form.email || null,
        familySide: form.familySide || null,
        guestGroup: form.guestGroup,
        maxAttendees: Number(form.maxAttendees) || 4,
      });
    } else {
      await superAdminApi.createGuest({
        eventId: form.eventId,
        householdName: form.householdName,
        primaryContactName: form.primaryContactName || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        familySide: form.familySide || undefined,
        guestGroup: form.guestGroup,
        maxAttendees: Number(form.maxAttendees) || 4,
      });
    }
    setModalOpen(false);
    await load();
  };

  const handleDelete = async (id: string) => {
    await superAdminApi.deleteGuest(id);
    await load();
  };

  return (
    <SuperAdminShell
      title="Guest Management"
      subtitle={`${total} guest households across all platform celebrations.`}
      breadcrumbs={[{ label: 'Guest Management' }]}
      actions={
        <>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv('/super-admin/guests/export', 'hamara-utsav-guests.csv')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void openAdd()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Guest Household
          </button>
        </>
      }
    >
      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search household, contact name, phone, email, or event..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Household</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Side / Group</th>
                <th className="px-4 py-3">RSVP</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Loading guest list...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No guest households found.
                  </td>
                </tr>
              ) : (
                items.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{g.householdName}</div>
                      <div className="text-[11px] text-slate-500">
                        Max {g.maxAttendees} • {g.members?.length || 0} named members
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/events/${g.event.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {g.event.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div>{g.primaryContactName || '-'}</div>
                      <div className="text-[11px] text-slate-500">{g.phone || g.email || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      {g.familySide || '-'} • {g.guestGroup}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {g.rsvp?.status || 'PENDING'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(g)}
                          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(g.id)}
                          className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleSave} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">
              {editId ? 'Edit Guest Household' : 'Add Guest Household'}
            </h2>
            {!editId && (
              <div>
                <label className="font-medium text-slate-700">Event</label>
                <select
                  required
                  value={form.eventId}
                  onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="font-medium text-slate-700">Household Name</label>
              <input
                required
                value={form.householdName}
                onChange={(e) => setForm({ ...form, householdName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Primary Contact</label>
                <input
                  value={form.primaryContactName}
                  onChange={(e) => setForm({ ...form, primaryContactName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Max Attendees</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={form.maxAttendees}
                  onChange={(e) => setForm({ ...form, maxAttendees: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">
                Save Guest
              </button>
            </div>
          </form>
        </div>
      )}
    </SuperAdminShell>
  );
}
