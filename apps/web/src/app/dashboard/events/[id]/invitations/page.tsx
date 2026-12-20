'use client';

import React, { use, useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  formatSaveTheDateParts,
  normalizeSaveTheDateCustomization,
  resolveOrderedCoupleNames,
  type CoupleNameOrder,
  type InvitationHostSide,
  type SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarHeart,
  CheckSquare,
  ExternalLink,
  MailOpen,
  MapPin,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Card } from '@/components/ui';
import { SaveTheDateRenderer } from '@/features/wedding/save-the-date/components/SaveTheDateRenderer';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { apiFetch } from '@/lib/api';

interface EventInvitationDetailPayload {
  id: string;
  slug: string;
  title: string;
  eventType: string;
  status: string;
  startDate: string;
  mainEventDate?: string | null;
  city?: string | null;
  primaryVenueName?: string | null;
  hasFullInvitation?: boolean;
  _count?: { households: number; functions: number };
  invitationDesign?: {
    id: string;
    isPublished: boolean;
    headline: string;
    subheadline?: string | null;
    coupleOrHostNames: string;
    customPalette?: Record<string, string> | null;
    theme?: {
      name: string;
      slug: string;
      previewImageUrl?: string | null;
      defaultPalette?: Record<string, string> | null;
    };
  } | null;
  saveTheDates?: Array<{
    id: string;
    slug: string | null;
    status: string;
    groomName: string | null;
    brideName: string | null;
    hostSide?: string | null;
    coupleNameOrder?: string | null;
    introMessage?: string | null;
    weddingDate?: string | null;
    weddingTime?: string | null;
    showTime?: boolean;
    venueName?: string | null;
    venueAddress?: string | null;
    city?: string | null;
    state?: string | null;
    pinCode?: string | null;
    message?: string | null;
    familyNames?: string | null;
    contactDetails?: string | null;
    variantLabel?: string | null;
    viewCount?: number;
    shareCount?: number;
    rsvpEnabled?: boolean;
    customizationConfig?: unknown;
    selectedTemplate?: { templateName: string; slug: string } | null;
  }>;
}

export default function EventInvitationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { setActiveEventId } = useDashboardEvent();
  const { enabled: saveTheDateEnabled } = useSaveTheDateFlag();

  useEffect(() => {
    if (id) {
      setActiveEventId(id);
    }
  }, [id, setActiveEventId]);

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event-invitations-detail', id],
    queryFn: () => apiFetch<EventInvitationDetailPayload>(`/events/${id}`),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-ivory-200" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-96 animate-pulse rounded-2xl bg-ivory-200" />
          <div className="h-96 animate-pulse rounded-2xl bg-ivory-200" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold text-maroon-900">
          Wedding Event Not Found
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          {error instanceof Error ? error.message : 'Unable to load invitations for this wedding.'}
        </p>
        <Link
          href="/dashboard/events"
          className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-maroon-800 px-5 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Events
        </Link>
      </Card>
    );
  }

  const saveTheDates = saveTheDateEnabled ? event.saveTheDates ?? [] : [];
  const hasFullInvitation = Boolean(
    event.hasFullInvitation ??
      (saveTheDates.length === 0 ? event.invitationDesign : event.invitationDesign?.isPublished),
  );
  const displayDate = event.mainEventDate || event.startDate;
  const formattedDate = new Date(displayDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const totalCreatedCount = saveTheDates.length + (hasFullInvitation ? 1 : 0);

  const palette = {
    ...(event.invitationDesign?.theme?.defaultPalette || {}),
    ...(event.invitationDesign?.customPalette || {}),
  };
  const cardBg = palette.background || '#FAF5EC';
  const cardAccent = palette.primary || '#5A1624';
  const cardGold = palette.accent || '#C79B3B';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard/events"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Events
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
              {event.title}
            </h1>
            <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-maroon-900">
              {totalCreatedCount} {totalCreatedCount === 1 ? 'Invitation' : 'Invitations'}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-ink-600">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-maroon-700" />
              {formattedDate}
            </span>
            {event.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-maroon-700" />
                {event.city}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!hasFullInvitation && (
            <Link
              href="/dashboard/designer"
              onClick={() => setActiveEventId(event.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-maroon-800 px-4 text-xs font-semibold text-white hover:bg-maroon-700"
            >
              <Plus className="h-4 w-4" /> Create Full Wedding Invitation
            </Link>
          )}
          {saveTheDateEnabled && saveTheDates.length === 0 && (
            <Link
              href={`/dashboard/save-the-date/new?eventId=${event.id}`}
              onClick={() => setActiveEventId(event.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gold-400 bg-ivory-50 px-4 text-xs font-semibold text-maroon-900 hover:bg-gold-50"
            >
              <Plus className="h-4 w-4" /> Create Save the Date
            </Link>
          )}
        </div>
      </div>

      <div
        data-testid="event-invitations-visual-grid"
        className="grid gap-6 md:grid-cols-2"
      >
        {saveTheDates.map((std) => {
          const ordered = resolveOrderedCoupleNames({
            brideName: std.brideName,
            groomName: std.groomName,
            hostSide: (std.hostSide as InvitationHostSide | null) ?? undefined,
            coupleNameOrder: (std.coupleNameOrder as CoupleNameOrder | null) ?? undefined,
          });
          const couple =
            std.groomName || std.brideName ? ordered.combined : event.title;
          const dateParts = formatSaveTheDateParts(std.weddingDate);
          const templateSlug = (std.selectedTemplate?.slug ||
            'floral-romance') as SaveTheDateTemplateSlug;
          const previewConfig = normalizeSaveTheDateCustomization(
            std.customizationConfig,
            templateSlug,
          );
          const portraitConfig = {
            ...previewConfig,
            layout: { ...previewConfig.layout, orientation: 'portrait' as const },
          };

          return (
            <Card
              key={std.id}
              data-testid={`invitation-visual-block-std-${std.id}`}
              className="flex flex-col overflow-hidden"
            >
              <div className="relative flex min-h-[300px] items-center justify-center bg-ivory-100 p-5">
                <div className="overflow-hidden rounded-lg shadow-md">
                  <SaveTheDateRenderer
                    data={{
                      groomName: std.groomName,
                      brideName: std.brideName,
                      hostSide: (std.hostSide as InvitationHostSide | null) ?? undefined,
                      coupleNameOrder: (std.coupleNameOrder as CoupleNameOrder | null) ?? undefined,
                      introMessage: std.introMessage,
                      weddingDate: std.weddingDate,
                      weddingTime: std.weddingTime,
                      showTime: std.showTime ?? true,
                      venueName: std.venueName,
                      venueAddress: std.venueAddress,
                      city: std.city,
                      state: std.state,
                      pinCode: std.pinCode,
                      message: std.message,
                      familyNames: std.familyNames,
                      contactDetails: std.contactDetails,
                    }}
                    config={portraitConfig}
                    scale={0.44}
                    interactiveAudio={false}
                  />
                </div>
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-maroon-900 shadow-sm">
                  <CalendarHeart className="h-3 w-3 text-gold-700" />
                  Save the Date
                </span>
                <div className="absolute right-3 top-3 flex flex-col items-end gap-1">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      std.status === 'PUBLISHED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-ivory-200 text-ink-700'
                    }`}
                  >
                    {std.status}
                  </span>
                  {std.variantLabel && (
                    <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[10px] font-semibold text-maroon-900">
                      {std.variantLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                    Save the Date Announcement
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-semibold text-maroon-900">
                    {couple}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-600">
                    {dateParts ? dateParts.fullDisplay : formattedDate}
                    {std.city ? ` • ${std.city}` : ''}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-gold-700">
                    Template: {std.selectedTemplate?.templateName || templateSlug}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-ink-500">
                    <span>{std.viewCount ?? 0} views</span>
                    <span>•</span>
                    <span>{std.shareCount ?? 0} shares</span>
                    {std.rsvpEnabled && (
                      <>
                        <span>•</span>
                        <span className="font-medium text-emerald-700">Early RSVP On</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-ivory-200 pt-3">
                  <Link
                    href={`/dashboard/save-the-date/${std.id}`}
                    onClick={() => setActiveEventId(event.id)}
                    className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-maroon-800 px-3 text-xs font-semibold text-white hover:bg-maroon-700"
                  >
                    <Pencil className="h-3.5 w-3.5 shrink-0" /> Open Designer
                  </Link>
                  <Link
                    href={`/dashboard/save-the-date/${std.id}/share`}
                    onClick={() => setActiveEventId(event.id)}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-gold-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0" /> Guests &amp; Share
                  </Link>
                  <Link
                    href={`/dashboard/save-the-date/${std.id}/analytics`}
                    onClick={() => setActiveEventId(event.id)}
                    title="Analytics & Early RSVPs"
                    aria-label={`Analytics for ${couple}`}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                  </Link>
                  {std.status === 'PUBLISHED' && std.slug && (
                    <Link
                      href={`/save-the-date/${std.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open live Save the Date page"
                      aria-label={`Open live Save the Date ${couple}`}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          );
        })}

        {hasFullInvitation && event.invitationDesign && (
          <Card
            data-testid="invitation-visual-block-full"
            className="flex flex-col overflow-hidden"
          >
            <div className="relative flex min-h-[300px] items-center justify-center bg-ivory-100 p-5">
              <div
                style={{ backgroundColor: cardBg, borderColor: cardGold }}
                className="flex h-[264px] w-[198px] flex-col items-center justify-between overflow-hidden rounded-lg border-2 p-4 text-center shadow-md"
              >
                <div className="w-full space-y-1">
                  {event.invitationDesign.theme?.previewImageUrl ? (
                    <img
                      src={event.invitationDesign.theme.previewImageUrl}
                      alt={event.invitationDesign.theme.name}
                      className="mx-auto h-16 w-full rounded object-cover"
                    />
                  ) : (
                    <div
                      style={{ color: cardGold }}
                      className="mx-auto text-[10px] font-semibold uppercase tracking-[0.2em]"
                    >
                      ॥ शुभ विवाह ॥
                    </div>
                  )}
                  <p className="line-clamp-2 text-[10px] text-ink-600">
                    {event.invitationDesign.subheadline || 'With Divine Blessings'}
                  </p>
                </div>

                <div className="space-y-1 px-1">
                  <p
                    style={{ color: cardAccent }}
                    className="font-serif text-lg font-bold leading-snug"
                  >
                    {event.invitationDesign.coupleOrHostNames || event.title}
                  </p>
                  <p className="text-[10px] font-medium text-ink-700">{formattedDate}</p>
                  {(event.primaryVenueName || event.city) && (
                    <p className="line-clamp-2 text-[10px] text-ink-600">
                      {[event.primaryVenueName, event.city].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>

                <div
                  style={{ borderColor: cardGold, color: cardAccent }}
                  className="w-full border-t pt-2 text-[10px] font-semibold uppercase tracking-wider"
                >
                  Wedding Patrika &amp; RSVP
                </div>
              </div>

              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-maroon-900 shadow-sm">
                <MailOpen className="h-3 w-3 text-maroon-800" />
                Full Wedding Invitation
              </span>
              <span
                className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  event.invitationDesign.isPublished
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-ivory-200 text-ink-700'
                }`}
              >
                {event.invitationDesign.isPublished ? 'PUBLISHED' : 'DRAFT'}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                  Full Wedding Invitation Suite
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-semibold text-maroon-900">
                  {event.invitationDesign.headline || event.title}
                </h2>
                <p className="mt-0.5 text-xs text-ink-600">
                  {formattedDate}
                  {event.city ? ` • ${event.city}` : ''}
                </p>
                <p className="mt-1 text-[11px] font-medium text-gold-700">
                  Theme: {event.invitationDesign.theme?.name || 'Custom Theme'}
                </p>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-ink-500">
                  <span>{event._count?.functions ?? 0} functions</span>
                  <span>•</span>
                  <span>{event._count?.households ?? 0} households</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-ivory-200 pt-3">
                <Link
                  href="/dashboard/designer"
                  onClick={() => setActiveEventId(event.id)}
                  className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-maroon-800 px-3 text-xs font-semibold text-white hover:bg-maroon-700"
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0" /> Open Designer
                </Link>
                <Link
                  href="/dashboard/functions"
                  onClick={() => setActiveEventId(event.id)}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                >
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" /> Functions
                </Link>
                <Link
                  href="/dashboard/sharing"
                  onClick={() => setActiveEventId(event.id)}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-gold-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" /> Share
                </Link>
                <Link
                  href="/dashboard/rsvp"
                  onClick={() => setActiveEventId(event.id)}
                  title="RSVP Management"
                  aria-label="RSVP Management"
                  className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                </Link>
                {event.status === 'PUBLISHED' && event.invitationDesign.isPublished && (
                  <Link
                    href={`/${event.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open live wedding invitation"
                    aria-label={`Open live wedding invitation ${event.title}`}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-ivory-300 px-2.5 text-xs font-medium text-maroon-900 hover:bg-ivory-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
