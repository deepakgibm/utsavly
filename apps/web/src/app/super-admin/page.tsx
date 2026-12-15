'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Download,
  Mail,
  Plane,
  RefreshCw,
  Users,
} from 'lucide-react';
import { CategoryBreakdownChart, MiniBarChart } from '@/components/super-admin/SuperAdminCharts';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi, SuperAdminDashboardData } from '@/lib/super-admin-api';

const PRESETS = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 90 days' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom' },
] as const;

export default function SuperAdminDashboardPage() {
  const [preset, setPreset] = useState<string>('30d');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [data, setData] = useState<SuperAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await superAdminApi.getDashboard({
        preset,
        startDate: preset === 'custom' ? startDate || undefined : undefined,
        endDate: preset === 'custom' ? endDate || undefined : undefined,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (preset === 'custom' && (!startDate || !endDate)) return;
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, startDate, endDate]);

  return (
    <SuperAdminShell
      title="Platform Dashboard"
      subtitle="Real-time operational metrics across Hamara Utsav users, events, invitations, guests, and RSVPs."
      breadcrumbs={[{ label: 'Dashboard' }]}
      actions={
        <>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv(
                `/super-admin/reports/export?preset=${encodeURIComponent(preset)}`,
                'hamara-utsav-platform-report.csv',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Summary CSV
          </button>
        </>
      }
    >
      {/* Date Filter Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPreset(p.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                preset === p.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* Primary KPI Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Registered Users</span>
                  <Users className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">{data.kpis.users.total}</div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600">
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                    {data.kpis.users.active} active
                  </span>
                  <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                    {data.kpis.users.suspended} suspended
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                    +{data.kpis.users.newRegistrations} new
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Platform Events</span>
                  <CalendarDays className="h-4 w-4 text-amber-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">{data.kpis.events.total}</div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                    {data.kpis.events.published} published
                  </span>
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700">
                    {data.kpis.events.draft} draft
                  </span>
                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">
                    {data.kpis.events.upcoming} upcoming
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                    {data.kpis.events.completed} completed
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Households & Invitations</span>
                  <Mail className="h-4 w-4 text-sky-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">
                  {data.kpis.invitations.totalInvitedHouseholds}
                  <span className="ml-1.5 text-xs font-normal text-slate-500">households</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">
                    {data.kpis.invitations.totalInvitationsIssued} links issued
                  </span>
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
                    {data.kpis.invitations.totalInvitedIndividuals} named guests
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>RSVPs & Expected Attendees</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">
                  {data.kpis.rsvps.expectedAttendees}
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    attendees ({data.kpis.rsvps.adultAttendees} adults, {data.kpis.rsvps.childAttendees} children)
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                    {data.kpis.rsvps.accepted} accepted
                  </span>
                  <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                    {data.kpis.rsvps.declined} declined
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                    {data.kpis.rsvps.pending} pending
                  </span>
                </div>
              </div>
            </div>

            {/* Logistics Summary Strip */}
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <Plane className="h-4 w-4 text-slate-400" />
                  Travel Plans Submitted
                </span>
                <strong className="text-slate-900">{data.kpis.logistics.travelSubmissions}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                <span className="text-slate-600">Accommodation Requested</span>
                <strong className="text-slate-900">{data.kpis.logistics.accommodationRequested}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                <span className="text-slate-600">Airport/Station Pickup</span>
                <strong className="text-slate-900">{data.kpis.logistics.pickupRequested}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                <span className="text-slate-600">Drop Assistance</span>
                <strong className="text-slate-900">{data.kpis.logistics.dropRequested}</strong>
              </div>
            </div>

            {/* Charts */}
            <div className="grid gap-4 lg:grid-cols-2">
              <MiniBarChart
                title="User Registration Trends"
                data={data.charts.userRegistrations}
                accentClass="bg-indigo-600"
              />
              <MiniBarChart
                title="Event Creation Trends"
                data={data.charts.eventCreations}
                accentClass="bg-amber-500"
              />
              <MiniBarChart
                title="RSVP Response Trends"
                data={data.charts.rsvpResponses}
                accentClass="bg-emerald-600"
              />
              <CategoryBreakdownChart
                title="Events by Category"
                items={data.charts.eventCategories}
              />
            </div>

            {/* Bottom Tables: Recent Users + Top Events + Recent Platform Activity */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">Recently Registered Users</h2>
                  <Link href="/super-admin/users" className="text-xs font-medium text-indigo-600 hover:underline">
                    View all
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {data.recentUsers.map((u) => (
                    <Link
                      key={u.id}
                      href={`/super-admin/users/${u.id}`}
                      className="flex items-center justify-between py-2.5 text-xs hover:bg-slate-50"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{u.fullName}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </div>
                      <div className="text-right">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {u.authProvider}
                        </span>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {u._count.ownedEvents} events
                        </div>
                      </div>
                    </Link>
                  ))}
                  {data.recentUsers.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">No users found.</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">Recent Platform Activity</h2>
                  <Link href="/super-admin/audit-logs" className="text-xs font-medium text-indigo-600 hover:underline">
                    Full audit log
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {data.recentActivity.map((log) => (
                    <div key={log.id} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <div className="flex items-center gap-1.5 font-medium text-slate-900">
                          <Activity className="h-3.5 w-3.5 text-slate-400" />
                          <span>{log.action}</span>
                        </div>
                        <div className="mt-0.5 text-slate-500">
                          {log.actor ? log.actor.fullName : 'System'}
                          {log.event ? ` • ${log.event.title}` : ''}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                  {data.recentActivity.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">No activity recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </SuperAdminShell>
  );
}
