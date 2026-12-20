'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, MessageCircle, Search, Users } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card } from '@/components/ui';
import { saveTheDateApi } from '../services/saveTheDateApi';
import type { SaveTheDateRecord } from '../types';

const STATUS_BADGE_MAP: Record<string, { label: string; variant: 'success' | 'gold' | 'danger' }> = {
  PLANNING_TO_ATTEND: { label: 'Planning', variant: 'success' },
  TENTATIVE: { label: 'Tentative', variant: 'gold' },
  UNABLE_TO_ATTEND: { label: 'Unable', variant: 'danger' },
};

export function SaveTheDateShareHouseholdsPanel({
  record,
  onRecordLinked,
}: {
  record: SaveTheDateRecord;
  onRecordLinked?: () => void;
}) {
  const queryClient = useQueryClient();
  const { events, setActiveEventId } = useDashboardEvent();
  const weddingEvents = events.filter((e) => e.eventType === 'WEDDING');

  const [selectedEventId, setSelectedEventId] = useState<string>(
    record.eventId || weddingEvents[0]?.id || '',
  );
  const [linkingEvent, setLinkingEvent] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const { data: shareData, isLoading, refetch } = useQuery({
    queryKey: ['save-the-date-share-households', record.id],
    queryFn: () => saveTheDateApi.getShareHouseholds(record.id),
    enabled: Boolean(record.eventId),
  });

  const allHouseholds = shareData?.households || [];
  const households = allHouseholds.filter((h) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      h.householdName.toLowerCase().includes(q) ||
      (h.familySide || '').toLowerCase().includes(q) ||
      h.guestGroup.toLowerCase().includes(q)
    );
  });

  const activeHousehold =
    households.find((h) => h.id === selectedHouseholdId) || households[0] || null;

  useEffect(() => {
    let cancelled = false;
    if (!activeHousehold?.shareUrl) {
      setQrDataUrl(null);
      return;
    }
    import('qrcode')
      .then((QRCode) => QRCode.toDataURL(activeHousehold.shareUrl!, { width: 160, margin: 1 }))
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeHousehold?.shareUrl]);

  const handleLinkEvent = async () => {
    if (!selectedEventId) return;
    setLinkingEvent(true);
    try {
      await saveTheDateApi.update(record.id, { eventId: selectedEventId });
      await queryClient.invalidateQueries({ queryKey: ['save-the-date-record', record.id] });
      onRecordLinked?.();
      await refetch();
    } finally {
      setLinkingEvent(false);
    }
  };

  const handleCopyPersonal = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const pathname = usePathname();
  const returnTarget = pathname?.startsWith('/dashboard/sharing')
    ? '/dashboard/sharing?tab=save-the-date'
    : `/dashboard/save-the-date/${record.id}/share`;
  const guestsReturnHref = `/dashboard/guests?returnTo=${encodeURIComponent(returnTarget)}`;

  if (!record.eventId) {
    return (
      <Card className="p-6 space-y-3" data-testid="std-share-households-panel">
        <div className="flex items-center gap-2 text-maroon-900">
          <Users className="h-5 w-5 text-gold-700" />
          <h2 className="font-serif text-xl font-semibold">
            Guests, Households &amp; Personalized Sharing
          </h2>
        </div>
        <p className="text-xs text-ink-600">
          Link this Save the Date card to your Wedding Event so guests managed in the Guests module can receive personalized links here and on your Full Wedding Invitation.
        </p>
        {weddingEvents.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Wedding Event to Link"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="h-10 rounded-xl border border-ivory-300 bg-white px-3 text-xs"
            >
              {weddingEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <Button size="sm" onClick={handleLinkEvent} disabled={!selectedEventId || linkingEvent}>
              {linkingEvent ? 'Linking...' : 'Link Wedding Event'}
            </Button>
          </div>
        ) : (
          <Link
            href="/dashboard/events/new"
            className="inline-flex min-h-[36px] items-center rounded-xl bg-maroon-800 px-4 text-xs font-semibold text-white"
          >
            Create Wedding Event
          </Link>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-5" data-testid="std-share-households-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Guests, Households &amp; Personalized Save the Date Links
          </h2>
          <p className="mt-0.5 text-xs text-ink-600">
            Uses your wedding event&apos;s shared guest list from the Guests module. Add, edit, import, or remove households once in Guests and share across both invitations.
          </p>
        </div>

        <Link
          href={guestsReturnHref}
          onClick={() => record.eventId && setActiveEventId(record.eventId)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
        >
          <Users className="h-3.5 w-3.5" /> Manage Guests
        </Link>
      </div>

      {isLoading ? (
        <p className="text-xs text-ink-500">Loading event households...</p>
      ) : allHouseholds.length === 0 ? (
        <div
          data-testid="std-share-empty-guests"
          className="rounded-2xl border border-dashed border-gold-300 bg-ivory-50/70 p-6 text-center space-y-3"
        >
          <Users className="mx-auto h-7 w-7 text-gold-700" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-maroon-900">
              No guests or households added for this wedding yet
            </p>
            <p className="mx-auto max-w-md text-xs text-ink-600">
              Add households and guest members in the Guests module first, then return directly here to copy or WhatsApp personalized links.
            </p>
          </div>
          <Link
            href={guestsReturnHref}
            onClick={() => record.eventId && setActiveEventId(record.eventId)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-maroon-800 px-4 text-xs font-semibold text-white hover:bg-maroon-700"
          >
            <Users className="h-3.5 w-3.5" /> Go to Guests Module
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Household selector */}
          <div className="space-y-3 lg:col-span-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input
                type="search"
                aria-label="Search households"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search households..."
                style={{ paddingLeft: '2.25rem' }}
                className="h-9 w-full rounded-xl border border-ivory-300 bg-ivory-50 pr-3 text-xs"
              />
            </div>

            {households.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ivory-300 p-5 text-center text-xs text-ink-600">
                No households match &ldquo;{search.trim()}&rdquo;.
              </div>
            ) : (
              <div className="max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
                {households.map((hh) => {
                  const selected = activeHousehold?.id === hh.id;
                  const statusMeta = hh.earlyRsvp
                    ? STATUS_BADGE_MAP[hh.earlyRsvp.responseStatus]
                    : null;
                  return (
                    <button
                      key={hh.id}
                      type="button"
                      onClick={() => setSelectedHouseholdId(hh.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        selected
                          ? 'border-maroon-800 bg-maroon-800 text-white'
                          : 'border-ivory-200 bg-ivory-50/70 text-ink-900 hover:bg-ivory-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{hh.householdName}</p>
                        <p
                          className={`truncate text-[10.5px] ${
                            selected ? 'text-ivory-200' : 'text-ink-500'
                          }`}
                        >
                          {hh.guestGroup}
                          {hh.membersCount > 0 ? ` • ${hh.membersCount} guests` : ''}
                        </p>
                      </div>
                      <Badge variant={statusMeta ? statusMeta.variant : 'gold'}>
                        {statusMeta ? statusMeta.label : 'Awaiting'}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Personalized Share Panel */}
          <div className="rounded-2xl border border-ivory-200 bg-ivory-50/60 p-5 lg:col-span-7">
            {!activeHousehold ? (
              <p className="text-xs text-ink-500">
                Select a household to generate a personalized Save the Date invitation link.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-maroon-900">
                      {activeHousehold.householdName}
                    </h3>
                    <p className="text-xs text-ink-600">
                      {[activeHousehold.familySide, activeHousehold.guestGroup, activeHousehold.phone]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                    {activeHousehold.members.length > 0 && (
                      <p className="mt-1 text-[11px] text-ink-500">
                        Guests: {activeHousehold.members.map((m) => m.fullName).join(', ')}
                      </p>
                    )}
                  </div>
                  {activeHousehold.earlyRsvp && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-right text-[11px] text-emerald-900">
                      <p className="font-semibold">
                        {activeHousehold.earlyRsvp.responseStatus === 'PLANNING_TO_ATTEND'
                          ? `Planning (${activeHousehold.earlyRsvp.adultsCount}A, ${activeHousehold.earlyRsvp.childrenCount}C)`
                          : activeHousehold.earlyRsvp.responseStatus === 'TENTATIVE'
                            ? `Tentative (${activeHousehold.earlyRsvp.adultsCount}A, ${activeHousehold.earlyRsvp.childrenCount}C)`
                            : 'Unable to Attend'}
                      </p>
                      {activeHousehold.earlyRsvp.guestMessage && (
                        <p className="italic opacity-80">
                          &ldquo;{activeHousehold.earlyRsvp.guestMessage}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {activeHousehold.shareUrl ? (
                  <div className="space-y-3 rounded-xl border border-gold-300 bg-white p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                      Personalized Save the Date Link
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        readOnly
                        aria-label="Personalized Save the Date Link"
                        value={activeHousehold.shareUrl}
                        className="min-h-[38px] flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 font-mono text-xs"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopyPersonal(activeHousehold.id, activeHousehold.shareUrl!)
                        }
                      >
                        {copiedId === activeHousehold.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === activeHousehold.id ? 'Copied!' : 'Copy Link'}
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {activeHousehold.whatsappUrl && (
                        <a
                          href={activeHousehold.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <MessageCircle className="h-4 w-4" /> Share on WhatsApp
                        </a>
                      )}
                      <a
                        href={activeHousehold.shareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-ivory-300 px-3 py-2 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open Personalized Card
                      </a>
                      {qrDataUrl && (
                        <img
                          src={qrDataUrl}
                          alt={`QR code for ${activeHousehold.householdName}`}
                          className="ml-auto h-14 w-14 rounded-lg border border-ivory-200 p-0.5"
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-ivory-300 bg-white p-3 text-xs text-ink-600">
                    Publish your Save the Date card above to generate personalized share links &amp; WhatsApp messages for <strong>{activeHousehold.householdName}</strong>.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
