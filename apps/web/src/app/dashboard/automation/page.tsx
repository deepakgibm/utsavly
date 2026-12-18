'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BellRing,
  Bot,
  Check,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

interface AiProposalRow {
  id: string;
  suggestionType: 'CHECKLIST' | 'BUDGET_SCENARIO' | 'READINESS_INSIGHT' | 'VENDOR_RECOMMENDATION';
  status: 'PENDING_REVIEW' | 'APPLIED' | 'REJECTED';
  title: string;
  assumptions: string[];
  missingRateFlags: string[];
  proposalPayload: Record<string, any>;
  editedPayload?: Record<string, any> | null;
  createdAt: string;
}

interface AutomationListResponse {
  jobs: Array<{
    id: string;
    dedupeKey: string;
    jobType: string;
    channel: string;
    recipient: string;
    timezone: string;
    scheduledFor: string;
    status: string;
    attempts: number;
    lastError?: string | null;
    payload?: { messageSummary?: string; manualWhatsappUrl?: string };
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    recipient: string;
    status: string;
    provider: string;
    createdAt: string;
  }>;
  outboundMode: string;
}

interface NotificationPref {
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  optedOutAll: boolean;
  preferredTz: string;
}

export default function DashboardAutomationAiPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const v2Flags = useV2FeatureFlags();

  const [jobType, setJobType] = useState('RSVP_FOLLOWUP_REMINDER');
  const [channel, setChannel] = useState<'EMAIL' | 'WHATSAPP'>('EMAIL');
  const [recipient, setRecipient] = useState('');
  const [offsetHours, setOffsetHours] = useState('-24');
  const [messageSummary, setMessageSummary] = useState('');
  const [timezoneInput, setTimezoneInput] = useState('Asia/Kolkata');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: proposals = [], refetch: refetchProposals } = useQuery({
    queryKey: ['event-ai-proposals', activeEventId, v2Flags['v2.aiAssistant']],
    queryFn: () => apiFetch<AiProposalRow[]>(`/events/${activeEventId}/ai/proposals`),
    enabled: Boolean(activeEventId && v2Flags['v2.aiAssistant']),
  });

  const { data: autoData, refetch: refetchAuto } = useQuery({
    queryKey: ['event-automation', activeEventId, v2Flags['v2.automation']],
    queryFn: () => apiFetch<AutomationListResponse>(`/events/${activeEventId}/automation`),
    enabled: Boolean(activeEventId && v2Flags['v2.automation']),
  });

  const { data: prefs, refetch: refetchPrefs } = useQuery({
    queryKey: ['notification-prefs', v2Flags['v2.automation']],
    queryFn: () => apiFetch<NotificationPref>('/notifications/preferences'),
    enabled: Boolean(v2Flags['v2.automation']),
  });

  useEffect(() => {
    if (activeEvent?.timezone) {
      setTimezoneInput(activeEvent.timezone);
    }
  }, [activeEvent?.timezone]);

  const generateAiMutation = useMutation({
    mutationFn: (suggestionType: AiProposalRow['suggestionType']) =>
      apiFetch(`/events/${activeEventId}/ai/proposals`, {
        method: 'POST',
        body: JSON.stringify({ suggestionType }),
      }),
    onSuccess: () => {
      setFeedback('AI proposal generated in PENDING_REVIEW state (zero automatic mutations).');
      setError(null);
      refetchProposals();
    },
    onError: (err) => setError((err as Error).message),
  });

  const applyProposalMutation = useMutation({
    mutationFn: (proposalId: string) =>
      apiFetch(`/events/${activeEventId}/ai/proposals/${proposalId}/apply`, { method: 'POST' }),
    onSuccess: () => {
      setFeedback('Approved AI proposal applied to event workspace.');
      setError(null);
      refetchProposals();
    },
    onError: (err) => setError((err as Error).message),
  });

  const rejectProposalMutation = useMutation({
    mutationFn: (proposalId: string) =>
      apiFetch(`/events/${activeEventId}/ai/proposals/${proposalId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Dismissed by organizer' }),
      }),
    onSuccess: () => {
      setFeedback('AI proposal rejected cleanly without changing event records.');
      setError(null);
      refetchProposals();
    },
    onError: (err) => setError((err as Error).message),
  });

  const scheduleMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ deduplicated: boolean }>(`/events/${activeEventId}/automation/reminders`, {
        method: 'POST',
        body: JSON.stringify({
          jobType,
          channel,
          recipient,
          timezone: timezoneInput,
          targetInstant:
            activeEvent?.mainEventDate ||
            activeEvent?.startDate ||
            new Date(Date.now() + 7 * 86400000).toISOString(),
          offsetHours: Number(offsetHours) || -24,
          dedupeKey: `${jobType}:${activeEventId}:${recipient.trim().toLowerCase()}:${offsetHours}`,
          messageSummary,
        }),
      }),
    onSuccess: (res) => {
      setMessageSummary('');
      setFeedback(
        res.deduplicated
          ? 'Existing active reminder with identical dedupe key preserved (no duplicate scheduled).'
          : 'Timezone-aware reminder queued reliably.',
      );
      setError(null);
      refetchAuto();
    },
    onError: (err) => setError((err as Error).message),
  });

  const updatePrefMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPref>) =>
      apiFetch('/notifications/preferences', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      setFeedback('Notification preferences updated.');
      refetchPrefs();
    },
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <Bot className="mx-auto h-10 w-10 text-maroon-700" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
          Select a Celebration Workspace
        </h1>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-maroon-800" />
          <h1 className="font-serif text-3xl font-bold text-maroon-900">
            AI Planning Assistant &amp; Automated Reminders
          </h1>
        </div>
        <p className="mt-1 text-sm text-ink-600">
          Generate PII-minimized planning proposals (strictly reviewable before applying) and
          schedule durable timezone-aware reminders with opt-out protection.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {v2Flags['v2.aiAssistant'] && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                AI Assistant Proposals (Review Before Apply)
              </h2>
              <p className="text-xs text-ink-500">
                <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-emerald-700" />
                Zero guest PII sent • Sourced from verified Rate Cards &amp; published Marketplace
                records • Never auto-commits expenses or bookings.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={generateAiMutation.isPending}
                onClick={() => generateAiMutation.mutate('CHECKLIST')}
              >
                Suggest Checklist
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={generateAiMutation.isPending}
                onClick={() => generateAiMutation.mutate('BUDGET_SCENARIO')}
              >
                Suggest Budget Scenario
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={generateAiMutation.isPending}
                onClick={() => generateAiMutation.mutate('READINESS_INSIGHT')}
              >
                Readiness Insights
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={generateAiMutation.isPending}
                onClick={() => generateAiMutation.mutate('VENDOR_RECOMMENDATION')}
              >
                Vendor Match
              </Button>
            </div>
          </div>

          {proposals.length === 0 ? (
            <p className="py-4 text-center text-xs text-ink-500">
              Click any assistant action above to draft a reviewable proposal.
            </p>
          ) : (
            <div className="space-y-3">
              {proposals.map((prop) => (
                <div
                  key={prop.id}
                  data-testid={`ai-proposal-${prop.suggestionType}`}
                  className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-maroon-900">{prop.title}</span>
                        <Badge variant="gold">{prop.suggestionType}</Badge>
                        <Badge
                          variant={
                            prop.status === 'APPLIED'
                              ? 'success'
                              : prop.status === 'REJECTED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {prop.status}
                        </Badge>
                      </div>
                      {prop.assumptions.map((a, i) => (
                        <p key={i} className="mt-1 text-[11px] text-ink-600">
                          • {a}
                        </p>
                      ))}
                      {prop.missingRateFlags.length > 0 && (
                        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-900">
                          <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                          {prop.missingRateFlags.join(' ')}
                        </div>
                      )}
                    </div>

                    {prop.status === 'PENDING_REVIEW' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={applyProposalMutation.isPending}
                          onClick={() => applyProposalMutation.mutate(prop.id)}
                        >
                          <Check className="h-3.5 w-3.5" /> Approve &amp; Apply
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={rejectProposalMutation.isPending}
                          onClick={() => rejectProposalMutation.mutate(prop.id)}
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {v2Flags['v2.automation'] && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
                <BellRing className="h-5 w-5 text-maroon-700" /> Schedule Durable Reminder
              </h2>
              <Badge variant="gold">Mode: {autoData?.outboundMode || 'DRY_RUN'}</Badge>
            </div>

            <form
              className="mt-3 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                scheduleMutation.mutate();
              }}
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Reminder Type</label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-xs"
                >
                  <option value="RSVP_FOLLOWUP_REMINDER">RSVP Follow-Up Reminder</option>
                  <option value="TASK_DEADLINE_REMINDER">Task Deadline Reminder</option>
                  <option value="VENDOR_CONFIRMATION_REMINDER">Vendor Confirmation</option>
                  <option value="PAYMENT_DUE_REMINDER">Payment Due Reminder</option>
                  <option value="EVENT_REMINDER_DIGEST">Event Milestone Digest</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'EMAIL' | 'WHATSAPP')}
                  className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-xs"
                >
                  <option value="EMAIL">Email (SMTP / Dry-Run)</option>
                  <option value="WHATSAPP">WhatsApp Template (+ Manual Link Fallback)</option>
                </select>
              </div>
              <Input
                label="Recipient (Email or WhatsApp Phone)"
                required
                placeholder="host@example.com or +9198..."
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
              <Input
                label="Offset Hours Before Main Date"
                type="number"
                value={offsetHours}
                onChange={(e) => setOffsetHours(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Reminder Message"
                  required
                  placeholder="Warm reminder to finalize guest headcount & room allocations"
                  value={messageSummary}
                  onChange={(e) => setMessageSummary(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="submit" disabled={scheduleMutation.isPending}>
                  <Clock className="h-4 w-4" /> Queue Reminder
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    await apiFetch(`/events/${activeEventId}/automation/reschedule-timezone`, {
                      method: 'PATCH',
                      body: JSON.stringify({ timezone: timezoneInput }),
                    });
                    setFeedback(`Rescheduled active reminders using timezone ${timezoneInput}.`);
                    refetchAuto();
                  }}
                >
                  <RefreshCw className="h-4 w-4" /> Recalculate ({timezoneInput})
                </Button>
              </div>
            </form>

            <div className="mt-5 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                Scheduled &amp; Processed Jobs ({autoData?.jobs.length || 0})
              </h3>
              {(autoData?.jobs || []).map((j) => (
                <div
                  key={j.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-maroon-900">
                      {j.jobType} • {j.channel} → {j.recipient}
                    </p>
                    <p className="text-[11px] text-ink-500">
                      {new Date(j.scheduledFor).toLocaleString('en-IN')} ({j.timezone}) • Attempts:{' '}
                      {j.attempts}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={j.status === 'COMPLETED' ? 'success' : 'gold'}>
                      {j.status}
                    </Badge>
                    {j.payload?.manualWhatsappUrl && (
                      <a
                        href={j.payload.manualWhatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-maroon-800 hover:underline"
                      >
                        wa.me <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {(j.status === 'QUEUED' || j.status === 'RETRYING') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await apiFetch(
                            `/events/${activeEventId}/automation/reminders/${j.id}`,
                            { method: 'DELETE' },
                          );
                          refetchAuto();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-serif text-xl font-semibold text-maroon-900">
              Notification Opt-Out &amp; Preferences
            </h2>
            <p className="mt-1 text-xs text-ink-500">
              Control automated channel delivery and opt-out at any time.
            </p>
            {prefs && (
              <div className="mt-4 space-y-3 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={prefs.emailEnabled}
                    onChange={(e) =>
                      updatePrefMutation.mutate({ emailEnabled: e.target.checked })
                    }
                  />
                  <span>Allow Automated Email Reminders</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={prefs.whatsappEnabled}
                    onChange={(e) =>
                      updatePrefMutation.mutate({ whatsappEnabled: e.target.checked })
                    }
                  />
                  <span>Allow Automated WhatsApp Template Reminders</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 font-semibold text-amber-900">
                  <input
                    type="checkbox"
                    checked={prefs.optedOutAll}
                    onChange={(e) =>
                      updatePrefMutation.mutate({ optedOutAll: e.target.checked })
                    }
                  />
                  <span>Opt Out of All Automated Reminders</span>
                </label>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
