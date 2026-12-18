'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CopyPlus, Play, Plus, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface AgencyTemplateRow {
  id: string;
  name: string;
  description?: string | null;
  eventType: string;
  traditionCode?: string | null;
  usageCount: number;
  templatePayload: {
    functions?: Array<{ title: string }>;
    checklist?: Array<{ title: string }>;
    budgetLines?: Array<{ itemName: string; estimatedInr: number }>;
    vendorSlots?: Array<{ vendorName: string; category: string }>;
  };
}

export default function AgencyTemplatesPage() {
  const { activeOrg, events, refetchEvents, setActiveEventId } = useDashboardEvent();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sourceEventId, setSourceEventId] = useState('');
  const [instantiateTemplateId, setInstantiateTemplateId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(
    new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
  );
  const [newClientId, setNewClientId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: templates = [], refetch } = useQuery({
    queryKey: ['agency-templates', activeOrg?.id],
    queryFn: () => apiFetch<AgencyTemplateRow[]>(`/organizations/${activeOrg!.id}/templates`),
    enabled: Boolean(activeOrg?.id),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['agency-clients-tpl', activeOrg?.id],
    queryFn: () => apiFetch<Array<{ id: string; name: string }>>(`/organizations/${activeOrg!.id}/clients`),
    enabled: Boolean(activeOrg?.id),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/organizations/${activeOrg!.id}/templates`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          description: description || undefined,
          sourceEventId: sourceEventId || undefined,
          ...(sourceEventId
            ? {}
            : {
                eventType: 'WEDDING',
                traditionCode: 'NEUTRAL',
                templatePayload: {
                  functions: [
                    { title: 'Welcome Gathering', offsetDays: -1, startTime: '19:00', endTime: '22:30' },
                    { title: 'Main Ceremony', offsetDays: 0, startTime: '17:30', endTime: '22:00' },
                  ],
                  checklist: [
                    { category: 'Venue', title: 'Lock venue banquet & rooms block', priority: 'HIGH', offsetDaysBeforeEvent: 60 },
                    { category: 'Hospitality', title: 'Finalize airport logistics sheet', priority: 'MEDIUM', offsetDaysBeforeEvent: 14 },
                  ],
                  budgetLines: [
                    { category: 'Venue', itemName: 'Main Lawn & Banquet Hall', estimatedInr: 450000 },
                  ],
                  vendorSlots: [
                    { category: 'Photography', vendorName: 'Lead Documentary Photography Team' },
                  ],
                },
              }),
        }),
      }),
    onSuccess: () => {
      setName('');
      setDescription('');
      setSourceEventId('');
      setMessage('Reusable agency blueprint saved cleanly.');
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const instantiateMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ id: string; title: string }>(
        `/organizations/${activeOrg!.id}/templates/${instantiateTemplateId}/instantiate`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: newTitle,
            mainEventDate: new Date(`${newDate}T12:00:00`).toISOString(),
            clientId: newClientId || undefined,
          }),
        },
      ),
    onSuccess: (created) => {
      setInstantiateTemplateId(null);
      setNewTitle('');
      setActiveEventId(created.id);
      refetchEvents();
      refetch();
      setMessage(
        `Created new event "${created.title}" safely from template without mutating blueprint.`,
      );
      setError(null);
    },
    onError: (err) => setError((err as Error).message),
  });

  if (!activeOrg) {
    return (
      <Card className="p-8 text-center">
        <CopyPlus className="mx-auto h-10 w-10 text-maroon-700" />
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
          Reusable Event Blueprints — {activeOrg.name}
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          Save standardized functions, planning checklists, baseline budgets, and vendor slots.
          Instantiating creates an independent copy without altering the original blueprint.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {activeOrg.capabilities.canManageTemplates && (
        <Card className="p-5">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">Create Blueprint</h2>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <Input
              label="Template Name"
              required
              placeholder="e.g., 2-Day Heritage Celebration Blueprint"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">
                Snapshot Existing Event (optional)
              </label>
              <select
                value={sourceEventId}
                onChange={(e) => setSourceEventId(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                <option value="">Use standard starter blueprint</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    Snapshot from: {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Input
                label="Description"
                placeholder="Functions, baseline costs, T-60 checklist, and lead vendor slots"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={createMutation.isPending}>
                <Plus className="h-4 w-4" /> Save Blueprint
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {templates.map((tpl) => (
          <Card key={tpl.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif text-xl font-semibold text-maroon-900">{tpl.name}</h3>
                {tpl.description && <p className="mt-1 text-xs text-ink-600">{tpl.description}</p>}
              </div>
              <Badge variant="gold">Used {tpl.usageCount}x</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-600">
              <Badge variant="success">{tpl.templatePayload.functions?.length || 0} functions</Badge>
              <Badge variant="gold">{tpl.templatePayload.checklist?.length || 0} tasks</Badge>
              <Badge variant="maroon">
                {tpl.templatePayload.budgetLines?.length || 0} budget lines
              </Badge>
              <Badge variant="gold">
                {tpl.templatePayload.vendorSlots?.length || 0} vendor slots
              </Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {activeOrg.capabilities.canCreateEvents && (
                <Button
                  size="sm"
                  onClick={() => {
                    setInstantiateTemplateId(tpl.id);
                    setNewTitle('');
                  }}
                >
                  <Play className="h-3.5 w-3.5" /> Clone into New Event
                </Button>
              )}
              {activeOrg.capabilities.canManageTemplates && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await apiFetch(`/organizations/${activeOrg.id}/templates/${tpl.id}`, {
                      method: 'DELETE',
                    });
                    refetch();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {instantiateTemplateId && (
        <Card className="border-maroon-700 p-5" data-testid="instantiate-template-card">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">
            Launch Event From Blueprint Copy
          </h2>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              instantiateMutation.mutate();
            }}
          >
            <Input
              label="New Event Title"
              required
              placeholder="e.g., Kapoor Silver Jubilee"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <Input
              label="Main Event Date"
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Client (optional)</label>
              <select
                value={newClientId}
                onChange={(e) => setNewClientId(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                <option value="">Select client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 sm:col-span-3">
              <Button type="submit" disabled={instantiateMutation.isPending}>
                Create Independent Event Copy
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setInstantiateTemplateId(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
