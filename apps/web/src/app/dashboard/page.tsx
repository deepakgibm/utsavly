'use client';

import { SubscriptionUsageCard } from '@/components/dashboard/SubscriptionUsageCard';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Palette,
  Plus,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Card } from '@/components/ui';

interface HostOverview {
  totalEvents: number;
  publishedEvents: number;
  draftEvents: number;
  totalInvitedHouseholds: number;
  acceptedRsvps: number;
  declinedRsvps: number;
  maybeRsvps: number;
  pendingResponses: number;
  totalAttendingAdults: number;
  totalAttendingChildren: number;
  upcomingFunctions: Array<{
    id: string;
    title: string;
    functionDate: string;
    startTime: string;
    venueName?: string | null;
    event?: { id: string; title: string };
  }>;
  pendingPlanningTasks: number;
}

export default function DashboardOverviewPage() {
  const { activeEvent, events } = useDashboardEvent();

  const { data: overview, isLoading } = useQuery({
    queryKey: ['host-dashboard-overview'],
    queryFn: () => apiFetch<HostOverview>('/reports/dashboard'),
  });

  const { data: eventOverview } = useQuery({
    queryKey: ['event-overview', activeEvent?.id],
    queryFn: () =>
      apiFetch<{
        totalHouseholds: number;
        acceptedRsvps: number;
        declinedRsvps: number;
        maybeRsvps: number;
        pendingRsvps: number;
        attendingAdults: number;
        attendingChildren: number;
        totalAttending: number;
        pendingTasks: number;
        completedTasks: number;
      }>(`/events/${activeEvent!.id}/overview`),
    enabled: Boolean(activeEvent?.id),
  });

  const stats = overview || {
    totalEvents: events.length,
    publishedEvents: 0,
    draftEvents: 0,
    totalInvitedHouseholds: 0,
    acceptedRsvps: 0,
    declinedRsvps: 0,
    maybeRsvps: 0,
    pendingResponses: 0,
    totalAttendingAdults: 0,
    totalAttendingChildren: 0,
    upcomingFunctions: [],
    pendingPlanningTasks: 0,
  };

  const totalResponses = Math.max(1, stats.totalInvitedHouseholds);
  const acceptedPct = Math.round((stats.acceptedRsvps / totalResponses) * 100);
  const declinedPct = Math.round((stats.declinedRsvps / totalResponses) * 100);
  const pendingPct = Math.max(0, 100 - acceptedPct - declinedPct);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Host Workspace
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
            Celebration Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/events/new"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-maroon-800 px-4 py-2 text-sm font-medium text-white hover:bg-maroon-700"
          >
            <Plus className="h-4 w-4" /> Create Event
          </Link>
          {activeEvent && (() => {
            const stds = activeEvent.saveTheDates ?? [];
            const hasStd = activeEvent.eventType === 'WEDDING' && stds.length > 0;
            const hasFull =
              activeEvent.hasFullInvitation ??
              (!hasStd ? Boolean(activeEvent.invitationDesign) : false);

            if (hasStd && hasFull) {
              return (
                <>
                  <Link
                    href={`/dashboard/events/${activeEvent.id}/invitations`}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-gold-400 bg-ivory-50 px-4 py-2 text-sm font-medium text-maroon-900 hover:bg-gold-50"
                  >
                    <Palette className="h-4 w-4" /> View Invitations
                  </Link>
                  <Link
                    href="/dashboard/designer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-sm font-medium text-maroon-900 hover:bg-ivory-200"
                  >
                    <Palette className="h-4 w-4" /> Edit Invitation
                  </Link>
                </>
              );
            }

            const editHref =
              hasStd && !hasFull
                ? `/dashboard/save-the-date/${stds[0].id}`
                : '/dashboard/designer';

            return (
              <Link
                href={editHref}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-sm font-medium text-maroon-900 hover:bg-ivory-200"
              >
                <Palette className="h-4 w-4" /> Edit Invitation
              </Link>
            );
          })()}
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Total Events</p>
          <p className="mt-2 font-serif text-4xl font-semibold text-maroon-900">
            {isLoading ? '—' : stats.totalEvents}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {stats.publishedEvents} published • {stats.draftEvents} draft
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
            Invited Households
          </p>
          <p className="mt-2 font-serif text-4xl font-semibold text-maroon-900">
            {isLoading ? '—' : stats.totalInvitedHouseholds}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {stats.pendingResponses} awaiting response
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
            Attending Headcount
          </p>
          <p className="mt-2 font-serif text-4xl font-semibold text-maroon-900">
            {isLoading ? '—' : stats.totalAttendingAdults + stats.totalAttendingChildren}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {stats.totalAttendingAdults} adults • {stats.totalAttendingChildren} children
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
            Pending Tasks
          </p>
          <p className="mt-2 font-serif text-4xl font-semibold text-maroon-900">
            {isLoading ? '—' : stats.pendingPlanningTasks}
          </p>
          <p className="mt-1 text-xs text-ink-500">Private checklist items</p>
        </Card>
      </div>

      {/* RSVP VISUAL SUMMARY + ACTIVE EVENT */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              RSVP Response Breakdown
            </h2>
            <Link href="/dashboard/rsvp" className="text-sm font-medium text-maroon-800 hover:underline">
              Open RSVP Report
            </Link>
          </div>

          <div className="mt-5 h-4 w-full overflow-hidden rounded-full bg-ivory-200 flex">
            <div
              style={{ width: `${acceptedPct}%` }}
              className="bg-emerald-600 transition-all"
              title={`Accepted: ${stats.acceptedRsvps}`}
            />
            <div
              style={{ width: `${declinedPct}%` }}
              className="bg-red-500 transition-all"
              title={`Declined: ${stats.declinedRsvps}`}
            />
            <div
              style={{ width: `${pendingPct}%` }}
              className="bg-amber-400 transition-all"
              title={`Pending / Maybe: ${stats.pendingResponses + stats.maybeRsvps}`}
            />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> Accepted
              </div>
              <p className="mt-1 text-2xl font-semibold text-emerald-950">{stats.acceptedRsvps}</p>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-red-800">
                <XCircle className="h-3.5 w-3.5" /> Declined
              </div>
              <p className="mt-1 text-2xl font-semibold text-red-950">{stats.declinedRsvps}</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <Clock className="h-3.5 w-3.5" /> Pending
              </div>
              <p className="mt-1 text-2xl font-semibold text-amber-950">{stats.pendingResponses}</p>
            </div>
            <div className="rounded-xl bg-ivory-100 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-700">
                <Users className="h-3.5 w-3.5" /> Maybe
              </div>
              <p className="mt-1 text-2xl font-semibold text-ink-900">{stats.maybeRsvps}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Active Event Snapshot
          </h2>
          {activeEvent ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-serif text-xl font-semibold text-maroon-900">
                    {activeEvent.title}
                  </p>
                  <p className="text-xs text-ink-500">
                    {activeEvent.eventType} • {activeEvent.city || 'Location TBD'}
                  </p>
                </div>
                <Badge variant={activeEvent.status === 'PUBLISHED' ? 'success' : 'gold'}>
                  {activeEvent.status}
                </Badge>
              </div>

              {eventOverview && (
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-ivory-200 p-3">
                    <span className="text-xs text-ink-500">Households</span>
                    <p className="text-lg font-semibold text-maroon-900">
                      {eventOverview.totalHouseholds}
                    </p>
                  </div>
                  <div className="rounded-xl border border-ivory-200 p-3">
                    <span className="text-xs text-ink-500">Total Attending</span>
                    <p className="text-lg font-semibold text-maroon-900">
                      {eventOverview.totalAttending}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/dashboard/guests"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-ivory-300 px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
                >
                  <Users className="h-3.5 w-3.5" /> Manage Guests
                </Link>
                <Link
                  href="/dashboard/sharing"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-maroon-800 px-3 text-xs font-semibold text-white hover:bg-maroon-700"
                >
                  <Send className="h-3.5 w-3.5" /> Share Invites
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 text-sm text-ink-700">
              <p>Create your first celebration to start designing invitations and tracking RSVPs.</p>
              <Link
                href="/dashboard/events/new"
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-maroon-800 px-4 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" /> Launch Event Wizard
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* SUBSCRIPTION & PLAN USAGE */}
      <SubscriptionUsageCard />

      {/* UPCOMING FUNCTIONS */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-maroon-700" />
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Upcoming Functions
            </h2>
          </div>
          <Link href="/dashboard/functions" className="text-sm font-medium text-maroon-800 hover:underline">
            Manage Schedule
          </Link>
        </div>

        {stats.upcomingFunctions.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-ivory-50 p-4 text-sm text-ink-500">
            <ClipboardList className="h-5 w-5" />
            <span>No upcoming functions scheduled yet. Add functions inside your event workspace.</span>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.upcomingFunctions.map((fn) => (
              <div
                key={fn.id}
                className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4"
              >
                <p className="text-xs font-medium text-gold-700">{fn.event?.title}</p>
                <p className="mt-1 font-serif text-xl font-semibold text-maroon-900">{fn.title}</p>
                <p className="mt-1 text-xs text-ink-700">
                  {new Date(fn.functionDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  • {fn.startTime}
                </p>
                {fn.venueName && (
                  <p className="mt-0.5 text-xs text-ink-500">{fn.venueName}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
