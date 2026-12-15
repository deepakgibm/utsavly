'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Edit3, Search, Trash2 } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

export default function SuperAdminRsvpsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const [editTarget, setEditTarget] = useState<any>(null);
  const [form, setForm] = useState({
    status: 'ACCEPTED',
    adultsCount: 1,
    childrenCount: 0,
    guestMessage: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.listRsvps({
        page,
        limit: 20,
        search: search.trim() || undefined,
        status: status || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const openEdit = (r: any) => {
    setEditTarget(r);
    setForm({
      status: r.status,
      adultsCount: r.adultsCount ?? 1,
      childrenCount: r.childrenCount ?? 0,
      guestMessage: r.guestMessage || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    await superAdminApi.updateRsvp(editTarget.householdId, {
      status: form.status,
      adultsCount: Number(form.adultsCount) || 0,
      childrenCount: Number(form.childrenCount) || 0,
      guestMessage: form.guestMessage || null,
    });
    setEditTarget(null);
    await load();
  };

  const handleDelete = async (householdId: string) => {
    await superAdminApi.deleteRsvp(householdId);
    await load();
  };

  return (
    <SuperAdminShell
      title="RSVP Management"
      subtitle={`${total} RSVP records submitted or overridden across events.`}
      breadcrumbs={[{ label: 'RSVP Management' }]}
      actions={
        <button
          type="button"
          onClick={() =>
            void superAdminApi.downloadCsv('/super-admin/rsvps/export', 'hamara-utsav-rsvps.csv')
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search household, phone, or event..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-slate-400 focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="">All RSVP Statuses</option>
          <option value="ACCEPTED">ACCEPTED</option>
          <option value="DECLINED">DECLINED</option>
          <option value="MAYBE">MAYBE</option>
          <option value="PENDING">PENDING</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Household</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Attendees</th>
                <th className="px-4 py-3">Source / Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Loading RSVPs...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No RSVP responses found.
                  </td>
                </tr>
              ) : (
                items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{r.household.householdName}</div>
                      <div className="text-[11px] text-slate-500">{r.household.phone || r.household.email || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/events/${r.event.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {r.event.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          r.status === 'ACCEPTED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : r.status === 'DECLINED'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {r.adultsCount + r.childrenCount} ({r.adultsCount}A, {r.childrenCount}C)
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      <div>{r.submittedByGuest ? 'Guest Portal' : r.lastModifiedBy || 'Admin'}</div>
                      <div className="text-[11px]">
                        {new Date(r.respondedAt || r.updatedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete / Reset RSVP"
                          onClick={() => void handleDelete(r.householdId)}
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

      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleSave} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">
              Edit RSVP — {editTarget.household.householdName}
            </h2>
            <div>
              <label className="font-medium text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              >
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="DECLINED">DECLINED</option>
                <option value="MAYBE">MAYBE</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Adults</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={form.adultsCount}
                  onChange={(e) => setForm({ ...form, adultsCount: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Children</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={form.childrenCount}
                  onChange={(e) => setForm({ ...form, childrenCount: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="font-medium text-slate-700">Message / Notes</label>
              <textarea
                rows={3}
                value={form.guestMessage}
                onChange={(e) => setForm({ ...form, guestMessage: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">
                Save RSVP
              </button>
            </div>
          </form>
        </div>
      )}
    </SuperAdminShell>
  );
}
