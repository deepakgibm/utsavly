'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ALL_COLLABORATOR_PERMISSIONS } from '@utsavly/shared';
import { Edit3, Trash2, UserPlus } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface CollaboratorRow {
  id: string;
  invitedEmail: string;
  role: 'OWNER' | 'COLLABORATOR';
  permissions: string[];
  inviteStatus: string;
  user?: { fullName: string; email: string } | null;
}

export default function CollaboratorsPage() {
  const { activeEventId } = useDashboardEvent();
  const [email, setEmail] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([
    'MANAGE_GUESTS',
    'VIEW_RSVP_REPORTS',
  ]);
  const [error, setError] = useState<string | null>(null);
  const [editingMember, setEditingMember] = useState<CollaboratorRow | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);

  const { data: members = [], refetch } = useQuery({
    queryKey: ['event-collaborators', activeEventId],
    queryFn: () => apiFetch<CollaboratorRow[]>(`/events/${activeEventId}/collaborators`),
    enabled: Boolean(activeEventId),
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(`/events/${activeEventId}/collaborators`, {
        method: 'POST',
        body: JSON.stringify({ email, permissions: selectedPerms }),
      });
      setEmail('');
      await refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to invite collaborator');
    }
  };

  const handleUpdatePerms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setError(null);
    try {
      await apiFetch(`/events/${activeEventId}/collaborators/${editingMember.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: editPerms }),
      });
      setEditingMember(null);
      await refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update permissions');
    }
  };

  const handleRemove = async (memberId: string) => {
    await apiFetch(`/events/${activeEventId}/collaborators/${memberId}`, {
      method: 'DELETE',
    });
    await refetch();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-maroon-900">Collaborators</h1>
        <p className="mt-1 text-sm text-ink-700">
          Delegate specific responsibilities to family members or planners with granular permission controls.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <Card className="p-6">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">
          Invite a Collaborator
        </h2>
        <form onSubmit={handleInvite} className="mt-4 space-y-4">
          <Input
            label="Collaborator email"
            type="email"
            required
            placeholder="planner@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div>
            <p className="text-sm font-medium text-ink-900">Granted Permissions</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ALL_COLLABORATOR_PERMISSIONS.map((perm) => (
                <label
                  key={perm}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-ivory-200 bg-ivory-50 px-3 py-2 text-xs font-medium"
                >
                  <input
                    type="checkbox"
                    checked={selectedPerms.includes(perm)}
                    onChange={(e) =>
                      setSelectedPerms((prev) =>
                        e.target.checked ? [...prev, perm] : prev.filter((p) => p !== perm),
                      )
                    }
                    className="h-4 w-4 accent-maroon-800"
                  />
                  {perm.replace(/_/g, ' ')}
                </label>
              ))}
            </div>
          </div>
          <Button type="submit" size="sm">
            <UserPlus className="h-4 w-4" /> Send Collaborator Invite
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">Event Team</h2>
        <div className="mt-4 space-y-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory-50/70 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-maroon-900">
                    {m.user?.fullName || m.invitedEmail}
                  </span>
                  <Badge variant={m.role === 'OWNER' ? 'maroon' : 'gold'}>{m.role}</Badge>
                  <Badge variant="default">{m.inviteStatus}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-600">{m.invitedEmail}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.permissions.map((p) => (
                    <span
                      key={p}
                      className="rounded-md border border-ivory-200 bg-white px-2 py-0.5 text-[11px] text-ink-700"
                    >
                      {p.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
              {m.role !== 'OWNER' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit permissions for ${m.invitedEmail}`}
                    onClick={() => {
                      setEditingMember(m);
                      setEditPerms(m.permissions);
                    }}
                    className="rounded-lg p-2 text-maroon-800 hover:bg-ivory-200"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${m.invitedEmail}`}
                    onClick={() => handleRemove(m.id)}
                    className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <ModalDialog
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={`Edit Permissions — ${editingMember?.invitedEmail || ''}`}
      >
        <form onSubmit={handleUpdatePerms} className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {ALL_COLLABORATOR_PERMISSIONS.map((perm) => (
              <label
                key={perm}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-ivory-200 bg-ivory-50 px-3 py-2 text-xs font-medium"
              >
                <input
                  type="checkbox"
                  checked={editPerms.includes(perm)}
                  onChange={(e) =>
                    setEditPerms((prev) =>
                      e.target.checked ? [...prev, perm] : prev.filter((p) => p !== perm),
                    )
                  }
                  className="h-4 w-4 accent-maroon-800"
                />
                {perm.replace(/_/g, ' ')}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingMember(null)}>Cancel</Button>
            <Button type="submit">Update Permissions</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
