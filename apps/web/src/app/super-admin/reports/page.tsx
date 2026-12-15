'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { CategoryBreakdownChart, MiniBarChart } from '@/components/super-admin/SuperAdminCharts';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi, SuperAdminDashboardData } from '@/lib/super-admin-api';

export default function SuperAdminReportsPage() {
  const [preset, setPreset] = useState('90d');
  const [data, setData] = useState<SuperAdminDashboardData | null>(null);

  useEffect(() => {
    superAdminApi.getDashboard({ preset }).then(setData).catch(() => setData(null));
  }, [preset]);

  return (
    <SuperAdminShell
      title="Reports & Analytics"
      subtitle="Platform conversion funnels, category trends, and downloadable audit datasets."
      breadcrumbs={[{ label: 'Reports & Analytics' }]}
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv(
                `/super-admin/reports/export?preset=${preset}`,
                'hamara-utsav-summary.csv',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Platform Summary CSV
          </button>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv('/super-admin/users/export', 'hamara-utsav-users.csv')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Users CSV
          </button>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv('/super-admin/events/export', 'hamara-utsav-events.csv')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Events CSV
          </button>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv('/super-admin/rsvps/export', 'hamara-utsav-rsvps.csv')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            RSVPs CSV
          </button>
        </div>
      }
    >
      <div className="mb-5 flex gap-2">
        {['7d', '30d', '90d', 'all'].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPreset(p)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              preset === p ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            {p === 'all' ? 'All Time' : `Last ${p}`}
          </button>
        ))}
      </div>

      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Invitation Open Rate</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {data.kpis.invitations.totalInvitationsIssued > 0
                  ? Math.round(
                      ((data.kpis.invitations.opened + data.kpis.invitations.responded) /
                        data.kpis.invitations.totalInvitationsIssued) *
                        100,
                    )
                  : 0}
                %
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {data.kpis.invitations.opened + data.kpis.invitations.responded} of{' '}
                {data.kpis.invitations.totalInvitationsIssued} issued invitations opened
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">RSVP Acceptance Rate</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {data.kpis.rsvps.totalResponses > 0
                  ? Math.round(
                      (data.kpis.rsvps.accepted / data.kpis.rsvps.totalResponses) * 100,
                    )
                  : 0}
                %
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {data.kpis.rsvps.accepted} accepted / {data.kpis.rsvps.totalResponses} responses
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Event Publication Rate</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {data.kpis.events.total > 0
                  ? Math.round((data.kpis.events.published / data.kpis.events.total) * 100)
                  : 0}
                %
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {data.kpis.events.published} published of {data.kpis.events.total} total events
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <MiniBarChart
              title="User Growth Over Period"
              data={data.charts.userRegistrations}
              accentClass="bg-indigo-600"
            />
            <MiniBarChart
              title="Event Creation Velocity"
              data={data.charts.eventCreations}
              accentClass="bg-amber-500"
            />
            <MiniBarChart
              title="RSVP Response Volume"
              data={data.charts.rsvpResponses}
              accentClass="bg-emerald-600"
            />
            <CategoryBreakdownChart
              title="Category Distribution"
              items={data.charts.eventCategories}
            />
          </div>
        </div>
      )}
    </SuperAdminShell>
  );
}
