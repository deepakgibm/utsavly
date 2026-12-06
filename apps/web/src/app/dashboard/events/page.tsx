'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function MyEventsPage() {
  const { events, activeEventId, setActiveEventId, refetchEvents } = useDashboardEvent();

  const handleArchive = async (eventId: string, title: string) => {
    if (!window.confirm(`Archive "${title}"?`)) return;
    await apiFetch(`/events/${eventId}`, { method: 'DELETE' });
    refetchEvents();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
            My Celebrations
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Each celebration maintains isolated guests, schedules, invitations, and checklists.
          </p>
        </div>
        <Link
          href="/dashboard/events/new"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-maroon-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-maroon-700"
        >
          <Plus className="h-4 w-4" /> Create New Event
        </Link>
      </div>

      {events.length === 0 ? (
        <Card className="p-10 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-gold-600" />
          <h2 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
            No celebrations created yet
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            Start with our 6-step guided wizard for weddings, birthdays, anniversaries, or any gathering.
          </p>
          <Link
            href="/dashboard/events/new"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-maroon-800 px-5 py-2.5 text-sm font-medium text-white"
          >
            Launch Event Wizard
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((ev) => {
            const isActive = ev.id === activeEventId;
            return (
              <Card
                key={ev.id}
                className={`flex flex-col justify-between p-6 ${
                  isActive ? 'ring-2 ring-maroon-800' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                        {ev.eventType.replace('_', ' ')}
                      </span>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-maroon-900">
                        {ev.title}
                      </h2>
                    </div>
                    <Badge variant={ev.status === 'PUBLISHED' ? 'success' : 'gold'}>
                      {ev.status}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-700">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-maroon-700" />
                      {new Date(ev.startDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    {ev.city && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-maroon-700" />
                        {ev.city}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex gap-4 text-xs text-ink-500">
                    <span>{ev._count?.functions ?? 0} functions</span>
                    <span>•</span>
                    <span>{ev._count?.households ?? 0} households</span>
                    {ev.invitationDesign?.theme && (
                      <>
                        <span>•</span>
                        <span>Theme: {ev.invitationDesign.theme.name}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-ivory-200 pt-4">
                  <Button
                    size="sm"
                    variant={isActive ? 'secondary' : 'primary'}
                    onClick={() => setActiveEventId(ev.id)}
                  >
                    {isActive ? 'Active Workspace' : 'Switch to Event'}
                  </Button>
                  <Link
                    href="/dashboard/designer"
                    onClick={() => setActiveEventId(ev.id)}
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-ivory-300 px-3 text-xs font-medium text-maroon-900 hover:bg-ivory-100"
                  >
                    Designer
                  </Link>
                  <button
                    type="button"
                    aria-label={`Archive ${ev.title}`}
                    onClick={() => handleArchive(ev.id, ev.title)}
                    className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
