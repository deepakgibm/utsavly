'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { formatSaveTheDateParts } from '@utsavly/shared';
import { Check, Copy, Download, FileDown, MessageCircle } from 'lucide-react';
import { SaveTheDateRenderer } from '@/features/wedding/save-the-date/components/SaveTheDateRenderer';
import type { PublicSaveTheDatePayload } from '@/features/wedding/save-the-date/types';
import {
  exportSaveTheDateAsPdf,
  exportSaveTheDateAsPng,
} from '@/features/wedding/save-the-date/utils/exportCard';

export function PublicSaveTheDateClient({ card }: { card: PublicSaveTheDatePayload }) {
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);

  const coupleTitle =
    [card.groomName, card.brideName].filter(Boolean).join(' & ') || 'Save the Date';
  const dateParts = formatSaveTheDateParts(card.weddingDate);
  const shareUrl =
    card.publishedUrl ||
    (typeof window !== 'undefined' ? window.location.href : '');

  const whatsappText = [
    `Save the Date! ${coupleTitle} are getting married.`,
    dateParts ? `Date: ${dateParts.fullDisplay}` : null,
    card.venueName ? `Venue: ${[card.venueName, card.city].filter(Boolean).join(', ')}` : null,
    shareUrl ? `View card: ${shareUrl}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const fileBase =
    [card.groomName, card.brideName]
      .filter(Boolean)
      .join('-')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-') || 'save-the-date';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleExport = async (kind: 'png' | 'pdf') => {
    if (!exportRef.current) return;
    setExporting(kind);
    try {
      if (kind === 'png') {
        await exportSaveTheDateAsPng(exportRef.current, `${fileBase}-save-the-date.png`);
      } else {
        await exportSaveTheDateAsPdf(exportRef.current, `${fileBase}-save-the-date.pdf`);
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center bg-[#F4EFE8] px-4 py-10"
    >
      <div className="std-fade-in flex flex-col items-center gap-6">
        {/* Mobile-friendly responsive display */}
        <div className="hidden sm:block overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/5">
          <SaveTheDateRenderer
            data={card}
            config={card.customizationConfig}
            scale={1}
            interactiveAudio
          />
        </div>
        <div className="block sm:hidden overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/5">
          <SaveTheDateRenderer
            data={card}
            config={card.customizationConfig}
            scale={0.82}
            interactiveAudio
          />
        </div>

        {/* Off-screen unscaled card for crisp 3x export */}
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-9999px',
            top: 0,
            pointerEvents: 'none',
          }}
        >
          <SaveTheDateRenderer
            data={card}
            config={card.customizationConfig}
            cardRef={exportRef}
            scale={1}
            interactiveAudio={false}
          />
        </div>

        {/* Guest sharing & download bar (NO RSVP!) */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1C8E4E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#177840]"
          >
            <MessageCircle className="h-4 w-4" /> Share on WhatsApp
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-xs font-semibold text-maroon-900 shadow-sm hover:bg-ivory-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Link Copied' : 'Copy Link'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('png')}
            disabled={exporting !== null}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-xs font-semibold text-maroon-900 shadow-sm hover:bg-ivory-50 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {exporting === 'png' ? 'Saving...' : 'Download PNG'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={exporting !== null}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-4 py-2 text-xs font-semibold text-maroon-900 shadow-sm hover:bg-ivory-50 disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            {exporting === 'pdf' ? 'Saving...' : 'Download PDF'}
          </button>
        </div>

        <p className="text-xs text-ink-500">
          Powered by{' '}
          <Link href="/" className="font-semibold text-maroon-800 hover:underline">
            Hamara Utsav
          </Link>
        </p>
      </div>
    </main>
  );
}
