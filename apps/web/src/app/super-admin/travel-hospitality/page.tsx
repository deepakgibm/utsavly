'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Edit3, Search } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

export default function SuperAdminTravelHospitalityPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [needsAccommodation, setNeedsAccommodation] = useState(false);
  const [needsPickup, setNeedsPickup] = useState(false);
  const [needsDrop, setNeedsDrop] = useState(false);
  const [loading, setLoading] = useState(true);

  const [editTarget, setEditTarget] = useState<any>(null);
  const [form, setForm] = useState({
    status: 'ACCEPTED',
    arrivalDate: '',
    arrivalTime: '',
    travelNote: '',
    departureDate: '',
    departureMode: '',
    needsAccommodation: false,
    checkInDate: '',
    checkOutDate: '',
    needsPickup: false,
    needsDrop: false,
    pickupLocation: '',
    hospitalityNotes: '',
    specialArrangements: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.listTravelHospitality({
        page,
        limit: 20,
        search: search.trim() || undefined,
        needsAccommodation: needsAccommodation ? 'true' : undefined,
        needsPickup: needsPickup ? 'true' : undefined,
        needsDrop: needsDrop ? 'true' : undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, needsAccommodation, needsPickup, needsDrop]);

  useEffect(() => {
    void load();
  }, [load]);

  const openEdit = (r: any) => {
    setEditTarget(r);
    setForm({
      status: r.status || 'ACCEPTED',
      arrivalDate: r.arrivalDate ? String(r.arrivalDate).slice(0, 10) : '',
      arrivalTime: r.arrivalTime || '',
      travelNote: r.travelNote || '',
      departureDate: r.departureDate ? String(r.departureDate).slice(0, 10) : '',
      departureMode: r.departureMode || '',
      needsAccommodation: Boolean(r.needsAccommodation),
      checkInDate: r.checkInDate ? String(r.checkInDate).slice(0, 10) : '',
      checkOutDate: r.checkOutDate ? String(r.checkOutDate).slice(0, 10) : '',
      needsPickup: Boolean(r.needsPickup),
      needsDrop: Boolean(r.needsDrop),
      pickupLocation: r.pickupLocation || '',
      hospitalityNotes: r.hospitalityNotes || '',
      specialArrangements: r.specialArrangements || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    await superAdminApi.updateRsvp(editTarget.householdId, {
      status: form.status,
      adultsCount: editTarget.adultsCount,
      childrenCount: editTarget.childrenCount,
      arrivalDate: form.arrivalDate || null,
      arrivalTime: form.arrivalTime || null,
      travelNote: form.travelNote || null,
      departureDate: form.departureDate || null,
      departureMode: form.departureMode || null,
      needsAccommodation: form.needsAccommodation,
      checkInDate: form.checkInDate || null,
      checkOutDate: form.checkOutDate || null,
      needsPickup: form.needsPickup,
      needsDrop: form.needsDrop,
      pickupLocation: form.pickupLocation || null,
      hospitalityNotes: form.hospitalityNotes || null,
      specialArrangements: form.specialArrangements || null,
    });
    setEditTarget(null);
    await load();
  };

  return (
    <SuperAdminShell
      title="Travel & Hospitality"
      subtitle={`${total} guest travel, stay, pickup, and drop logistics records.`}
      breadcrumbs={[{ label: 'Travel & Hospitality' }]}
      actions={
        <button
          type="button"
          onClick={() =>
            void superAdminApi.downloadCsv('/super-admin/rsvps/export', 'hamara-utsav-travel-hospitality.csv')
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search household, pickup location, travel notes, or event..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 focus:border-slate-400 focus:outline-none"
          />
        </div>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={needsAccommodation}
            onChange={(e) => {
              setPage(1);
              setNeedsAccommodation(e.target.checked);
            }}
          />
          <span>Needs Accommodation</span>
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={needsPickup}
            onChange={(e) => {
              setPage(1);
              setNeedsPickup(e.target.checked);
            }}
          />
          <span>Needs Pickup</span>
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={needsDrop}
            onChange={(e) => {
              setPage(1);
              setNeedsDrop(e.target.checked);
            }}
          />
          <span>Needs Drop</span>
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Household / Event</th>
                <th className="px-4 py-3">Arrival</th>
                <th className="px-4 py-3">Accommodation</th>
                <th className="px-4 py-3">Pickup / Drop</th>
                <th className="px-4 py-3">Notes / Requests</th>
                <th className="px-4 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Loading travel and hospitality records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No matching travel or hospitality records.
                  </td>
                </tr>
              ) : (
                items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{r.household.householdName}</div>
                      <Link
                        href={`/super-admin/events/${r.event.id}`}
                        className="text-[11px] text-indigo-600 hover:underline"
                      >
                        {r.event.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        {r.arrivalDate ? new Date(r.arrivalDate).toLocaleDateString() : '-'}
                      </div>
                      <div className="text-[11px] text-slate-500">{r.arrivalTime || ''}</div>
                    </td>
                    <td className="px-4 py-3">
                      {r.needsAccommodation ? (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                          Required
                        </span>
                      ) : (
                        <span className="text-slate-400">No</span>
                      )}
                      {r.checkInDate && (
                        <div className="mt-1 text-[11px] text-slate-500">
                          {new Date(r.checkInDate).toLocaleDateString()} -{' '}
                          {r.checkOutDate ? new Date(r.checkOutDate).toLocaleDateString() : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        Pickup: {r.needsPickup ? 'Yes' : 'No'} • Drop: {r.needsDrop ? 'Yes' : 'No'}
                      </div>
                      {r.pickupLocation && (
                        <div className="text-[11px] text-slate-500">{r.pickupLocation}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.specialArrangements || r.hospitalityNotes || r.travelNote || '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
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
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-6 text-xs shadow-2xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Update Travel & Hospitality — {editTarget.household.householdName}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Arrival Date</label>
                <input
                  type="date"
                  value={form.arrivalDate}
                  onChange={(e) => setForm({ ...form, arrivalDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Arrival Time</label>
                <input
                  value={form.arrivalTime}
                  onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="font-medium text-slate-700">Travel Note</label>
              <input
                value={form.travelNote}
                onChange={(e) => setForm({ ...form, travelNote: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.needsAccommodation}
                  onChange={(e) => setForm({ ...form, needsAccommodation: e.target.checked })}
                />
                <span>Accommodation Required</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.needsPickup}
                  onChange={(e) => setForm({ ...form, needsPickup: e.target.checked })}
                />
                <span>Pickup Required</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.needsDrop}
                  onChange={(e) => setForm({ ...form, needsDrop: e.target.checked })}
                />
                <span>Drop Required</span>
              </label>
            </div>
            <div>
              <label className="font-medium text-slate-700">Pickup Location</label>
              <input
                value={form.pickupLocation}
                onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Hospitality & Special Notes</label>
              <textarea
                rows={3}
                value={form.hospitalityNotes}
                onChange={(e) => setForm({ ...form, hospitalityNotes: e.target.value })}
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
                Save Logistics
              </button>
            </div>
          </form>
        </div>
      )}
    </SuperAdminShell>
  );
}
