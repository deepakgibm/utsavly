'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  Columns3,
  GitBranch,
  Layers,
  List,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

export type V2TaskStatus =
  | 'TODO'
  | 'IN_PROGRESS'
  | 'WAITING_CONFIRMATION'
  | 'BLOCKED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface V2TaskItem {
  id: string;
  title: string;
  description?: string | null;
  status: V2TaskStatus;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignedName?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  estimatedCost?: number | null;
  currency?: string | null;
  privateNotes?: string | null;
  category?: { id: string; name: string } | null;
  eventFunction?: { id: string; title: string } | null;
  eventVendorId?: string | null;
  eventVendor?: { id: string; vendorName: string; category: string } | null;
  blockedBy?: Array<{
    dependsOnTaskId: string;
    dependsOnTask: { id: string; title: string; status: V2TaskStatus };
  }>;
  blocking?: Array<{
    taskId: string;
    task: { id: string; title: string; status: V2TaskStatus };
  }>;
}

export const V2_TASK_STATUS_COLUMNS: Array<{
  key: V2TaskStatus;
  label: string;
  badgeClass: string;
}> = [
  { key: 'TODO', label: 'To Do', badgeClass: 'bg-slate-100 text-slate-800' },
  { key: 'IN_PROGRESS', label: 'In Progress', badgeClass: 'bg-blue-100 text-blue-800' },
  {
    key: 'WAITING_CONFIRMATION',
    label: 'Waiting Confirmation',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  { key: 'BLOCKED', label: 'Blocked', badgeClass: 'bg-red-100 text-red-800' },
  { key: 'COMPLETED', label: 'Completed', badgeClass: 'bg-emerald-100 text-emerald-800' },
  { key: 'CANCELLED', label: 'Cancelled', badgeClass: 'bg-gray-100 text-gray-600' },
];

export type PlanningViewMode = 'list' | 'kanban' | 'calendar';

export function PlanningV2Toolbar({
  eventId,
  viewMode,
  onViewModeChange,
  summary,
  onAppliedTemplate,
}: {
  eventId: string;
  viewMode: PlanningViewMode;
  onViewModeChange: (mode: PlanningViewMode) => void;
  summary: {
    total?: number;
    waitingConfirmation?: number;
    blocked?: number;
  };
  onAppliedTemplate: () => Promise<unknown> | void;
}) {
  const [tplOpen, setTplOpen] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<{
    createdCount: number;
    skippedDuplicates: number;
    pastDueWarnings: string[];
  } | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  const { data: templates = [] } = useQuery({
    queryKey: ['planning-templates', eventId],
    queryFn: () =>
      apiFetch<
        Array<{
          slug: string;
          name: string;
          description?: string | null;
          items?: unknown[];
        }>
      >(`/events/${eventId}/planning/templates`),
    enabled: Boolean(eventId) && tplOpen,
  });

  const handleApplyTemplate = async () => {
    const slug = selectedSlug || templates[0]?.slug;
    if (!slug) return;
    setApplying(true);
    setApplyError(null);
    try {
      const res = await apiFetch<{
        createdCount: number;
        skippedDuplicates: number;
        pastDueWarnings: string[];
      }>(`/events/${eventId}/planning/apply-template`, {
        method: 'POST',
        body: JSON.stringify({ templateSlug: slug }),
      });
      setApplyResult(res);
      await onAppliedTemplate();
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Unable to apply template');
    } finally {
      setApplying(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Planning view mode"
            className="inline-flex rounded-xl border border-ivory-300 bg-white p-1"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'list' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-ivory-100'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'kanban'
                  ? 'bg-maroon-800 text-white'
                  : 'text-ink-700 hover:bg-ivory-100'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'calendar'
                  ? 'bg-maroon-800 text-white'
                  : 'text-ink-700 hover:bg-ivory-100'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Timeline
            </button>
          </div>

          {typeof summary.waitingConfirmation === 'number' && summary.waitingConfirmation > 0 && (
            <Badge variant="gold">{summary.waitingConfirmation} waiting confirmation</Badge>
          )}
          {typeof summary.blocked === 'number' && summary.blocked > 0 && (
            <Badge variant="danger">{summary.blocked} blocked</Badge>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setApplyResult(null);
            setApplyError(null);
            setTplOpen(true);
          }}
        >
          <Layers className="h-4 w-4" /> Apply Timeline Template
        </Button>
      </div>

      <ModalDialog
        open={tplOpen}
        onClose={() => setTplOpen(false)}
        title="Apply Planning Timeline Template"
      >
        <div className="space-y-4">
          <p className="text-xs text-ink-700">
            Populate your private checklist with T-90 to post-event tasks anchored to your main
            event date. Existing tasks with matching titles are skipped safely.
          </p>

          <div className="space-y-2">
            {templates.map((tpl) => {
              const active = (selectedSlug || templates[0]?.slug) === tpl.slug;
              return (
                <button
                  key={tpl.slug}
                  type="button"
                  onClick={() => setSelectedSlug(tpl.slug)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-maroon-800 bg-maroon-50/40'
                      : 'border-ivory-300 bg-white hover:bg-ivory-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base font-semibold text-maroon-900">
                      {tpl.name}
                    </span>
                    <Badge variant="gold">{tpl.items?.length || 0} tasks</Badge>
                  </div>
                  {tpl.description && (
                    <p className="mt-1 text-xs text-ink-600">{tpl.description}</p>
                  )}
                </button>
              );
            })}
          </div>

          {applyError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {applyError}
            </div>
          )}

          {applyResult && (
            <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
              <p className="font-semibold">
                Added {applyResult.createdCount} tasks ({applyResult.skippedDuplicates} already
                existed).
              </p>
              {applyResult.pastDueWarnings.length > 0 && (
                <div className="rounded-lg bg-amber-50 p-2.5 text-amber-900">
                  <p className="flex items-center gap-1 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" /> Past-due timeline warnings (
                    {applyResult.pastDueWarnings.length}):
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {applyResult.pastDueWarnings.slice(0, 6).map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTplOpen(false)}>
              Close
            </Button>
            <Button type="button" onClick={handleApplyTemplate} disabled={applying || templates.length === 0}>
              {applying ? 'Applying...' : 'Apply Selected Template'}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}

export function PlanningKanbanBoard({
  tasks,
  onStatusChange,
  onInspectTask,
}: {
  tasks: V2TaskItem[];
  onStatusChange: (taskId: string, status: V2TaskStatus) => Promise<void>;
  onInspectTask: (task: V2TaskItem) => void;
}) {
  return (
    <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-6">
      {V2_TASK_STATUS_COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.key);
        return (
          <div
            key={col.key}
            className="flex min-w-[230px] flex-col gap-2.5 rounded-2xl border border-ivory-300 bg-ivory-50/80 p-3"
          >
            <div className="flex items-center justify-between">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${col.badgeClass}`}>
                {col.label}
              </span>
              <span className="text-xs font-semibold text-ink-500">{colTasks.length}</span>
            </div>

            <div className="space-y-2.5">
              {colTasks.map((t) => (
                <Card key={t.id} className="p-3">
                  <button
                    type="button"
                    onClick={() => onInspectTask(t)}
                    className="w-full text-left"
                  >
                    <p className="font-serif text-base font-semibold text-maroon-900">{t.title}</p>
                    {t.eventFunction && (
                      <p className="mt-0.5 text-[11px] text-gold-800">{t.eventFunction.title}</p>
                    )}
                    {t.eventVendor && (
                      <p className="mt-0.5 text-[11px] text-ink-600">
                        Vendor: {t.eventVendor.vendorName}
                      </p>
                    )}
                    {t.dueDate && (
                      <p className="mt-1 text-[11px] text-ink-500">
                        Due {new Date(t.dueDate).toLocaleDateString('en-IN')}
                      </p>
                    )}
                    {t.blockedBy && t.blockedBy.length > 0 && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-red-700">
                        <GitBranch className="h-3 w-3" /> Blocked by {t.blockedBy.length} task(s)
                      </p>
                    )}
                  </button>
                  <select
                    aria-label={`Move ${t.title} status`}
                    value={t.status}
                    onChange={(e) => void onStatusChange(t.id, e.target.value as V2TaskStatus)}
                    className="mt-2 min-h-[32px] w-full rounded-lg border border-ivory-300 bg-white px-2 text-[11px]"
                  >
                    {V2_TASK_STATUS_COLUMNS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Card>
              ))}
              {colTasks.length === 0 && (
                <p className="py-6 text-center text-xs text-ink-400">No tasks</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PlanningCalendarTimeline({
  tasks,
  onInspectTask,
}: {
  tasks: V2TaskItem[];
  onInspectTask: (task: V2TaskItem) => void;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, V2TaskItem[]>();
    const sorted = [...tasks].sort((a, b) => {
      const ad = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const bd = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return ad - bd;
    });
    for (const t of sorted) {
      const key = t.dueDate
        ? new Date(t.dueDate).toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : 'Unscheduled';
      const arr = map.get(key) || [];
      arr.push(t);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [tasks]);

  return (
    <div className="space-y-4">
      {grouped.map(([dateLabel, items]) => (
        <Card key={dateLabel} className="p-4">
          <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-maroon-900">
            <Calendar className="h-4 w-4 text-gold-700" /> {dateLabel}
          </h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onInspectTask(t)}
                className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3 text-left hover:border-maroon-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-maroon-900">{t.title}</span>
                  <Badge variant={t.status === 'COMPLETED' ? 'success' : t.status === 'BLOCKED' ? 'danger' : 'default'}>
                    {t.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-ink-600">
                  {t.eventFunction?.title || 'Event-wide'}
                  {t.estimatedCost ? ` • Est. ${t.currency || 'INR'} ${t.estimatedCost.toLocaleString('en-IN')}` : ''}
                </p>
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function TaskV2DetailModal({
  eventId,
  task,
  allTasks,
  onClose,
  onUpdated,
}: {
  eventId: string;
  task: V2TaskItem | null;
  allTasks: V2TaskItem[];
  onClose: () => void;
  onUpdated: () => Promise<unknown> | void;
}) {
  const [startDate, setStartDate] = useState(task?.startDate ? task.startDate.slice(0, 10) : '');
  const [estimatedCost, setEstimatedCost] = useState(
    task?.estimatedCost !== null && task?.estimatedCost !== undefined
      ? String(task.estimatedCost)
      : '',
  );
  const [eventVendorId, setEventVendorId] = useState(task?.eventVendorId || '');
  const [depTargetId, setDepTargetId] = useState('');
  const [saving, setSaving] = useState(false);
  const [depError, setDepError] = useState<string | null>(null);

  React.useEffect(() => {
    setStartDate(task?.startDate ? task.startDate.slice(0, 10) : '');
    setEstimatedCost(
      task?.estimatedCost !== null && task?.estimatedCost !== undefined
        ? String(task.estimatedCost)
        : '',
    );
    setEventVendorId(task?.eventVendorId || '');
    setDepTargetId('');
    setDepError(null);
  }, [task]);

  const { data: vendorsRes } = useQuery({
    queryKey: ['event-vendors', eventId],
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; vendorName: string; category: string }> }>(
        `/events/${eventId}/vendors`,
      ),
    enabled: Boolean(eventId) && Boolean(task),
  });
  const vendors = vendorsRes?.items || [];

  if (!task) return null;

  const liveTask = allTasks.find((t) => t.id === task.id) || task;
  const candidateBlockers = allTasks.filter(
    (other) =>
      other.id !== liveTask.id &&
      !(liveTask.blockedBy || []).some((b) => b.dependsOnTaskId === other.id),
  );

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setDepError(null);
    try {
      await apiFetch(`/events/${eventId}/planning/tasks/${liveTask.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          startDate: startDate ? new Date(`${startDate}T09:00:00`).toISOString() : null,
          estimatedCost: estimatedCost.trim() ? Number(estimatedCost) : null,
          eventVendorId: eventVendorId || null,
        }),
      });
      await onUpdated();
      onClose();
    } catch (err) {
      setDepError(err instanceof Error ? err.message : 'Unable to save task details');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDep = async () => {
    if (!depTargetId) return;
    setDepError(null);
    try {
      await apiFetch(`/events/${eventId}/planning/tasks/${liveTask.id}/dependencies`, {
        method: 'POST',
        body: JSON.stringify({ dependsOnTaskId: depTargetId }),
      });
      setDepTargetId('');
      await onUpdated();
    } catch (err) {
      setDepError(err instanceof Error ? err.message : 'Unable to add dependency');
    }
  };

  const handleRemoveDep = async (dependsOnTaskId: string) => {
    setDepError(null);
    await apiFetch(
      `/events/${eventId}/planning/tasks/${liveTask.id}/dependencies/${dependsOnTaskId}`,
      { method: 'DELETE' },
    );
    await onUpdated();
  };

  return (
    <ModalDialog open={Boolean(task)} onClose={onClose} title={`Task Operations: ${liveTask.title}`}>
      <div className="space-y-5">
        <form onSubmit={handleSaveMeta} className="space-y-3 border-b border-ivory-200 pb-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Start date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="Estimated cost (INR)"
              type="number"
              min="0"
              step="0.01"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="v2-task-vendor" className="text-sm font-medium">
              Linked Manual Vendor
            </label>
            <select
              id="v2-task-vendor"
              value={eventVendorId}
              onChange={(e) => setEventVendorId(e.target.value)}
              className="min-h-[44px] rounded-xl border border-ivory-300 px-3 text-sm"
            >
              <option value="">No vendor linked</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vendorName} ({v.category})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Schedule & Vendor'}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-maroon-900">
            <GitBranch className="h-4 w-4 text-gold-700" /> Task Dependencies (Blocked By)
          </h3>

          {(liveTask.blockedBy || []).length === 0 ? (
            <p className="text-xs text-ink-500">This task has no prerequisite dependencies.</p>
          ) : (
            <ul className="space-y-1.5">
              {(liveTask.blockedBy || []).map((dep) => (
                <li
                  key={dep.dependsOnTaskId}
                  className="flex items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50 px-3 py-2 text-xs"
                >
                  <span>
                    <strong>{dep.dependsOnTask.title}</strong> ({dep.dependsOnTask.status})
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRemoveDep(dep.dependsOnTaskId)}
                    className="rounded p-1 text-red-700 hover:bg-red-50"
                    aria-label={`Remove dependency ${dep.dependsOnTask.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <select
              aria-label="Add prerequisite dependency"
              value={depTargetId}
              onChange={(e) => setDepTargetId(e.target.value)}
              className="min-h-[40px] flex-1 rounded-xl border border-ivory-300 bg-white px-3 text-xs"
            >
              <option value="">Select prerequisite task...</option>
              {candidateBlockers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.status})
                </option>
              ))}
            </select>
            <Button type="button" size="sm" variant="secondary" onClick={handleAddDep} disabled={!depTargetId}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>

          {depError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {depError}
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

export function PlanningV2Workspace({
  eventId,
  tasks,
  summary,
  onRefresh,
  renderList,
}: {
  eventId: string | null | undefined;
  tasks: any[];
  summary: {
    total?: number;
    waitingConfirmation?: number;
    blocked?: number;
  };
  onRefresh: () => Promise<unknown> | void;
  renderList: (tools: {
    enabled: boolean;
    onInspectTask: (task: any) => void;
  }) => React.ReactNode;
}) {
  const v2Flags = useV2FeatureFlags();
  const [viewMode, setViewMode] = useState<PlanningViewMode>('list');
  const [inspectingTask, setInspectingTask] = useState<V2TaskItem | null>(null);

  const enabled = Boolean(v2Flags['v2.planningV2'] && eventId);

  const handleV2StatusChange = async (taskId: string, status: V2TaskStatus) => {
    if (!eventId) return;
    await apiFetch(`/events/${eventId}/planning/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await onRefresh();
  };

  if (!enabled) {
    return <>{renderList({ enabled: false, onInspectTask: () => {} })}</>;
  }

  return (
    <div className="space-y-4">
      <PlanningV2Toolbar
        eventId={eventId!}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        summary={summary}
        onAppliedTemplate={onRefresh}
      />

      {viewMode === 'list' &&
        renderList({
          enabled: true,
          onInspectTask: (task) => setInspectingTask(task as V2TaskItem),
        })}

      {viewMode === 'kanban' && (
        <PlanningKanbanBoard
          tasks={tasks as V2TaskItem[]}
          onStatusChange={handleV2StatusChange}
          onInspectTask={(task) => setInspectingTask(task)}
        />
      )}

      {viewMode === 'calendar' && (
        <PlanningCalendarTimeline
          tasks={tasks as V2TaskItem[]}
          onInspectTask={(task) => setInspectingTask(task)}
        />
      )}

      <TaskV2DetailModal
        eventId={eventId!}
        task={inspectingTask}
        allTasks={tasks as V2TaskItem[]}
        onClose={() => setInspectingTask(null)}
        onUpdated={onRefresh}
      />
    </div>
  );
}
