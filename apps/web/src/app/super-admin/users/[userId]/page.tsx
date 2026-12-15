'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'events', label: 'Events' },
  { key: 'invitations', label: 'Invitations' },
  { key: 'guests', label: 'Guests' },
  { key: 'rsvps', label: 'RSVP Responses' },
  { key: 'activity', label: 'Activity' },
] as const;

export default function SuperAdminUserDetailPage() {
  const params = useParams<{ userId: string }>();
  const userId = params?.userId;
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('overview');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    planTier: 'FREE',
  });

  const load = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await superAdminApi.getUserDetails(userId);
      setData(res);
      setForm({
        fullName: res.user.fullName || '',
        email: res.user.email || '',
        phone: res.user.phone || '',
        planTier: res.user.planTier || 'FREE',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setMessage(null);
    try {
      await superAdminApi.updateUser(userId, {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone || null,
        planTier: form.planTier,
      });
      setMessage('User profile updated.');
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminShell
      title={data?.user?.fullName || 'User Details'}
      subtitle={data?.user ? `${data.user.email} • ${data.user.authProvider}` : 'Loading account...'}
      breadcrumbs={[
        { label: 'User Management', href: '/super-admin/users' },
        { label: data?.user?.fullName || 'Details' },
      ]}
    >
      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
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

      {loading || !data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
          Loading user profile...
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <form
                onSubmit={handleSave}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm lg:col-span-2"
              >
                <h2 className="text-sm font-semibold text-slate-900">Account Profile</h2>
                {message && (
                  <div className="rounded-lg bg-slate-100 px-3 py-2 text-slate-700">{message}</div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-medium text-slate-700">Full Name</label>
                    <input
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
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
                    <label className="font-medium text-slate-700">Mobile Number</label>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-slate-700">Plan Tier</label>
                    <select
                      value={form.planTier}
                      onChange={(e) => setForm({ ...form, planTier: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <option value="FREE">FREE</option>
                      <option value="PREMIUM">PREMIUM</option>
                      <option value="PROFESSIONAL">PROFESSIONAL</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save User Changes'}
                </button>
              </form>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">Account Summary</h2>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Status</span>
                  <strong className="text-slate-900">
                    {data.user.deletedAt ? 'DELETED' : data.user.isSuspended ? 'SUSPENDED' : data.user.accountStatus}
                  </strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Role</span>
                  <strong className="text-slate-900">{data.user.role}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Firebase UID</span>
                  <strong className="font-mono text-[10px] text-slate-700">
                    {data.user.firebaseUid || 'None'}
                  </strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Events Owned</span>
                  <strong className="text-slate-900">{data.events.length}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Guests Across Events</span>
                  <strong className="text-slate-900">{data.guests.length}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">RSVPs Collected</span>
                  <strong className="text-slate-900">{data.rsvps.length}</strong>
                </div>
              </div>
            </div>
          )}

          {tab === 'events' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Type / Status</th>
                    <th className="px-4 py-3">Households / RSVPs</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.events.map((ev: any) => (
                    <tr key={ev.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{ev.title}</div>
                        <div className="text-slate-500">/{ev.slug}</div>
                      </td>
                      <td className="px-4 py-3">
                        {ev.eventType} • {ev.status}
                      </td>
                      <td className="px-4 py-3">
                        {ev._count.households} households • {ev._count.rsvps} RSVPs
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/super-admin/events/${ev.id}`}
                          className="rounded border border-slate-200 px-2.5 py-1 font-medium text-indigo-600 hover:bg-slate-50"
                        >
                          Manage Event
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {data.events.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No events created by this user.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'invitations' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Household</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Slug</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.invitations.map((inv: any) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{inv.householdName}</td>
                      <td className="px-4 py-3">{inv.event?.title}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{inv.inviteSlug || '-'}</td>
                      <td className="px-4 py-3">{inv.invitationStatus}</td>
                    </tr>
                  ))}
                  {data.invitations.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No invitations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'guests' && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Household</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Members</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.guests.map((g: any) => (
                    <tr key={g.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{g.householdName}</td>
                      <td className="px-4 py-3">{g.event?.title}</td>
                      <td className="px-4 py-3">{g.phone || g.email || '-'}</td>
                      <td className="px-4 py-3">{g.members?.length || 0} named</td>
                    </tr>
                  ))}
                  {data.guests.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No guest households found.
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
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Headcount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rsvps.map((r: any) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{r.household?.householdName}</td>
                      <td className="px-4 py-3">{r.event?.title}</td>
                      <td className="px-4 py-3 font-semibold">{r.status}</td>
                      <td className="px-4 py-3">
                        {r.adultsCount} adults, {r.childrenCount} children
                      </td>
                    </tr>
                  ))}
                  {data.rsvps.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        No RSVP responses recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'activity' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
              <div className="divide-y divide-slate-100">
                {data.activity.map((log: any) => (
                  <div key={log.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <div className="font-semibold text-slate-900">{log.action}</div>
                      <div className="text-slate-500">
                        {log.entityType} {log.entityId ? `(${log.entityId})` : ''}
                      </div>
                    </div>
                    <span className="text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
                {data.activity.length === 0 && (
                  <p className="py-6 text-center text-slate-400">No activity recorded.</p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </SuperAdminShell>
  );
}
