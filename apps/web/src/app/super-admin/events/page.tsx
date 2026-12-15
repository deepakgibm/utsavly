'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Archive,
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi, SuperAdminEventRow, SuperAdminUserRow } from '@/lib/super-admin-api';

const EVENT_TYPES = [
  'WEDDING',
  'BIRTHDAY',
  'ANNIVERSARY',
  'ENGAGEMENT',
  'BABY_SHOWER',
  'HOUSEWARMING',
  'CORPORATE_EVENT',
  'OTHER',
];

export default function SuperAdminEventsPage() {
  const [items, setItems] = useState<SuperAdminEventRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [eventType, setEventType] = useState('');
  const [status, setStatus] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create on behalf of owner modal
  const [createOpen, setCreateOpen] = useState(false);
  const [owners, setOwners] = useState<SuperAdminUserRow[]>([]);
  const [createForm, setCreateForm] = useState({
    ownerId: '',
    eventType: 'WEDDING',
    title: '',
    slug: '',
    honoreePrimaryName: '',
    honoreeSecondaryName: '',
    mainEventDate: '',
    primaryVenueName: '',
    city: '',
    directionsUrl: '',
    status: 'DRAFT',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await superAdminApi.listEvents({
        page,
        limit: 20,
        search: search.trim() || undefined,
        eventType: eventType || undefined,
        status: status || undefined,
        includeDeleted: includeDeleted ? 'true' : undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load events');
    } finally {
      setLoading(false);
    }
  }, [page, search, eventType, status, includeDeleted]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const usersRes = await superAdminApi.listUsers({ status: 'ACTIVE', limit: 100 });
      setOwners(usersRes.items);
      if (usersRes.items[0] && !createForm.ownerId) {
        setCreateForm((f) => ({ ...f, ownerId: usersRes.items[0].id }));
      }
    } catch {
      // ignore
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await superAdminApi.createEvent({
        ownerId: createForm.ownerId,
        eventType: createForm.eventType,
        title: createForm.title,
        slug: createForm.slug || undefined,
        honoreePrimaryName: createForm.honoreePrimaryName || undefined,
        honoreeSecondaryName: createForm.honoreeSecondaryName || undefined,
        mainEventDate: createForm.mainEventDate || undefined,
        startDate: createForm.mainEventDate || undefined,
        endDate: createForm.mainEventDate || undefined,
        primaryVenueName: createForm.primaryVenueName || undefined,
        city: createForm.city || undefined,
        directionsUrl: createForm.directionsUrl || undefined,
        status: createForm.status,
      });
      setCreateOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event');
    }
  };

  const handleStatusChange = async (eventId: string, nextStatus: string) => {
    try {
      await superAdminApi.setEventStatus(eventId, nextStatus);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update event status');
    }
  };

  const handleDelete = async (eventId: string) => {
    try {
      await superAdminApi.deleteEvent(eventId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event');
    }
  };

  const handleRestore = async (eventId: string) => {
    try {
      await superAdminApi.restoreEvent(eventId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore event');
    }
  };

  return (
    <SuperAdminShell
      title="Event Management"
      subtitle={`${total} celebration events across all hosts.`}
      breadcrumbs={[{ label: 'Event Management' }]}
      actions={
        <>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv(
                `/super-admin/events/export?eventType=${encodeURIComponent(eventType)}&status=${encodeURIComponent(status)}`,
                'hamara-utsav-events.csv',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void openCreateModal()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Event
          </button>
        </>
      }
    >
      {/* Filters */}
      <div className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search event title, slug, couple, city, or owner..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-slate-400 focus:outline-none"
          />
        </div>
        <select
          value={eventType}
          onChange={(e) => {
            setPage(1);
            setEventType(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="">All Categories</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
          <option value="MODERATED">Moderated</option>
        </select>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(e) => {
              setPage(1);
              setIncludeDeleted(e.target.checked);
            }}
          />
          <span>Show Deleted</span>
        </label>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Date & Venue</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Stats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No events match your filters.
                  </td>
                </tr>
              ) : (
                items.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/events/${ev.id}`}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        {ev.title}
                      </Link>
                      <div className="text-[11px] text-slate-500">
                        {ev.eventType.replace(/_/g, ' ')} • /{ev.slug}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/users/${ev.owner.id}`}
                        className="font-medium text-slate-800 hover:underline"
                      >
                        {ev.owner.fullName}
                      </Link>
                      <div className="text-[11px] text-slate-500">{ev.owner.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">
                        {new Date(ev.mainEventDate || ev.startDate).toLocaleDateString()}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {[ev.primaryVenueName, ev.city].filter(Boolean).join(', ') || 'No venue'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {ev.deletedAt ? (
                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          DELETED
                        </span>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            ev.status === 'PUBLISHED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : ev.status === 'DRAFT'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {ev.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{ev._count.households} households</div>
                      <div className="text-[11px] text-slate-400">
                        {ev._count.functions} functions • {ev._count.rsvps} RSVPs
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/super-admin/events/${ev.id}`}
                          className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Manage
                        </Link>
                        <Link
                          href={`/e/${ev.slug}`}
                          target="_blank"
                          title="Open public link"
                          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        {!ev.deletedAt ? (
                          <>
                            <button
                              type="button"
                              title={ev.status === 'PUBLISHED' ? 'Unpublish to Draft' : 'Publish'}
                              onClick={() =>
                                void handleStatusChange(
                                  ev.id,
                                  ev.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                                )
                              }
                              className="rounded border border-slate-200 p-1.5 text-emerald-700 hover:bg-emerald-50"
                            >
                              {ev.status === 'PUBLISHED' ? (
                                <Archive className="h-3.5 w-3.5" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Soft delete event"
                              onClick={() => void handleDelete(ev.id)}
                              className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRestore(ev.id)}
                            className="inline-flex items-center gap-1 rounded border border-emerald-200 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restore
                          </button>
                        )}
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

      {/* Create Event Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreate}
            className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-6 text-xs shadow-2xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Create Event on Behalf of Host</h2>
            <div>
              <label className="font-medium text-slate-700">Event Owner</label>
              <select
                required
                value={createForm.ownerId}
                onChange={(e) => setCreateForm({ ...createForm, ownerId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              >
                <option value="">Select host user...</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.fullName} ({o.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Event Type</label>
                <select
                  value={createForm.eventType}
                  onChange={(e) => setCreateForm({ ...createForm, eventType: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-slate-700">Main Event Date</label>
                <input
                  type="date"
                  required
                  value={createForm.mainEventDate}
                  onChange={(e) => setCreateForm({ ...createForm, mainEventDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="font-medium text-slate-700">Event Title</label>
              <input
                required
                value={createForm.title}
                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                placeholder="e.g., Aarav & Meera Wedding"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Primary Name</label>
                <input
                  value={createForm.honoreePrimaryName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, honoreePrimaryName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Secondary Name</label>
                <input
                  value={createForm.honoreeSecondaryName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, honoreeSecondaryName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium text-slate-700">Venue Name</label>
                <input
                  value={createForm.primaryVenueName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, primaryVenueName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">City</label>
                <input
                  value={createForm.city}
                  onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="font-medium text-slate-700">Custom URL Slug (optional)</label>
              <input
                value={createForm.slug}
                onChange={(e) => setCreateForm({ ...createForm, slug: e.target.value })}
                placeholder="e.g., aarav-meera-jaipur"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                Create Event
              </button>
            </div>
          </form>
        </div>
      )}
    </SuperAdminShell>
  );
}
