'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'functions', label: 'Functions' },
  { key: 'design', label: 'Invitation Design' },
  { key: 'guests', label: 'Guest List' },
  { key: 'rsvps', label: 'RSVP Responses' },
  { key: 'travel', label: 'Travel Details' },
  { key: 'hospitality', label: 'Hospitality Details' },
  { key: 'settings', label: 'Event Settings' },
  { key: 'activity', label: 'Activity History' },
] as const;

export default function SuperAdminEventDetailPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params?.eventId;
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('overview');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [editForm, setEditForm] = useState({
    title: '',
    slug: '',
    honoreePrimaryName: '',
    honoreeSecondaryName: '',
    mainEventDate: '',
    primaryVenueName: '',
    city: '',
    directionsUrl: '',
    status: 'DRAFT',
    rsvpEnabled: true,
    defaultMaxGuests: 4,
  });

  const [newFn, setNewFn] = useState({
    title: '',
    functionDate: '',
    startTime: '18:00',
    venueName: '',
    dressCode: '',
  });

  const [designForm, setDesignForm] = useState({
    themeId: '',
    headline: '',
    subheadline: '',
    storyText: '',
    coupleHashtag: '',
    isPublished: false,
  });

  const [guestConfigJson, setGuestConfigJson] = useState<Record<string, any>>({});

  const load = async () => {
    if (!eventId) return;
    setLoading(true);
    try {
      const res = await superAdminApi.getEventDetails(eventId);
      setData(res);
      const ev = res.event;
      setEditForm({
        title: ev.title || '',
        slug: ev.slug || '',
        honoreePrimaryName: ev.honoreePrimaryName || '',
        honoreeSecondaryName: ev.honoreeSecondaryName || '',
        mainEventDate: ev.mainEventDate ? String(ev.mainEventDate).slice(0, 10) : '',
        primaryVenueName: ev.primaryVenueName || '',
        city: ev.city || '',
        directionsUrl: ev.directionsUrl || '',
        status: ev.status || 'DRAFT',
        rsvpEnabled: Boolean(ev.rsvpEnabled),
        defaultMaxGuests: ev.defaultMaxGuests ?? 4,
      });
      if (ev.invitationDesign) {
        setDesignForm({
          themeId: ev.invitationDesign.themeId || '',
          headline: ev.invitationDesign.headline || '',
          subheadline: ev.invitationDesign.subheadline || '',
          storyText: ev.invitationDesign.invitationMessage || '',
          coupleHashtag: ev.invitationDesign.coupleOrHostNames || '',
          isPublished: Boolean(ev.invitationDesign.isPublished),
        });
      }
      setGuestConfigJson(ev.guestExperienceConfig || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const handleSaveOverview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    setMessage(null);
    await superAdminApi.updateEvent(eventId, {
      title: editForm.title,
      slug: editForm.slug,
      honoreePrimaryName: editForm.honoreePrimaryName || null,
      honoreeSecondaryName: editForm.honoreeSecondaryName || null,
      mainEventDate: editForm.mainEventDate || null,
      primaryVenueName: editForm.primaryVenueName || null,
      city: editForm.city || null,
      directionsUrl: editForm.directionsUrl || null,
      status: editForm.status,
      rsvpEnabled: editForm.rsvpEnabled,
      defaultMaxGuests: Number(editForm.defaultMaxGuests) || 4,
    });
    setMessage('Event details saved without altering ownership.');
    await load();
  };

  const handleAddFunction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    await superAdminApi.createFunction(eventId, newFn);
    setNewFn({ title: '', functionDate: '', startTime: '18:00', venueName: '', dressCode: '' });
    await load();
  };

  const handleDeleteFunction = async (fnId: string) => {
    if (!eventId) return;
    await superAdminApi.deleteFunction(eventId, fnId);
    await load();
  };

  const handleSaveDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    await superAdminApi.updateDesign(eventId, designForm);
    setMessage('Invitation design updated.');
    await load();
  };

  const handleSaveGuestSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    await superAdminApi.updateEvent(eventId, {
      rsvpEnabled: editForm.rsvpEnabled,
      defaultMaxGuests: Number(editForm.defaultMaxGuests) || 4,
      guestExperienceConfig: guestConfigJson,
    });
    setMessage('Guest experience and RSVP configuration saved.');
    await load();
  };

  const ev = data?.event;

  return (
    <SuperAdminShell
      title={ev?.title || 'Event Details'}
      subtitle={
        ev
          ? `Owner: ${ev.owner?.fullName} (${ev.owner?.email}) • /${ev.slug} • ${ev.status}`
          : 'Loading event...'
      }
      breadcrumbs={[
        { label: 'Event Management', href: '/super-admin/events' },
        { label: ev?.title || 'Details' },
      ]}
      actions={
        ev && (
          <Link
            href={`/e/${ev.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Public Invitation
          </Link>
        )
      }
    >
      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setMessage(null);
              setTab(t.key);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              tab === t.key
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {message}
        </div>
      )}

      {loading || !ev ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
          Loading event data...
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <form
              onSubmit={handleSaveOverview}
              className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm sm:grid-cols-2"
            >
              <div>
                <label className="font-medium text-slate-700">Title</label>
                <input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Custom URL Slug</label>
                <input
                  value={editForm.slug}
                  onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Primary Name</label>
                <input
                  value={editForm.honoreePrimaryName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, honoreePrimaryName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Secondary Name</label>
                <input
                  value={editForm.honoreeSecondaryName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, honoreeSecondaryName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Main Event Date</label>
                <input
                  type="date"
                  value={editForm.mainEventDate}
                  onChange={(e) => setEditForm({ ...editForm, mainEventDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                  <option value="MODERATED">MODERATED</option>
                </select>
              </div>
              <div>
                <label className="font-medium text-slate-700">Venue Name</label>
                <input
                  value={editForm.primaryVenueName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, primaryVenueName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium text-slate-700">City</label>
                <input
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-medium text-slate-700">Google Maps / Directions URL</label>
                <input
                  value={editForm.directionsUrl}
                  onChange={(e) => setEditForm({ ...editForm, directionsUrl: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  Save Event Overview
                </button>
              </div>
            </form>
          )}

          {tab === 'functions' && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddFunction}
                className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm sm:grid-cols-5"
              >
                <input
                  required
                  placeholder="Function title (e.g., Haldi)"
                  value={newFn.title}
                  onChange={(e) => setNewFn({ ...newFn, title: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                />
                <input
                  type="date"
                  required
                  value={newFn.functionDate}
                  onChange={(e) => setNewFn({ ...newFn, functionDate: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                />
                <input
                  required
                  value={newFn.startTime}
                  onChange={(e) => setNewFn({ ...newFn, startTime: e.target.value })}
                  placeholder="18:00"
                  className="rounded-lg border border-slate-200 px-3 py-2"
                />
                <input
                  placeholder="Venue"
                  value={newFn.venueName}
                  onChange={(e) => setNewFn({ ...newFn, venueName: e.target.value })}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Function
                </button>
              </form>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Function</th>
                      <th className="px-4 py-3">Date & Time</th>
                      <th className="px-4 py-3">Venue</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ev.functions.map((fn: any) => (
                      <tr key={fn.id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">{fn.title}</td>
                        <td className="px-4 py-3">
                          {new Date(fn.functionDate).toLocaleDateString()} • {fn.startTime}
                        </td>
                        <td className="px-4 py-3">{fn.venueName || '-'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteFunction(fn.id)}
                            className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {ev.functions.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No functions added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'design' && (
            <form
              onSubmit={handleSaveDesign}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-medium text-slate-700">Theme</label>
                  <select
                    value={designForm.themeId}
                    onChange={(e) => setDesignForm({ ...designForm, themeId: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {data.themes.map((th: any) => (
                      <option key={th.id} value={th.id}>
                        {th.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-medium text-slate-700">Couple / Host Display</label>
                  <input
                    value={designForm.coupleHashtag}
                    onChange={(e) =>
                      setDesignForm({ ...designForm, coupleHashtag: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700">Headline</label>
                  <input
                    value={designForm.headline}
                    onChange={(e) => setDesignForm({ ...designForm, headline: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700">Subheadline</label>
                  <input
                    value={designForm.subheadline}
                    onChange={(e) => setDesignForm({ ...designForm, subheadline: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-medium text-slate-700">Invitation Message</label>
                <textarea
                  rows={4}
                  value={designForm.storyText}
                  onChange={(e) => setDesignForm({ ...designForm, storyText: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={designForm.isPublished}
                  onChange={(e) => setDesignForm({ ...designForm, isPublished: e.target.checked })}
                />
                <span>Invitation design published to guests</span>
              </label>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                Save Invitation Design
              </button>
            </form>
          )}

          {tab === 'guests' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Household</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Members</th>
                    <th className="px-4 py-3">Invitation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ev.households.map((h: any) => (
                    <tr key={h.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{h.householdName}</td>
                      <td className="px-4 py-3">{h.phone || h.email || '-'}</td>
                      <td className="px-4 py-3">{h.members?.length || 0} members</td>
                      <td className="px-4 py-3">{h.invitationStatus}</td>
                    </tr>
                  ))}
                  {ev.households.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No households added yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'rsvps' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Household</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Adults / Children</th>
                    <th className="px-4 py-3">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rsvps.map((r: any) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{r.householdName}</td>
                      <td className="px-4 py-3">{r.status}</td>
                      <td className="px-4 py-3">
                        {r.adultsCount} adults, {r.childrenCount} children
                      </td>
                      <td className="px-4 py-3 text-slate-600">{r.guestMessage || '-'}</td>
                    </tr>
                  ))}
                  {data.rsvps.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No RSVP responses submitted yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'travel' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Household</th>
                    <th className="px-4 py-3">Arrival Date & Time</th>
                    <th className="px-4 py-3">Departure</th>
                    <th className="px-4 py-3">Travel Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rsvps.map((r: any) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{r.householdName}</td>
                      <td className="px-4 py-3">
                        {r.arrivalDate ? new Date(r.arrivalDate).toLocaleDateString() : '-'}{' '}
                        {r.arrivalTime || ''}
                      </td>
                      <td className="px-4 py-3">
                        {r.departureDate ? new Date(r.departureDate).toLocaleDateString() : '-'}{' '}
                        {r.departureMode || ''}
                      </td>
                      <td className="px-4 py-3">{r.travelNote || '-'}</td>
                    </tr>
                  ))}
                  {data.rsvps.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No travel submissions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'hospitality' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Household</th>
                    <th className="px-4 py-3">Accommodation</th>
                    <th className="px-4 py-3">Pickup / Drop</th>
                    <th className="px-4 py-3">Special Requests</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rsvps.map((r: any) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{r.householdName}</td>
                      <td className="px-4 py-3">
                        {r.needsAccommodation ? 'Yes' : 'No'}
                        {r.checkInDate ? ` (${new Date(r.checkInDate).toLocaleDateString()})` : ''}
                      </td>
                      <td className="px-4 py-3">
                        Pickup: {r.needsPickup ? 'Yes' : 'No'} • Drop: {r.needsDrop ? 'Yes' : 'No'}
                      </td>
                      <td className="px-4 py-3">
                        {r.specialArrangements || r.hospitalityNotes || '-'}
                      </td>
                    </tr>
                  ))}
                  {data.rsvps.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No hospitality requests recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'settings' && (
            <form
              onSubmit={handleSaveGuestSettings}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm"
            >
              <h2 className="text-sm font-semibold text-slate-900">RSVP & Guest Experience Toggles</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editForm.rsvpEnabled}
                    onChange={(e) => setEditForm({ ...editForm, rsvpEnabled: e.target.checked })}
                  />
                  <span>RSVP Submissions Enabled</span>
                </label>
                <div>
                  <label className="font-medium text-slate-700">Default Max Guests per RSVP</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editForm.defaultMaxGuests}
                    onChange={(e) =>
                      setEditForm({ ...editForm, defaultMaxGuests: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {Object.entries(guestConfigJson.sections || {}).map(([key, val]) => (
                  <label key={key} className="flex items-center gap-2 rounded border border-slate-100 p-2">
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) =>
                        setGuestConfigJson({
                          ...guestConfigJson,
                          sections: {
                            ...(guestConfigJson.sections || {}),
                            [key]: e.target.checked,
                          },
                        })
                      }
                    />
                    <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                Save Event Settings
              </button>
            </form>
          )}

          {tab === 'activity' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
              <div className="divide-y divide-slate-100">
                {data.activity.map((log: any) => (
                  <div key={log.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <div className="font-semibold text-slate-900">{log.action}</div>
                      <div className="text-slate-500">{log.entityType}</div>
                    </div>
                    <span className="text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
                {data.activity.length === 0 && (
                  <p className="py-6 text-center text-slate-400">No activity recorded for this event.</p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </SuperAdminShell>
  );
}
