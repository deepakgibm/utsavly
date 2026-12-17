'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EXTENDED_TASK_CATEGORIES } from '@utsavly/shared';
import { ClipboardCheck, ClipboardList, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Input, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

export type RequirementStatusValue =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'ARRANGED'
  | 'NOT_APPLICABLE';

export interface FunctionRequirementItem {
  id: string;
  eventId: string;
  eventFunctionId: string;
  eventVendorId?: string | null;
  category: string;
  title: string;
  description?: string | null;
  status: RequirementStatusValue;
  isRequired: boolean;
  estimatedCost?: number | null;
  currency: string;
  notes?: string | null;
  eventVendor?: { id: string; vendorName: string; category: string } | null;
}

const REQ_STATUS_OPTIONS: Array<{ value: RequirementStatusValue; label: string }> = [
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'ARRANGED', label: 'Arranged' },
  { value: 'NOT_APPLICABLE', label: 'Not Applicable' },
];

export function FunctionRequirementsModal({
  eventId,
  fn,
  onClose,
}: {
  eventId: string;
  fn: { id: string; title: string } | null;
  onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(EXTENDED_TASK_CATEGORIES[0] || 'Decor & Florals');
  const [isRequired, setIsRequired] = useState(true);
  const [estimatedCost, setEstimatedCost] = useState('');
  const [eventVendorId, setEventVendorId] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { data: requirements = [], refetch } = useQuery({
    queryKey: ['function-requirements', eventId, fn?.id],
    queryFn: () =>
      apiFetch<FunctionRequirementItem[]>(
        `/events/${eventId}/functions/${fn!.id}/requirements`,
      ),
    enabled: Boolean(eventId) && Boolean(fn?.id),
  });

  const { data: vendorsRes } = useQuery({
    queryKey: ['event-vendors', eventId],
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; vendorName: string; category: string }> }>(
        `/events/${eventId}/vendors`,
      ),
    enabled: Boolean(eventId) && Boolean(fn?.id),
  });
  const vendors = vendorsRes?.items || [];

  if (!fn) return null;

  const activeReqs = requirements.filter((r) => r.status !== 'NOT_APPLICABLE');
  const arrangedCount = activeReqs.filter((r) => r.status === 'ARRANGED').length;

  const handleSeedSuggestions = async () => {
    setBusy(true);
    setErr(null);
    try {
      await apiFetch(`/events/${eventId}/functions/${fn.id}/requirements/seed`, {
        method: 'POST',
      });
      await refetch();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to seed suggestions');
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      await apiFetch(`/events/${eventId}/functions/${fn.id}/requirements`, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          category,
          isRequired,
          estimatedCost: estimatedCost.trim() ? Number(estimatedCost) : undefined,
          eventVendorId: eventVendorId || undefined,
        }),
      });
      setTitle('');
      setEstimatedCost('');
      setEventVendorId('');
      await refetch();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to add requirement');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (reqId: string, status: RequirementStatusValue) => {
    await apiFetch(`/events/${eventId}/functions/${fn.id}/requirements/${reqId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await refetch();
  };

  const handleDelete = async (reqId: string) => {
    await apiFetch(`/events/${eventId}/functions/${fn.id}/requirements/${reqId}`, {
      method: 'DELETE',
    });
    await refetch();
  };

  return (
    <ModalDialog
      open={Boolean(fn)}
      onClose={onClose}
      title={`Private Requirements — ${fn.title}`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-300 bg-ivory-50 p-3 text-xs">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-maroon-800" />
            <span>
              <strong>{arrangedCount}</strong> of <strong>{activeReqs.length}</strong>{' '}
              requirements arranged/confirmed (strictly private to host team).
            </span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleSeedSuggestions} disabled={busy}>
            <Sparkles className="h-3.5 w-3.5" /> Seed Function Suggestions
          </Button>
        </div>

        <form onSubmit={handleAdd} className="space-y-3 rounded-xl border border-ivory-200 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Requirement item"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Floral Mandap Arch"
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-cat" className="text-sm font-medium">
                Category
              </label>
              <select
                id="req-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                {EXTENDED_TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Estimated cost (INR, optional)"
              type="number"
              min="0"
              step="0.01"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-vendor" className="text-sm font-medium">
                Vendor (optional)
              </label>
              <select
                id="req-vendor"
                value={eventVendorId}
                onChange={(e) => setEventVendorId(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="">Not assigned</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vendorName} ({v.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={isRequired}
                onChange={(e) => setIsRequired(e.target.checked)}
                className="h-4 w-4 accent-maroon-800"
              />
              Counts as required for readiness score
            </label>
            <Button type="submit" size="sm" disabled={busy}>
              <Plus className="h-3.5 w-3.5" /> Add Requirement
            </Button>
          </div>
        </form>

        {err && (
          <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
            {err}
          </div>
        )}

        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {requirements.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-500">
              No requirements yet. Click &ldquo;Seed Function Suggestions&rdquo; or add one above.
            </p>
          ) : (
            requirements.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-white p-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-maroon-900">{req.title}</span>
                    <Badge variant="default">{req.category}</Badge>
                    {req.isRequired && <Badge variant="gold">Required</Badge>}
                  </div>
                  {(req.eventVendor || req.estimatedCost) && (
                    <p className="mt-0.5 text-[11px] text-ink-600">
                      {req.eventVendor ? `Vendor: ${req.eventVendor.vendorName}` : ''}
                      {req.eventVendor && req.estimatedCost ? ' • ' : ''}
                      {req.estimatedCost
                        ? `Est: ${req.currency} ${req.estimatedCost.toLocaleString('en-IN')}`
                        : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    aria-label={`Status for ${req.title}`}
                    value={req.status}
                    onChange={(e) =>
                      void handleStatusChange(req.id, e.target.value as RequirementStatusValue)
                    }
                    className="min-h-[34px] rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                  >
                    {REQ_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`Delete requirement ${req.title}`}
                    onClick={() => void handleDelete(req.id)}
                    className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

export function FunctionRequirementsTrigger({
  eventId,
  fn,
}: {
  eventId: string;
  fn: { id: string; title: string };
}) {
  const v2Flags = useV2FeatureFlags();
  const [open, setOpen] = useState(false);

  if (!v2Flags['v2.planningV2'] || !eventId) return null;

  return (
    <>
      <button
        type="button"
        aria-label={`Requirements for ${fn.title}`}
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-2.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
      >
        <ClipboardList className="h-3.5 w-3.5" /> Requirements
      </button>
      {open && (
        <FunctionRequirementsModal eventId={eventId} fn={fn} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
