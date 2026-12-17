'use client';

import { GitBranch } from 'lucide-react';
import { PlanningV2Workspace } from '@/components/dashboard/PlanningV2Panel';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  assignedName?: string | null;
  dueDate?: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  privateNotes?: string | null;
  category?: { id: string; name: string } | null;
  eventFunction?: { id: string; title: string } | null;
}

export default function PlanningPage() {
  const { activeEventId } = useDashboardEvent();
  const [categoryFilter, setCategoryFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [functionId, setFunctionId] = useState('');
  const [assignedName, setAssignedName] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [privateNotes, setPrivateNotes] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['planning-categories', activeEventId],
    queryFn: () =>
      apiFetch<Array<{ id: string; name: string }>>(
        `/events/${activeEventId}/planning/categories`,
      ),
    enabled: Boolean(activeEventId),
  });

  const { data: functions = [] } = useQuery({
    queryKey: ['planning-functions', activeEventId],
    queryFn: () =>
      apiFetch<Array<{ id: string; title: string }>>(`/events/${activeEventId}/functions`),
    enabled: Boolean(activeEventId),
  });

  const { data: tasksRes, refetch } = useQuery({
    queryKey: ['planning-tasks', activeEventId, categoryFilter, overdueOnly],
    queryFn: () => {
      const p = new URLSearchParams();
      if (categoryFilter) p.set('categoryId', categoryFilter);
      if (overdueOnly) p.set('overdue', 'true');
      return apiFetch<{
        summary: {
          total: number;
          completed: number;
          inProgress: number;
          todo: number;
          overdue: number;
          completionPercent: number;
        };
        items: TaskItem[];
      }>(`/events/${activeEventId}/planning/tasks?${p.toString()}`);
    },
    enabled: Boolean(activeEventId),
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const openCreateTask = () => {
    setEditingTaskId(null);
    setTitle('');
    setCategoryId('');
    setFunctionId('');
    setAssignedName('');
    setDueDate('');
    setPriority('MEDIUM');
    setPrivateNotes('');
    setModalOpen(true);
  };

  const openEditTask = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setCategoryId(task.category?.id || '');
    setFunctionId(task.eventFunction?.id || '');
    setAssignedName(task.assignedName || '');
    setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '');
    setPriority(task.priority);
    setPrivateNotes(task.privateNotes || '');
    setModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      categoryId: categoryId || null,
      functionId: functionId || null,
      assignedName: assignedName || null,
      dueDate: dueDate ? new Date(`${dueDate}T18:00:00`).toISOString() : null,
      priority,
      privateNotes: privateNotes || null,
    };
    if (editingTaskId) {
      await apiFetch(`/events/${activeEventId}/planning/tasks/${editingTaskId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch(`/events/${activeEventId}/planning/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          categoryId: payload.categoryId || undefined,
          functionId: payload.functionId || undefined,
          assignedName: payload.assignedName || undefined,
          dueDate: payload.dueDate || undefined,
          privateNotes: payload.privateNotes || undefined,
        }),
      });
    }
    setModalOpen(false);
    await refetch();
  };

  const handleStatusChange = async (taskId: string, status: TaskItem['status']) => {
    await apiFetch(`/events/${activeEventId}/planning/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await refetch();
  };

  const handleDelete = async (taskId: string) => {
    await apiFetch(`/events/${activeEventId}/planning/tasks/${taskId}`, {
      method: 'DELETE',
    });
    await refetch();
  };

  const summary = tasksRes?.summary || {
    total: 0,
    completed: 0,
    inProgress: 0,
    todo: 0,
    overdue: 0,
    completionPercent: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">
            Private Planning Checklist
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Strictly private to your host team — never visible on guest invitation links.
          </p>
        </div>
        <Button size="sm" onClick={openCreateTask}>
          <Plus className="h-4 w-4" /> New Task
        </Button>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink-700">
              Checklist Completion ({summary.completed} of {summary.total} tasks done)
            </p>
            <div className="mt-2 h-3 w-64 max-w-full overflow-hidden rounded-full bg-ivory-200">
              <div
                style={{ width: `${summary.completionPercent}%` }}
                className="h-full bg-maroon-800 transition-all"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <Badge variant="gold">{summary.completionPercent}% complete</Badge>
            {summary.overdue > 0 && (
              <Badge variant="danger">
                <AlertTriangle className="h-3 w-3" /> {summary.overdue} overdue
              </Badge>
            )}
          </div>
        </div>
      </Card>

      <PlanningV2Workspace
        eventId={activeEventId}
        tasks={tasksRes?.items || []}
        summary={summary}
        onRefresh={refetch}
        renderList={(v2Tools) => (
          <>
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <select
                aria-label="Filter tasks by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => setOverdueOnly(e.target.checked)}
                  className="h-4 w-4 accent-maroon-800"
                />
                Show Overdue Only
              </label>
            </Card>

            <div className="space-y-3">
              {(tasksRes?.items || []).map((task) => {
                const isOverdue =
                  task.status !== 'COMPLETED' &&
                  (task.status as string) !== 'CANCELLED' &&
                  task.dueDate &&
                  new Date(task.dueDate) < new Date();
                return (
                  <Card key={task.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2
                            className={`font-serif text-xl font-semibold ${
                              task.status === 'COMPLETED'
                                ? 'line-through text-ink-500'
                                : 'text-maroon-900'
                            }`}
                          >
                            {task.title}
                          </h2>
                          {task.category && <Badge variant="maroon">{task.category.name}</Badge>}
                          <Badge
                            variant={
                              task.priority === 'URGENT' || task.priority === 'HIGH'
                                ? 'danger'
                                : 'default'
                            }
                          >
                            {task.priority}
                          </Badge>
                          {isOverdue && <Badge variant="danger">Overdue</Badge>}
                        </div>
                        <p className="text-xs text-ink-600">
                          {task.assignedName ? `Assigned: ${task.assignedName}` : 'Unassigned'}
                          {task.eventFunction ? ` • Function: ${task.eventFunction.title}` : ''}
                          {task.dueDate
                            ? ` • Due: ${new Date(task.dueDate).toLocaleDateString('en-IN')}`
                            : ''}
                        </p>
                        {task.privateNotes && (
                          <p className="text-xs italic text-ink-500">Note: {task.privateNotes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(task.id, e.target.value as TaskItem['status'])
                          }
                          className="min-h-[38px] rounded-xl border border-ivory-300 bg-white px-2.5 text-xs font-medium"
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          {v2Tools.enabled && (
                            <>
                              <option value="WAITING_CONFIRMATION">Waiting Confirmation</option>
                              <option value="BLOCKED">Blocked</option>
                              <option value="CANCELLED">Cancelled</option>
                            </>
                          )}
                          <option value="COMPLETED">Completed</option>
                        </select>
                        {v2Tools.enabled && (
                          <button
                            type="button"
                            aria-label={`Operations and dependencies for ${task.title}`}
                            onClick={() => v2Tools.onInspectTask(task)}
                            className="inline-flex h-9 items-center gap-1 rounded-lg border border-ivory-300 bg-white px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-100"
                          >
                            <GitBranch className="h-3.5 w-3.5" /> Details
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Edit ${task.title}`}
                          onClick={() => openEditTask(task)}
                          className="rounded-lg p-2 text-maroon-800 hover:bg-ivory-200"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${task.title}`}
                          onClick={() => handleDelete(task.id)}
                          className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
              {(tasksRes?.items || []).length === 0 && (
                <Card className="p-8 text-center text-sm text-ink-500">
                  <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
                  No tasks match your filter.
                </Card>
              )}
            </div>
          </>
        )}
      />

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTaskId ? 'Edit Planning Task' : 'New Planning Task'}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <Input label="Task title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-cat" className="text-sm font-medium">Category</label>
              <select
                id="task-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="">General</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-fn" className="text-sm font-medium">Related Function</label>
              <select
                id="task-fn"
                value={functionId}
                onChange={(e) => setFunctionId(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="">All / Event-wide</option>
                {functions.map((f) => (
                  <option key={f.id} value={f.id}>{f.title}</option>
                ))}
              </select>
            </div>
            <Input
              label="Assigned person"
              value={assignedName}
              onChange={(e) => setAssignedName(e.target.value)}
            />
            <Input
              label="Due date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-prio" className="text-sm font-medium">Priority</label>
            <select
              id="task-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
              className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <Textarea
            label="Private notes"
            value={privateNotes}
            onChange={(e) => setPrivateNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingTaskId ? 'Save Changes' : 'Create Task'}</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
