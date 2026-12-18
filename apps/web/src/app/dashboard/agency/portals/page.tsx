'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CLIENT_PORTAL_SECTIONS } from '@utsavly/shared';
import { Copy, ExternalLink, Plus, ShieldOff } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface PortalLinkRow {
  id: string;
  label: string;
  tokenLast4: string;
  allowedSections: string[];
  approvedSummaryNote?: string | null;
  expiresAt?: string | null;
  isRevoked: boolean;
  lastAccessedAt?: string | null;
  event?: { id: string; title: string } | null;
  client?: { id: string; name: string } | null;
}

const SECTION_LABELS: Record<string, string> = {
  OVERVIEW: 'Event Overview & Stage',
  FUNCTIONS: 'Functions Schedule',
  MILESTONES: 'Milestone Checklist (no private notes)',
  BUDGET_SUMMARY: 'Approved Budget & Payments Total (no margins)',
  RSVP_SUMMARY: 'Aggregate RSVP Counts (no guest PII)',
  VENDORS_PUBLIC: 'Confirmed Vendor Partners (no quotes/phones)',
};

export default function AgencyClientPortalsPage() {
  const { activeOrg, events } = useDashboardEvent();
  const [eventId, setEventId] = useState('');
  const [label, setLabel] = useState('Client Executive Portal');
  const [sections, setSections] = useState<string[]>(['OVERVIEW', 'FUNCTIONS', 'MILESTONES']);
  const [approvedSummaryNote, setApprovedSummaryNote] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('30');
  const [latestPortalUrl, setLatestPortalUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: portals = [], refetch } = useQuery({
    queryKey: ['agency-portals', activeOrg?.id],
    queryFn: () => apiFetch<PortalLinkRow[]>(`/organizations/${activeOrg!.id}/portals`),
    enabled: Boolean(activeOrg?.id),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ portalPath: string }>(`/organizations/${activeOrg!.id}/portals`, {
        method: 'POST',
        body: JSON.stringify({
          eventId,
          label,
          allowedSections: sections,
          approvedSummaryNote: approvedSummaryNote || undefined,
          expiresInDays: Number(expiresInDays) || 30,
        }),
      }),
    onSuccess: (res) => {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      setLatestPortalUrl(`${origin}${res.portalPath}`);
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const toggleSection = (sec: string) => {
    setSections((prev) =>
      prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec],
    );
  };

  if (!activeOrg) {
    return (
      <Card className="p-8 text-center">
        <ExternalLink className="mx-auto h-10 w-10 text-maroon-700" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
          Select an Agency Workspace
        </h1>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon-900">
          Client Portals — {activeOrg.name}
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          Share explicit, field-scoped read-only summaries with your clients. Internal margins,
          vendor negotiations, private client documents, and guest PII are always withheld.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {latestPortalUrl && (
        <Card className="border-emerald-300 bg-emerald-50/70 p-4" data-testid="generated-portal-banner">
          <p className="text-xs font-semibold text-emerald-900">
            Client Portal Link Created (save or copy now — token is hashed server-side):
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="rounded bg-white px-2.5 py-1 text-xs text-maroon-900">
              {latestPortalUrl}
            </code>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigator.clipboard?.writeText(latestPortalUrl)}
            >
              <Copy className="h-3.5 w-3.5" /> Copy Link
            </Button>
          </div>
        </Card>
      )}

      {activeOrg.capabilities.canManageClientPortal && (
        <Card className="p-5">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">
            Generate Scoped Client Portal Link
          </h2>
          <form
            className="mt-3 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Event</label>
                <select
                  required
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                >
                  <option value="">Select agency event...</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Portal Label"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
              <Input
                label="Expires After (Days)"
                type="number"
                min={1}
                max={365}
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-ink-700">
                Explicitly Permitted Sections
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CLIENT_PORTAL_SECTIONS.map((sec) => (
                  <label
                    key={sec}
                    className="flex items-center gap-2 rounded-xl border border-ivory-200 bg-ivory-50/70 px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={sections.includes(sec)}
                      onChange={() => toggleSection(sec)}
                    />
                    <span>{SECTION_LABELS[sec] || sec}</span>
                  </label>
                ))}
              </div>
            </div>

            <Textarea
              label="Client-Approved Status Note (optional)"
              placeholder="Milestone highlights shared with client..."
              value={approvedSummaryNote}
              onChange={(e) => setApprovedSummaryNote(e.target.value)}
            />

            <Button type="submit" disabled={!eventId || createMutation.isPending}>
              <Plus className="h-4 w-4" /> Create Scoped Portal Link
            </Button>
          </form>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="font-serif text-xl font-semibold text-maroon-900">Issued Client Portals</h2>
        <div className="mt-3 space-y-2">
          {portals.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory-50/50 px-4 py-3 text-xs"
            >
              <div>
                <p className="font-semibold text-maroon-900">
                  {p.label} — {p.event?.title || 'Event'} (••••{p.tokenLast4})
                </p>
                <p className="mt-0.5 text-ink-500">
                  Sections: {p.allowedSections.join(', ')}
                  {p.expiresAt
                    ? ` • Expires ${new Date(p.expiresAt).toLocaleDateString('en-IN')}`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={p.isRevoked ? 'warning' : 'success'}>
                  {p.isRevoked ? 'REVOKED' : 'ACTIVE'}
                </Badge>
                {!p.isRevoked && activeOrg.capabilities.canManageClientPortal && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await apiFetch(`/organizations/${activeOrg.id}/portals/${p.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isRevoked: true }),
                      });
                      refetch();
                    }}
                  >
                    <ShieldOff className="h-3.5 w-3.5 text-red-600" /> Revoke
                  </Button>
                )}
              </div>
            </div>
          ))}
          {portals.length === 0 && (
            <p className="py-4 text-center text-xs text-ink-500">No client portals issued yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
