'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ShieldAlert, UserCheck, UserPlus } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface OrgMemberRow {
  id: string;
  invitedEmail: string;
  role: string;
  status: string;
  user?: { id: string; fullName: string; email: string } | null;
}

interface WorkloadRow {
  memberId: string;
  userId?: string | null;
  name: string;
  email: string;
  role: string;
  leadEventsCount: number;
  leadEventTitles: string[];
  totalAssignedTasks: number;
  openTasks: number;
  blockedTasks: number;
  completedTasks: number;
  overdueTasks: number;
}

export default function AgencyTeamPage() {
  const { activeOrg, events, refetchEvents } = useDashboardEvent();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('COORDINATOR');
  const [assignMemberId, setAssignMemberId] = useState('');
  const [assignEventId, setAssignEventId] = useState('');
  const [setLeadManager, setSetLeadManager] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: members = [], refetch: refetchMembers } = useQuery({
    queryKey: ['agency-members', activeOrg?.id],
    queryFn: () => apiFetch<OrgMemberRow[]>(`/organizations/${activeOrg!.id}/members`),
    enabled: Boolean(activeOrg?.id),
  });

  const { data: workload = [], refetch: refetchWorkload } = useQuery({
    queryKey: ['agency-workload', activeOrg?.id],
    queryFn: () => apiFetch<WorkloadRow[]>(`/organizations/${activeOrg!.id}/team-workload`),
    enabled: Boolean(activeOrg?.id),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/organizations/${activeOrg!.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      }),
    onSuccess: () => {
      setInviteEmail('');
      setFeedback('Team member added / invited.');
      setError(null);
      refetchMembers();
      refetchWorkload();
    },
    onError: (err) => setError((err as Error).message),
  });

  const updateMemberStatus = async (memberId: string, status: string) => {
    try {
      await apiFetch(`/organizations/${activeOrg!.id}/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setFeedback(`Updated membership status to ${status}.`);
      setError(null);
      refetchMembers();
      refetchWorkload();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const assignToEventMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/organizations/${activeOrg!.id}/events/${assignEventId}/members`, {
        method: 'POST',
        body: JSON.stringify({
          memberId: assignMemberId,
          setAsLeadManager: setLeadManager,
        }),
      }),
    onSuccess: () => {
      setFeedback('Assigned team member to event with scoped role permissions.');
      setError(null);
      refetchWorkload();
      refetchEvents();
    },
    onError: (err) => setError((err as Error).message),
  });

  if (!activeOrg) {
    return (
      <Card className="p-8 text-center">
        <UserCheck className="mx-auto h-10 w-10 text-maroon-700" />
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
          Team Roster &amp; Workload — {activeOrg.name}
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          Organization membership and event assignments are both enforced: Managers, Coordinators,
          and Finance members only access events explicitly assigned to them.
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

      {activeOrg.capabilities.canManageMembers && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
              <UserPlus className="h-5 w-5 text-maroon-700" /> Invite / Add Team Member
            </h2>
            <form
              className="mt-3 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                inviteMutation.mutate();
              }}
            >
              <Input
                label="Member Email"
                type="email"
                required
                placeholder="coordinator@agency.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">
                  Organization Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                >
                  <option value="ADMIN">ADMIN (Full agency &amp; finance)</option>
                  <option value="MANAGER">MANAGER (Assigned events, clients, templates)</option>
                  <option value="COORDINATOR">COORDINATOR (Assigned tasks &amp; guests only)</option>
                  <option value="FINANCE">FINANCE (Authorized event budgets &amp; expenses)</option>
                </select>
              </div>
              <Button type="submit" disabled={inviteMutation.isPending}>
                Invite Member
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="font-serif text-xl font-semibold text-maroon-900">
              Assign Team Member to Event
            </h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Team Member</label>
                <select
                  value={assignMemberId}
                  onChange={(e) => setAssignMemberId(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                >
                  <option value="">Select active member...</option>
                  {members
                    .filter((m) => m.status === 'ACTIVE')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.user?.fullName || m.invitedEmail} ({m.role})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Agency Event</label>
                <select
                  value={assignEventId}
                  onChange={(e) => setAssignEventId(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                >
                  <option value="">Select event...</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-ink-700">
                <input
                  type="checkbox"
                  checked={setLeadManager}
                  onChange={(e) => setSetLeadManager(e.target.checked)}
                />
                Set as Lead Event Manager on Portfolio
              </label>
              <Button
                disabled={!assignMemberId || !assignEventId || assignToEventMutation.isPending}
                onClick={() => assignToEventMutation.mutate()}
              >
                Assign Event Permissions
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Card className="p-5">
        <h2 className="font-serif text-xl font-semibold text-maroon-900">Memberships</h2>
        <div className="mt-3 space-y-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory-50/50 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-maroon-900">
                  {m.user?.fullName || m.invitedEmail}{' '}
                  <span className="text-xs font-normal text-ink-500">({m.invitedEmail})</span>
                </p>
                <div className="mt-1 flex gap-2">
                  <Badge variant="maroon">{m.role}</Badge>
                  <Badge variant={m.status === 'ACTIVE' ? 'success' : 'warning'}>{m.status}</Badge>
                </div>
              </div>
              {activeOrg.capabilities.canManageMembers && m.role !== 'OWNER' && (
                <div className="flex gap-2">
                  {m.status === 'ACTIVE' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void updateMemberStatus(m.id, 'REVOKED')}
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-red-600" /> Revoke Access
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void updateMemberStatus(m.id, 'ACTIVE')}
                    >
                      Restore Active
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-serif text-xl font-semibold text-maroon-900">Cross-Event Workload</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-ivory-200 text-ink-500">
                <th className="py-2 pr-3">Member</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Lead Events</th>
                <th className="py-2 pr-3">Open Tasks</th>
                <th className="py-2 pr-3">Blocked</th>
                <th className="py-2 pr-3">Completed</th>
              </tr>
            </thead>
            <tbody>
              {workload.map((w) => (
                <tr key={w.memberId} className="border-b border-ivory-100">
                  <td className="py-2.5 pr-3 font-medium text-maroon-900">{w.name}</td>
                  <td className="py-2.5 pr-3">{w.role}</td>
                  <td className="py-2.5 pr-3">{w.leadEventsCount}</td>
                  <td className="py-2.5 pr-3">{w.openTasks}</td>
                  <td className="py-2.5 pr-3 text-amber-700">{w.blockedTasks}</td>
                  <td className="py-2.5 pr-3 text-emerald-700">{w.completedTasks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
