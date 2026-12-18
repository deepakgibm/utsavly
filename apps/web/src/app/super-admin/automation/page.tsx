'use client';

import React, { useEffect, useState } from 'react';
import { Bot, Play, RefreshCw } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { Badge, Button, Card } from '@/components/ui';
import { getStoredTokens } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

interface AdminAutomationOverview {
  outboundMode: string;
  workerArchitecture: string;
  jobCounts: Record<string, number>;
  jobs: Array<{
    id: string;
    jobType: string;
    channel: string;
    recipient: string;
    status: string;
    attempts: number;
    lastError?: string | null;
    scheduledFor: string;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    recipient: string;
    status: string;
    provider: string;
    createdAt: string;
  }>;
  aiSummary: {
    totalCalls: number;
    totalTokens: number;
    totalCostUsd: number;
    dailyEventLimit: number;
    piiMinimizedPercent: number;
  };
  aiLogs: Array<{
    id: string;
    suggestionType: string;
    provider: string;
    model: string;
    estimatedCostUsd: number;
    piiMinimized: boolean;
    createdAt: string;
    event?: { title: string } | null;
  }>;
}

export default function SuperAdminAutomationPage() {
  const [data, setData] = useState<AdminAutomationOverview | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const { accessToken } = getStoredTokens();
      const res = await fetch(`${API_URL}/super-admin/automation/overview`, {
        headers: { Authorization: `Bearer ${accessToken || ''}` },
      });
      if (!res.ok) throw new Error('Failed to load automation & AI operations overview');
      setData(await res.json());
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const triggerDueJobs = async () => {
    const { accessToken } = getStoredTokens();
    const res = await fetch(`${API_URL}/super-admin/automation/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken || ''}`,
      },
      body: JSON.stringify({ forceDue: true }),
    });
    if (res.ok) {
      const stats = await res.json();
      setMessage(
        `Processed ${stats.scanned} jobs: ${stats.completed} completed, ${stats.suppressedOptOut} opted out, ${stats.failedDeadLetter} dead-letter.`,
      );
      await load();
    }
  };

  const retryJob = async (jobId: string) => {
    const { accessToken } = getStoredTokens();
    const res = await fetch(`${API_URL}/super-admin/automation/jobs/${jobId}/retry`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken || ''}` },
    });
    if (res.ok) {
      setMessage('Job re-queued cleanly.');
      await load();
    }
  };

  return (
    <SuperAdminShell
      title="Automation, Notification Delivery & AI Ops"
      subtitle="Monitor durable background job health, staging-safe notification delivery logs, and AI usage & cost limits."
      breadcrumbs={[{ label: 'Automation & AI Ops' }]}
      actions={
        <Button size="sm" onClick={() => void triggerDueJobs()}>
          <Play className="h-3.5 w-3.5" /> Process Due Jobs
        </Button>
      }
    >
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-900">
          {error}
        </div>
      )}

      {!data ? (
        <Card className="p-8 text-center text-xs text-slate-400">Loading operations metrics...</Card>
      ) : (
        <div className="space-y-6 text-xs">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-slate-500">Outbound Messaging Mode</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{data.outboundMode}</p>
              <p className="text-[11px] text-slate-500">{data.workerArchitecture}</p>
            </Card>
            <Card className="p-4">
              <p className="text-slate-500">Queue Health</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {data.jobCounts.COMPLETED || 0} completed / {data.jobCounts.QUEUED || 0} queued
              </p>
              <p className="text-[11px] text-amber-700">
                {data.jobCounts.RETRYING || 0} retrying • {data.jobCounts.FAILED || 0} failed
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1 text-slate-500">
                <Bot className="h-3.5 w-3.5" /> AI Proposals &amp; Cost
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {data.aiSummary.totalCalls} calls (${data.aiSummary.totalCostUsd})
              </p>
              <p className="text-[11px] text-slate-500">
                Daily Quota: {data.aiSummary.dailyEventLimit}/event •{' '}
                {data.aiSummary.piiMinimizedPercent}% PII-minimized
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-slate-500">Notification Logs</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {data.notifications.length} recent dispatches
              </p>
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Background Jobs</h2>
            <div className="space-y-2">
              {data.jobs.map((j) => (
                <div
                  key={j.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2"
                >
                  <div>
                    <span className="font-semibold text-slate-900">{j.jobType}</span> • {j.channel}{' '}
                    → {j.recipient} ({j.attempts} attempts)
                    {j.lastError && <p className="text-[11px] text-red-600">{j.lastError}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={j.status === 'FAILED' ? 'danger' : 'gold'}>{j.status}</Badge>
                    {j.status === 'FAILED' && (
                      <Button size="sm" variant="outline" onClick={() => void retryJob(j.id)}>
                        <RefreshCw className="h-3 w-3" /> Retry
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {data.jobs.length === 0 && (
                <p className="text-slate-400">No background jobs queued yet.</p>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">AI Usage &amp; Audit</h2>
            <div className="space-y-1.5">
              {data.aiLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2"
                >
                  <span>
                    <strong>{l.suggestionType}</strong> • {l.event?.title || 'Event'} ({l.model})
                  </span>
                  <Badge variant="success">
                    {l.piiMinimized ? 'PII-Minimized' : 'Standard'} • ${l.estimatedCostUsd}
                  </Badge>
                </div>
              ))}
              {data.aiLogs.length === 0 && (
                <p className="text-slate-400">No AI generation usage logged yet.</p>
              )}
            </div>
          </Card>
        </div>
      )}
    </SuperAdminShell>
  );
}
