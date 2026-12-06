'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<'users' | 'events' | 'themes' | 'reports' | 'audit'>('users');

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  const enabled = Boolean(user && user.role === 'ADMIN');

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () =>
      apiFetch<{
        totalUsers: number;
        totalEvents: number;
        publishedEvents: number;
        totalHouseholds: number;
        openReports: number;
        activeThemes: number;
        activeTemplates: number;
      }>('/admin/stats'),
    enabled,
  });

  const { data: usersRes, refetch: refetchUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          email: string;
          fullName: string;
          role: string;
          planTier: string;
          isSuspended: boolean;
          _count: { ownedEvents: number };
        }>;
      }>('/admin/users'),
    enabled,
  });

  const { data: eventsRes, refetch: refetchEvents } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          title: string;
          eventType: string;
          status: string;
          owner: { fullName: string; email: string };
          _count: { households: number };
        }>;
      }>('/admin/events'),
    enabled,
  });

  const { data: themes = [], refetch: refetchThemes } = useQuery({
    queryKey: ['admin-themes'],
    queryFn: () =>
      apiFetch<Array<{ id: string; name: string; category: string; isActive: boolean }>>(
        '/admin/themes',
      ),
    enabled,
  });

  const { data: reports = [], refetch: refetchReports } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () =>
      apiFetch<Array<{ id: string; reason: string; status: string; event?: { title: string } }>>(
        '/admin/abuse-reports',
      ),
    enabled,
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          action: string;
          entityType: string;
          createdAt: string;
          actor?: { email: string } | null;
        }>
      >('/admin/audit-logs'),
    enabled,
  });

  if (loading || !user || user.role !== 'ADMIN') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-100">
        <p className="font-serif text-xl text-maroon-900">Verifying administrator access...</p>
      </div>
    );
  }

  return (
    <main id="main-content" className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-maroon-800">
            <ShieldAlert className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em]">
              Platform Administration
            </span>
          </div>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-maroon-900">
            Utsavly Admin Console
          </h1>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 text-sm font-medium text-maroon-900 hover:bg-ivory-200"
        >
          <ArrowLeft className="h-4 w-4" /> Host Workspace
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {[
          { label: 'Users', val: stats?.totalUsers ?? 0 },
          { label: 'Events', val: stats?.totalEvents ?? 0 },
          { label: 'Published', val: stats?.publishedEvents ?? 0 },
          { label: 'Households', val: stats?.totalHouseholds ?? 0 },
          { label: 'Active Themes', val: stats?.activeThemes ?? 0 },
          { label: 'Open Reports', val: stats?.openReports ?? 0 },
        ].map((k) => (
          <Card key={k.label} className="p-4 text-center">
            <p className="text-xs text-ink-500">{k.label}</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">{k.val}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { key: 'users', label: 'Users' },
            { key: 'events', label: 'Events' },
            { key: 'themes', label: 'Themes' },
            { key: 'reports', label: 'Abuse Reports' },
            { key: 'audit', label: 'Audit Logs' },
          ] as const
        ).map((t) => (
          <Button
            key={t.key}
            size="sm"
            variant={tab === t.key ? 'primary' : 'outline'}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      <Card className="mt-4 p-5">
        {tab === 'users' && (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 text-xs uppercase text-ink-500">
                <tr>
                  <th className="py-2.5">Name</th>
                  <th className="py-2.5">Email</th>
                  <th className="py-2.5">Plan</th>
                  <th className="py-2.5">Events</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {(usersRes?.items || []).map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 font-medium">{u.fullName}</td>
                    <td className="py-3">{u.email}</td>
                    <td className="py-3"><Badge variant="gold">{u.planTier}</Badge></td>
                    <td className="py-3">{u._count.ownedEvents}</td>
                    <td className="py-3">
                      <Badge variant={u.isSuspended ? 'danger' : 'success'}>
                        {u.isSuspended ? 'Suspended' : 'Active'}
                      </Badge>
                    </td>
                    <td className="py-3">
                      {u.role !== 'ADMIN' && (
                        <Button
                          size="sm"
                          variant={u.isSuspended ? 'outline' : 'danger'}
                          onClick={async () => {
                            await apiFetch(`/admin/users/${u.id}/suspend`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isSuspended: !u.isSuspended }),
                            });
                            await refetchUsers();
                          }}
                        >
                          {u.isSuspended ? 'Reinstate' : 'Suspend'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'events' && (
          <div className="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 text-xs uppercase text-ink-500">
                <tr>
                  <th className="py-2.5">Event</th>
                  <th className="py-2.5">Owner</th>
                  <th className="py-2.5">Households</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {(eventsRes?.items || []).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-3 font-medium">{ev.title}</td>
                    <td className="py-3 text-xs">{ev.owner.email}</td>
                    <td className="py-3">{ev._count.households}</td>
                    <td className="py-3"><Badge>{ev.status}</Badge></td>
                    <td className="py-3">
                      <Button
                        size="sm"
                        variant={ev.status === 'MODERATED' ? 'outline' : 'danger'}
                        onClick={async () => {
                          await apiFetch(`/admin/events/${ev.id}/moderate`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status: ev.status === 'MODERATED' ? 'DRAFT' : 'MODERATED',
                              moderationReason: 'Admin review action',
                            }),
                          });
                          await refetchEvents();
                        }}
                      >
                        {ev.status === 'MODERATED' ? 'Restore Draft' : 'Moderate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'themes' && (
          <div className="space-y-2">
            {themes.map((th) => (
              <div
                key={th.id}
                className="flex items-center justify-between rounded-xl border border-ivory-200 p-3 text-sm"
              >
                <div>
                  <span className="font-semibold">{th.name}</span>{' '}
                  <Badge variant="maroon">{th.category}</Badge>
                </div>
                <Button
                  size="sm"
                  variant={th.isActive ? 'outline' : 'primary'}
                  onClick={async () => {
                    await apiFetch(`/admin/themes/${th.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ isActive: !th.isActive }),
                    });
                    await refetchThemes();
                  }}
                >
                  {th.isActive ? 'Disable' : 'Enable'}
                </Button>
              </div>
            ))}
          </div>
        )}

        {tab === 'reports' && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <p className="text-sm text-ink-500">No abuse reports submitted.</p>
            ) : (
              reports.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-ivory-200 p-4 text-sm"
                >
                  <div>
                    <p className="font-semibold">{r.reason}</p>
                    <p className="text-xs text-ink-500">Event: {r.event?.title || 'N/A'}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={async () => {
                      await apiFetch(`/admin/abuse-reports/${r.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: 'RESOLVED' }),
                      });
                      await refetchReports();
                    }}
                  >
                    Mark Resolved
                  </Button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-2 text-xs">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50 px-3.5 py-2.5"
              >
                <div>
                  <span className="font-semibold text-maroon-900">{log.action}</span>{' '}
                  <span className="text-ink-600">({log.entityType})</span>
                </div>
                <div className="text-ink-500">
                  {log.actor?.email || 'System'} • {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}
