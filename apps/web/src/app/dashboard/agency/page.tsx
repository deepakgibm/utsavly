'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  CopyPlus,
  ExternalLink,
  Plus,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

interface PortfolioResponse {
  summary: {
    organizationId: string;
    organizationName: string;
    myRole: string;
    totalEvents: number;
    upcomingEvents: number;
    totalBlockedTasks: number;
    totalOverdueTasks: number;
    totalConfirmedVendors: number;
    aggregateFinance: {
      budgetEstimatedInr: number;
      committedInr: number;
      paidInr: number;
    } | null;
  };
  events: Array<{
    id: string;
    slug: string;
    title: string;
    eventType: string;
    traditionCode?: string | null;
    status: string;
    operationalStatus: string;
    mainEventDate: string;
    city?: string | null;
    client?: { id: string; name: string; status: string } | null;
    leadManager?: { id: string; fullName: string; email: string } | null;
    functionsCount: number;
    tasksTotal: number;
    tasksCompleted: number;
    tasksBlocked: number;
    overdueTasks: number;
    upcomingDeadlines: string[];
    readinessPercent: number;
    confirmedVendors: number;
    totalVendors: number;
    canViewFinance: boolean;
    financeSummary: {
      budgetEstimatedInr: number;
      committedInr: number;
      paidInr: number;
    } | null;
  }>;
}

export default function AgencyPortfolioPage() {
  const v2Flags = useV2FeatureFlags();
  const {
    organizations,
    pendingOrgInvites,
    activeOrg,
    setActiveOrgId,
    refetchOrganizations,
    refetchEvents,
    setActiveEventId,
  } = useDashboardEvent();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [attachEventId, setAttachEventId] = useState('');
  const [attachClientId, setAttachClientId] = useState('');

  const { data: portfolio, isLoading: loadingPortfolio, refetch: refetchPortfolio } = useQuery({
    queryKey: ['agency-portfolio', activeOrg?.id],
    queryFn: () => apiFetch<PortfolioResponse>(`/organizations/${activeOrg!.id}/portfolio`),
    enabled: Boolean(v2Flags['v2.agencyWorkspace'] && activeOrg?.id),
  });

  const { data: personalEvents = [] } = useQuery({
    queryKey: ['personal-events-attach', activeOrg?.id],
    queryFn: () => apiFetch<Array<{ id: string; title: string; mainEventDate?: string }>>('/events?organizationId=personal'),
    enabled: Boolean(v2Flags['v2.agencyWorkspace'] && activeOrg?.id),
  });

  const { data: orgClients = [] } = useQuery({
    queryKey: ['agency-clients', activeOrg?.id],
    queryFn: () => apiFetch<Array<{ id: string; name: string }>>(`/organizations/${activeOrg!.id}/clients`),
    enabled: Boolean(v2Flags['v2.agencyWorkspace'] && activeOrg?.id),
  });

  const createOrgMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ id: string; name: string }>('/organizations', {
        method: 'POST',
        body: JSON.stringify({ name, city: city || undefined, description: description || undefined }),
      }),
    onSuccess: (created) => {
      setShowCreateForm(false);
      setName('');
      setCity('');
      setDescription('');
      setActiveOrgId(created.id);
      refetchOrganizations();
      refetchEvents();
      setFeedback({ type: 'success', message: `Agency workspace "${created.name}" created.` });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: (err as Error).message });
    },
  });

  const acceptInviteMutation = useMutation({
    mutationFn: (memberId: string) =>
      apiFetch<{ organizationId: string }>(`/organizations/invitations/${memberId}/accept`, {
        method: 'POST',
      }),
    onSuccess: (res) => {
      setActiveOrgId(res.organizationId);
      refetchOrganizations();
      refetchEvents();
      setFeedback({ type: 'success', message: 'Organization invitation accepted.' });
    },
    onError: (err) => setFeedback({ type: 'error', message: (err as Error).message }),
  });

  const attachEventMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/organizations/${activeOrg!.id}/events/${attachEventId}/attach`, {
        method: 'POST',
        body: JSON.stringify({ clientId: attachClientId || undefined }),
      }),
    onSuccess: () => {
      setAttachEventId('');
      setAttachClientId('');
      refetchPortfolio();
      refetchEvents();
      setFeedback({ type: 'success', message: 'Personal event explicitly attached to agency workspace.' });
    },
    onError: (err) => setFeedback({ type: 'error', message: (err as Error).message }),
  });

  if (!v2Flags['v2.agencyWorkspace']) {
    return (
      <Card className="p-8 text-center">
        <Briefcase className="mx-auto h-10 w-10 text-maroon-700" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
          Professional Agency Workspace (Preview Disabled)
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          Enable the <code>v2.agencyWorkspace</code> feature flag in Super Admin settings to manage
          agency organizations, client directories, reusable blueprints, and scoped client portals.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-maroon-800" />
            <h1 className="font-serif text-3xl font-bold text-maroon-900">
              Agency Portfolio &amp; Workspaces
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-600">
            Manage client celebrations, team managers, readiness blockers, reusable blueprints, and
            role-scoped financials cleanly separated from personal events.
          </p>
        </div>
        <Button onClick={() => setShowCreateForm((v) => !v)}>
          <Plus className="h-4 w-4" /> New Agency Workspace
        </Button>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {pendingOrgInvites.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/70 p-4">
          <h2 className="text-sm font-semibold text-amber-900">Pending Agency Invitations</h2>
          <div className="mt-2 space-y-2">
            {pendingOrgInvites.map((inv) => (
              <div
                key={inv.memberId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold text-maroon-900">{inv.organization.name}</span>{' '}
                  <Badge variant="gold">{inv.role}</Badge>
                </div>
                <Button
                  size="sm"
                  onClick={() => acceptInviteMutation.mutate(inv.memberId)}
                  disabled={acceptInviteMutation.isPending}
                >
                  Accept Invitation
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {showCreateForm && (
        <Card className="p-6" data-testid="create-organization-card">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">
            Create Agency Organization
          </h2>
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              createOrgMutation.mutate();
            }}
          >
            <Input
              label="Agency / Studio Name"
              required
              placeholder="e.g., Royal Udaipur Planners"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Primary City"
              placeholder="e.g., Jaipur"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Description (optional)"
                placeholder="Luxury weddings, corporate retreats, and destination logistics..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={createOrgMutation.isPending}>
                {createOrgMutation.isPending ? 'Creating...' : 'Create Workspace'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {organizations.length === 0 ? (
        <Card className="p-8 text-center">
          <Building2 className="mx-auto h-10 w-10 text-gold-600" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-maroon-900">
            No Agency Workspace Selected Yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-600">
            Create your first agency workspace to manage client accounts, assign team roles,
            track multi-event readiness, and share scoped client portals.
          </p>
          <Button className="mt-4" onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4" /> Create Your Agency Workspace
          </Button>
        </Card>
      ) : !activeOrg ? (
        <Card className="p-6">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">
            Select an Agency Workspace
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            You are currently viewing <strong>Personal Celebrations</strong>. Switch into an
            agency workspace below or via the sidebar Workspace Switcher:
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {organizations.map((org) => (
              <button
                key={org.id}
                type="button"
                onClick={() => setActiveOrgId(org.id)}
                className="flex items-center justify-between rounded-xl border border-ivory-300 bg-white p-4 text-left hover:border-maroon-700"
              >
                <div>
                  <p className="font-semibold text-maroon-900">{org.name}</p>
                  <p className="text-xs text-ink-500">
                    Role: {org.role} • {org.counts?.events || 0} events •{' '}
                    {org.counts?.clients || 0} clients
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-maroon-700" />
              </button>
            ))}
          </div>
        </Card>
      ) : (
        <>
          <Card className="border-gold-300/70 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-2xl font-bold text-maroon-900">{activeOrg.name}</h2>
                  <Badge variant="maroon">{activeOrg.role}</Badge>
                  {activeOrg.entitlements && (
                    <Badge variant="gold">
                      {activeOrg.entitlements.planDisplayName} • Up to{' '}
                      {activeOrg.entitlements.maxActiveEvents} events /{' '}
                      {activeOrg.entitlements.maxSeats} seats
                    </Badge>
                  )}
                </div>
                {activeOrg.city && (
                  <p className="mt-1 text-xs text-ink-500">{activeOrg.city}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/dashboard/agency/clients">
                  <Button size="sm" variant="outline">
                    <Building2 className="h-3.5 w-3.5" /> Clients
                  </Button>
                </Link>
                <Link href="/dashboard/agency/team">
                  <Button size="sm" variant="outline">
                    <UserCheck className="h-3.5 w-3.5" /> Team
                  </Button>
                </Link>
                <Link href="/dashboard/agency/templates">
                  <Button size="sm" variant="outline">
                    <CopyPlus className="h-3.5 w-3.5" /> Templates
                  </Button>
                </Link>
                <Link href="/dashboard/agency/portals">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" /> Client Portals
                  </Button>
                </Link>
              </div>
            </div>
          </Card>

          {loadingPortfolio || !portfolio ? (
            <Card className="p-8 text-center text-sm text-ink-500">
              Loading reconciled portfolio metrics...
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="p-4">
                  <p className="text-xs text-ink-500">Portfolio Events</p>
                  <p className="mt-1 text-2xl font-bold text-maroon-900">
                    {portfolio.summary.totalEvents}
                  </p>
                  <p className="text-xs text-ink-500">
                    {portfolio.summary.upcomingEvents} upcoming
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-ink-500">Task Blockers &amp; Overdue</p>
                  <p className="mt-1 text-2xl font-bold text-maroon-900">
                    {portfolio.summary.totalBlockedTasks} blocked
                  </p>
                  <p className="text-xs text-amber-700">
                    {portfolio.summary.totalOverdueTasks} overdue deadlines
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-ink-500">Confirmed Vendors</p>
                  <p className="mt-1 text-2xl font-bold text-maroon-900">
                    {portfolio.summary.totalConfirmedVendors}
                  </p>
                  <p className="text-xs text-ink-500">Across authorized portfolio</p>
                </Card>
                <Card className="p-4">
                  <p className="flex items-center gap-1 text-xs text-ink-500">
                    <Wallet className="h-3.5 w-3.5" /> Portfolio Finance
                  </p>
                  {portfolio.summary.aggregateFinance ? (
                    <>
                      <p className="mt-1 text-xl font-bold text-maroon-900">
                        ₹{portfolio.summary.aggregateFinance.committedInr.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-ink-500">
                        Paid: ₹{portfolio.summary.aggregateFinance.paidInr.toLocaleString('en-IN')}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-xs text-ink-500">
                      Restricted to Finance / Admin / Event Finance roles
                    </p>
                  )}
                </Card>
              </div>

              <Card className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-serif text-xl font-semibold text-maroon-900">
                    Managed Celebrations &amp; Readiness
                  </h3>
                  <Link href="/dashboard/events/new">
                    <Button size="sm">
                      <Plus className="h-3.5 w-3.5" /> New Agency Event
                    </Button>
                  </Link>
                </div>
                {portfolio.events.length === 0 ? (
                  <p className="py-6 text-center text-sm text-ink-500">
                    No events inside this agency workspace yet. Create an event, instantiate a
                    blueprint template, or explicitly attach a personal event below.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {portfolio.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ivory-200 bg-ivory-50/50 p-4"
                      >
                        <div className="min-w-[220px] flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-maroon-900">{ev.title}</span>
                            <Badge variant="gold">{ev.operationalStatus}</Badge>
                            {ev.client && <Badge variant="success">Client: {ev.client.name}</Badge>}
                          </div>
                          <p className="mt-1 text-xs text-ink-600">
                            <CalendarClock className="mr-1 inline h-3.5 w-3.5" />
                            {new Date(ev.mainEventDate).toLocaleDateString('en-IN', {
                              dateStyle: 'medium',
                            })}
                            {ev.city ? ` • ${ev.city}` : ''}
                            {ev.leadManager ? ` • Lead: ${ev.leadManager.fullName}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <div>
                            <span className="text-ink-500">Readiness</span>
                            <p className="font-semibold text-maroon-900">{ev.readinessPercent}%</p>
                          </div>
                          <div>
                            <span className="text-ink-500">Tasks</span>
                            <p className="font-semibold text-maroon-900">
                              {ev.tasksCompleted}/{ev.tasksTotal}
                              {ev.tasksBlocked > 0 && (
                                <span className="ml-1 text-amber-700">
                                  ({ev.tasksBlocked} blocked)
                                </span>
                              )}
                            </p>
                          </div>
                          <div>
                            <span className="text-ink-500">Vendors</span>
                            <p className="font-semibold text-maroon-900">
                              {ev.confirmedVendors}/{ev.totalVendors} confirmed
                            </p>
                          </div>
                          {ev.canViewFinance && ev.financeSummary ? (
                            <div>
                              <span className="text-ink-500">Committed / Paid</span>
                              <p className="font-semibold text-maroon-900">
                                ₹{ev.financeSummary.committedInr.toLocaleString('en-IN')} / ₹
                                {ev.financeSummary.paidInr.toLocaleString('en-IN')}
                              </p>
                            </div>
                          ) : (
                            <div className="text-ink-400">
                              <ShieldCheck className="mr-1 inline h-3.5 w-3.5" /> Finance hidden
                            </div>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setActiveEventId(ev.id);
                              setFeedback({
                                type: 'success',
                                message: `Switched active event context to "${ev.title}".`,
                              });
                            }}
                          >
                            Open Workspace
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {activeOrg.capabilities.canManageOrganization && personalEvents.length > 0 && (
                <Card className="p-5">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-700" />
                    <div>
                      <h3 className="text-sm font-semibold text-maroon-900">
                        Explicitly Attach a Personal Event to {activeOrg.name}
                      </h3>
                      <p className="text-xs text-ink-600">
                        Personal celebrations remain private and separate unless you explicitly
                        migrate one here.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <select
                      aria-label="Personal Event to Attach"
                      value={attachEventId}
                      onChange={(e) => setAttachEventId(e.target.value)}
                      className="min-h-[38px] rounded-xl border border-ivory-300 bg-white px-3 text-xs"
                    >
                      <option value="">Select personal event...</option>
                      {personalEvents.map((pe) => (
                        <option key={pe.id} value={pe.id}>
                          {pe.title}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Optional Client Assignment"
                      value={attachClientId}
                      onChange={(e) => setAttachClientId(e.target.value)}
                      className="min-h-[38px] rounded-xl border border-ivory-300 bg-white px-3 text-xs"
                    >
                      <option value="">No client linked</option>
                      {orgClients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!attachEventId || attachEventMutation.isPending}
                      onClick={() => attachEventMutation.mutate()}
                    >
                      Attach to Organization
                    </Button>
                  </div>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
