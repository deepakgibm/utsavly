'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, Link2, Mail, MessageCircle, QrCode, Share2, Smartphone } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { getConfiguredAppOrigin } from '@/lib/app-url';

interface SharePayload {
  householdId: string;
  householdName: string;
  eventSlug?: string;
  inviteSlug?: string;
  eventUrl?: string;
  inviteUrl: string;
  whatsappMessage: string;
  whatsappUrl: string;
  smsUrl: string;
  mailtoUrl: string;
  qrCodeDataUrl: string;
  whatsappCapability: { provider: string; configured: boolean; mode: string };
  invitationStatus: string;
}

export default function SharingPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedEventUrl, setCopiedEventUrl] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const { data: householdRes, refetch: refetchHouseholds } = useQuery({
    queryKey: ['sharing-households', activeEventId],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: string;
          householdName: string;
          invitationStatus: string;
          isRevoked: boolean;
        }>;
      }>(`/events/${activeEventId}/households?limit=100`),
    enabled: Boolean(activeEventId),
  });

  const households = householdRes?.items || [];
  const activeHouseholdId = selectedId || households[0]?.id || null;

  const { data: shareData, error: shareError, refetch: refetchShare } = useQuery({
    queryKey: ['household-share', activeEventId, activeHouseholdId],
    queryFn: () =>
      apiFetch<SharePayload>(
        `/events/${activeEventId}/households/${activeHouseholdId}/share`,
      ),
    enabled: Boolean(activeEventId && activeHouseholdId),
    retry: false,
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : getConfiguredAppOrigin();
  const eventSlug = shareData?.eventSlug || activeEvent?.slug;
  const publicEventUrl = shareData?.eventUrl || (eventSlug ? `${originUrl}/${eventSlug}` : '');

  const handleCopyEventLink = async () => {
    if (!publicEventUrl) return;
    await navigator.clipboard.writeText(publicEventUrl);
    setCopiedEventUrl(true);
    setTimeout(() => setCopiedEventUrl(false), 2000);
  };

  const handleCopy = async () => {
    if (!shareData) return;
    await navigator.clipboard.writeText(shareData.inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    // Notice: copying link intentionally does NOT mark invitation as SENT
  };

  const handleNativeShare = async () => {
    if (!shareData || !navigator.share) return;
    await navigator.share({
      title: activeEvent?.title || 'Hamara Utsav Invitation',
      text: shareData.whatsappMessage,
      url: shareData.inviteUrl,
    });
  };

  const handleMarkSent = async (channel: 'WHATSAPP' | 'EMAIL' | 'SMS') => {
    if (!activeHouseholdId) return;
    await apiFetch(`/events/${activeEventId}/households/${activeHouseholdId}/mark-sent`, {
      method: 'POST',
      body: JSON.stringify({ channel }),
    });
    setStatusMsg(`Recorded ${channel} dispatch confirmation.`);
    await Promise.all([refetchHouseholds(), refetchShare()]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-maroon-900">
          Invitations &amp; Sharing
        </h1>
        <p className="mt-1 text-sm text-ink-700">
          Share personalized household links via WhatsApp, SMS, Email, or printable QR codes. Copying a link never falsely marks an invitation as delivered.
        </p>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {statusMsg}
        </div>
      )}

      {publicEventUrl && (
        <Card className="border-gold-400/70 bg-ivory-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
                <Link2 className="h-3.5 w-3.5" /> Personalized Event Invitation Link
              </div>
              <p className="mt-1 text-sm text-ink-700">
                Share this clean branded link with guests — anyone opening it can view the invitation and submit their RSVP directly.
              </p>
            </div>
            <Link
              href="/dashboard/settings"
              className="text-xs font-semibold text-maroon-800 underline hover:opacity-80"
            >
              Customize Link Name
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              readOnly
              aria-label="Branded event invitation link"
              value={publicEventUrl}
              className="min-h-[42px] flex-1 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-mono"
            />
            <Button variant="outline" size="sm" onClick={handleCopyEventLink}>
              {copiedEventUrl ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedEventUrl ? 'Copied' : 'Copy Link'}
            </Button>
            <a
              href={publicEventUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-maroon-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-maroon-700"
            >
              Open <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-4 lg:col-span-5">
          <h2 className="font-serif text-xl font-semibold text-maroon-900 px-2">
            Select Household
          </h2>
          <div className="mt-3 max-h-[520px] space-y-1.5 overflow-y-auto">
            {households.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setSelectedId(h.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                  activeHouseholdId === h.id
                    ? 'bg-maroon-800 text-white'
                    : 'hover:bg-ivory-100 text-ink-900'
                }`}
              >
                <span className="font-medium">{h.householdName}</span>
                <Badge variant={h.isRevoked ? 'danger' : 'gold'}>
                  {h.isRevoked ? 'Revoked' : h.invitationStatus}
                </Badge>
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-7">
          {shareError ? (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              {shareError instanceof Error ? shareError.message : 'Unable to load share link'}
            </div>
          ) : !shareData ? (
            <p className="text-sm text-ink-500">Select a household to view sharing options.</p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                    {shareData.householdName}
                  </h2>
                  <p className="text-xs text-ink-500">
                    Status: {shareData.invitationStatus} • WhatsApp mode:{' '}
                    {shareData.whatsappCapability.configured
                      ? 'Cloud API'
                      : 'Prefilled WhatsApp Web/App Link'}
                  </p>
                </div>
                <a
                  href={shareData.inviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 underline"
                >
                  Open Guest Page <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  readOnly
                  aria-label="Personal invitation link"
                  value={shareData.inviteUrl}
                  className="min-h-[42px] flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs font-mono"
                />
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy Link'}
                </Button>
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <Button variant="outline" size="sm" onClick={handleNativeShare}>
                    <Share2 className="h-4 w-4" /> Native Share
                  </Button>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                  Prefilled WhatsApp Message
                </p>
                <pre className="mt-1.5 whitespace-pre-wrap rounded-xl border border-ivory-200 bg-ivory-50 p-3.5 text-xs leading-relaxed text-ink-800">
                  {shareData.whatsappMessage}
                </pre>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={shareData.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <MessageCircle className="h-4 w-4" /> Open WhatsApp
                </a>
                <a
                  href={shareData.smsUrl}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
                >
                  <Smartphone className="h-4 w-4" /> Send SMS
                </a>
                <a
                  href={shareData.mailtoUrl}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
                >
                  <Mail className="h-4 w-4" /> Email App
                </a>
                <Button size="sm" variant="secondary" onClick={() => handleMarkSent('WHATSAPP')}>
                  Confirm Sent
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-5 border-t border-ivory-200 pt-5">
                <img
                  src={shareData.qrCodeDataUrl}
                  alt={`QR code for ${shareData.householdName}`}
                  width={140}
                  height={140}
                  className="rounded-xl border border-ivory-300 bg-ivory-50 p-1.5"
                />
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 font-serif text-xl font-semibold text-maroon-900">
                    <QrCode className="h-5 w-5 text-gold-600" /> Household QR Code
                  </div>
                  <p className="max-w-xs text-xs text-ink-600">
                    Include this QR code on printed stationery inserts or WhatsApp image cards for instant RSVP access.
                  </p>
                  <a
                    href={shareData.qrCodeDataUrl}
                    download={`${shareData.householdName.replace(/\s+/g, '-').toLowerCase()}-qr.png`}
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-ivory-300 px-3.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
                  >
                    Download QR PNG
                  </a>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
