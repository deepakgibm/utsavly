'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
  formatSaveTheDateParts,
  resolveOrderedCoupleNames,
  resolveSaveTheDateDimensions,
  type SaveTheDateCustomizationConfig,
} from '@utsavly/shared';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  Globe,
  Lock,
  MessageCircle,
  Monitor,
  Pencil,
  Save,
  Smartphone,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui';
import type { PublicSaveTheDatePayload } from '../types';
import {
  exportSaveTheDateAsJpeg,
  exportSaveTheDateAsPdf,
  exportSaveTheDateAsPng,
} from '../utils/exportCard';
import { SaveTheDateGuestPresentation } from './SaveTheDateGuestPresentation';
import { SaveTheDateRenderer, type SaveTheDateRenderData } from './SaveTheDateRenderer';

interface SaveTheDatePreviewProps {
  data: SaveTheDateRenderData;
  config: SaveTheDateCustomizationConfig;
  shareUrl?: string | null;
  isSaved?: boolean;
  isPublished?: boolean;
  showShareActions?: boolean;
  fileNameBase?: string;
  /** Subscription entitlement check for downloading PNG/JPEG/PDF */
  canDownload?: boolean;
  downloadLockedReason?: string | null;
  guestPreviewCard?: PublicSaveTheDatePayload | null;
  onEditDesign?: () => void;
  editDesignHref?: string;
  onSaveDraft?: () => Promise<void> | void;
  onPublish?: () => Promise<void> | void;
  saving?: boolean;
  publishing?: boolean;
}

export function SaveTheDatePreview({
  data,
  config,
  shareUrl,
  isSaved = false,
  isPublished = false,
  showShareActions = true,
  fileNameBase = 'save-the-date',
  canDownload = true,
  downloadLockedReason,
  guestPreviewCard,
  onEditDesign,
  editDesignHref,
  onSaveDraft,
  onPublish,
  saving = false,
  publishing = false,
}: SaveTheDatePreviewProps) {
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [guestPreviewOpen, setGuestPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'jpeg' | 'pdf' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);

  const dims = resolveSaveTheDateDimensions(config.layout);
  const ordered = resolveOrderedCoupleNames({
    brideName: data.brideName,
    groomName: data.groomName,
    hostSide: data.hostSide,
    coupleNameOrder: data.coupleNameOrder,
  });
  const coupleTitle =
    data.groomName?.trim() || data.brideName?.trim() ? ordered.combined : 'Our Wedding';
  const dateParts = formatSaveTheDateParts(data.weddingDate);
  const whatsappText = [
    `Save the Date! ${coupleTitle} are getting married.`,
    dateParts ? `Date: ${dateParts.fullDisplay}` : null,
    data.venueName ? `Venue: ${[data.venueName, data.city].filter(Boolean).join(', ')}` : null,
    shareUrl ? `View invitation: ${shareUrl}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const resolvedGuestCard: PublicSaveTheDatePayload = useMemo(
    () =>
      guestPreviewCard || {
        id: 'preview',
        slug: null,
        groomName: data.groomName ?? null,
        brideName: data.brideName ?? null,
        hostSide: data.hostSide ?? 'BOTH_FAMILIES',
        coupleNameOrder: data.coupleNameOrder ?? 'BRIDE_FIRST',
        orderedCoupleNames: ordered,
        introMessage: data.introMessage ?? null,
        weddingDate: data.weddingDate ?? null,
        weddingTime: data.weddingTime ?? null,
        showTime: data.showTime ?? true,
        venueName: data.venueName ?? null,
        venueAddress: data.venueAddress ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        pinCode: data.pinCode ?? null,
        message: data.message ?? null,
        familyNames: data.familyNames ?? null,
        contactDetails: data.contactDetails ?? null,
        backgroundMusicUrl: data.backgroundMusicUrl ?? null,
        rsvpEnabled: false,
        rsvpConfig: { ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG },
        showFormalInviteLink: false,
        formalInvitation: null,
        household: null,
        earlyRsvp: null,
        selectedTemplateSlug: 'preview',
        selectedTemplateName: 'Preview',
        customizationConfig: config,
        publishedUrl: shareUrl || null,
        publishedAt: null,
      },
    [guestPreviewCard, data, ordered, config, shareUrl],
  );

  useEffect(() => {
    let cancelled = false;
    if (!isPublished || !shareUrl) {
      setQrPreviewUrl(null);
      return;
    }
    import('qrcode')
      .then((QRCode) => QRCode.toDataURL(shareUrl, { width: 160, margin: 1 }))
      .then((url) => {
        if (!cancelled) setQrPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrPreviewUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isPublished, shareUrl]);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadsAllowed = Boolean(isSaved && canDownload);

  const handleExport = async (kind: 'png' | 'jpeg' | 'pdf') => {
    if (!exportRef.current || !downloadsAllowed) return;
    setExportError(null);
    setExporting(kind);
    try {
      if (kind === 'png') {
        await exportSaveTheDateAsPng(exportRef.current, `${fileNameBase}.png`, dims.exportWidth);
      } else if (kind === 'jpeg') {
        await exportSaveTheDateAsJpeg(exportRef.current, `${fileNameBase}.jpg`, dims.exportWidth);
      } else {
        await exportSaveTheDateAsPdf(exportRef.current, `${fileNameBase}.pdf`, dims.exportWidth);
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export card');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Organizer Action & Viewport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-ivory-300 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                device === 'desktop' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-ivory-100'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" /> Desktop View
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                device === 'mobile' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-ivory-100'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Mobile View
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setGuestPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" /> Preview as Guest
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editDesignHref && (
            <Link
              href={editDesignHref}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Design
            </Link>
          )}
          {onEditDesign && (
            <Button variant="outline" size="sm" onClick={onEditDesign}>
              <Pencil className="h-3.5 w-3.5" /> Edit Design
            </Button>
          )}
          {onSaveDraft && (
            <Button variant="outline" size="sm" onClick={() => onSaveDraft()} disabled={saving}>
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Draft'}
            </Button>
          )}
          {onPublish && !isPublished && (
            <Button size="sm" onClick={() => onPublish()} disabled={publishing}>
              <Globe className="h-3.5 w-3.5" />
              {publishing ? 'Publishing...' : 'Publish Invitation'}
            </Button>
          )}
        </div>
      </div>

      {/* Organizer Downloads Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-maroon-900">Organizer Print &amp; Image Downloads</p>
          {!isSaved ? (
            <p className="text-[11px] text-ink-500">
              Save your Save the Date draft to unlock PNG, JPEG, and PDF downloads.
            </p>
          ) : !canDownload ? (
            <p className="inline-flex items-center gap-1 text-[11px] text-amber-800">
              <Lock className="h-3 w-3" />{' '}
              {downloadLockedReason || 'Upgrade your subscription plan to download premium templates.'}{' '}
              <Link href="/pricing" className="font-semibold underline">
                View Plans
              </Link>
            </p>
          ) : (
            <p className="text-[11px] text-ink-500">
              High-resolution {dims.exportWidth} × {dims.exportHeight}px exports for WhatsApp or print.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('png')}
            disabled={!downloadsAllowed || exporting !== null}
          >
            <Download className="h-4 w-4" />
            {exporting === 'png' ? 'Rendering PNG...' : 'Download PNG'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('jpeg')}
            disabled={!downloadsAllowed || exporting !== null}
          >
            <Download className="h-4 w-4" />
            {exporting === 'jpeg' ? 'Rendering JPEG...' : 'Download JPEG'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('pdf')}
            disabled={!downloadsAllowed || exporting !== null}
          >
            <FileDown className="h-4 w-4" />
            {exporting === 'pdf' ? 'Rendering PDF...' : 'Download PDF'}
          </Button>
        </div>
      </div>

      {exportError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {exportError}
        </div>
      )}

      {/* Invitation Preview Canvas */}
      <div className="flex justify-center overflow-auto rounded-2xl border border-ivory-300 bg-[#EFEAE2]/70 p-6 sm:p-8">
        {device === 'mobile' ? (
          <div className="rounded-[2.2rem] border-[8px] border-[#221A1D] bg-[#221A1D] p-2 shadow-2xl">
            <div className="mx-auto mb-1.5 h-1.5 w-16 rounded-full bg-white/20" />
            <div className="overflow-hidden rounded-[1.5rem] bg-white">
              <SaveTheDateRenderer
                data={data}
                config={config}
                scale={dims.isLandscape ? 0.52 : 0.78}
                interactiveAudio
                qrUrl={shareUrl}
              />
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl shadow-2xl ring-1 ring-black/5">
            <SaveTheDateRenderer
              data={data}
              config={config}
              scale={1}
              interactiveAudio
              qrUrl={shareUrl}
            />
          </div>
        )}
      </div>

      {/* Off-screen unscaled card node used strictly for crisp PNG/JPEG/PDF export */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          pointerEvents: 'none',
          opacity: 1,
        }}
      >
        <SaveTheDateRenderer
          data={data}
          config={config}
          cardRef={exportRef}
          scale={1}
          interactiveAudio={false}
          qrUrl={shareUrl}
        />
      </div>

      {/* Organizer Sharing Panel (strictly visible only when Published) */}
      {showShareActions && isPublished && shareUrl ? (
        <div
          data-testid="std-organizer-share-panel"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold-300 bg-white p-4 shadow-sm"
        >
          {qrPreviewUrl && (
            <img
              src={qrPreviewUrl}
              alt="Save the Date QR Code"
              className="h-14 w-14 shrink-0 rounded-lg border border-ivory-200 p-0.5"
            />
          )}
          <div className="min-w-[200px] flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
              Shareable Guest Save the Date Link
            </p>
            <p className="mt-0.5 truncate font-mono text-xs font-medium text-maroon-900">
              {shareUrl}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Link Copied!' : 'Copy Invitation Link'}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1C8E4E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#177840]"
          >
            <MessageCircle className="h-4 w-4" /> Share on WhatsApp
          </a>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-ivory-300 px-3 py-2 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open Guest View
          </a>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-ivory-400 bg-ivory-50/70 p-4">
          <p className="text-xs text-ink-600">
            Publish your Save the Date invitation to generate the guest link and unlock Copy Link &amp; Share on WhatsApp.
          </p>
          {onPublish && (
            <Button size="sm" onClick={() => onPublish()} disabled={publishing}>
              <Globe className="h-3.5 w-3.5" />
              {publishing ? 'Publishing...' : 'Publish Invitation'}
            </Button>
          )}
        </div>
      )}

      {/* Guest Preview Mode Modal (renders exact guest experience without organizer controls) */}
      {guestPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Guest Preview Mode"
          className="fixed inset-0 z-50 flex flex-col bg-black/60 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between border-b border-ivory-300 bg-white px-5 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                Guest Preview Mode
              </p>
              <p className="text-xs text-ink-600">
                This is exactly how invited guests view your Save the Date (no sharing or download bars).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGuestPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-1.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
            >
              <X className="h-4 w-4" /> Exit Guest Preview
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <SaveTheDateGuestPresentation card={resolvedGuestCard} previewMode />
          </div>
        </div>
      )}
    </div>
  );
}
