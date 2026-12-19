'use client';

import React, { useRef, useState } from 'react';
import { formatSaveTheDateParts, type SaveTheDateCustomizationConfig } from '@utsavly/shared';
import { Check, Copy, Download, FileDown, MessageCircle, Monitor, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui';
import { exportSaveTheDateAsPdf, exportSaveTheDateAsPng } from '../utils/exportCard';
import { SaveTheDateRenderer, type SaveTheDateRenderData } from './SaveTheDateRenderer';

interface SaveTheDatePreviewProps {
  data: SaveTheDateRenderData;
  config: SaveTheDateCustomizationConfig;
  shareUrl?: string | null;
  showShareActions?: boolean;
  fileNameBase?: string;
}

export function SaveTheDatePreview({
  data,
  config,
  shareUrl,
  showShareActions = true,
  fileNameBase = 'save-the-date',
}: SaveTheDatePreviewProps) {
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const coupleTitle = [data.groomName?.trim(), data.brideName?.trim()].filter(Boolean).join(' & ') || 'Our Wedding';
  const dateParts = formatSaveTheDateParts(data.weddingDate);
  const whatsappText = [
    `Save the Date! ${coupleTitle} are getting married.`,
    dateParts ? `Date: ${dateParts.fullDisplay}` : null,
    data.venueName ? `Venue: ${[data.venueName, data.city].filter(Boolean).join(', ')}` : null,
    shareUrl ? `View card: ${shareUrl}` : null,
  ]
    .filter(Boolean)
    .join('\n');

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

  const handleExport = async (kind: 'png' | 'pdf') => {
    if (!exportRef.current) return;
    setExportError(null);
    setExporting(kind);
    try {
      if (kind === 'png') {
        await exportSaveTheDateAsPng(exportRef.current, `${fileNameBase}.png`);
      } else {
        await exportSaveTheDateAsPdf(exportRef.current, `${fileNameBase}.pdf`);
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export card');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('png')}
            disabled={exporting !== null}
          >
            <Download className="h-4 w-4" />
            {exporting === 'png' ? 'Rendering PNG...' : 'Download PNG'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('pdf')}
            disabled={exporting !== null}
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

      <div className="flex justify-center overflow-auto rounded-2xl border border-ivory-300 bg-[#EFEAE2]/70 p-6 sm:p-8">
        {device === 'mobile' ? (
          <div className="rounded-[2.2rem] border-[8px] border-[#221A1D] bg-[#221A1D] p-2 shadow-2xl">
            <div className="mx-auto mb-1.5 h-1.5 w-16 rounded-full bg-white/20" />
            <div className="overflow-hidden rounded-[1.5rem] bg-white">
              <SaveTheDateRenderer
                data={data}
                config={config}
                scale={0.78}
                interactiveAudio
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
            />
          </div>
        )}
      </div>

      {/* Off-screen unscaled card node used strictly for crisp 3x PNG/PDF export */}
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
        />
      </div>

      {showShareActions && shareUrl && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ivory-300 bg-white p-4">
          <div className="min-w-[200px] flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
              Public Save the Date Link
            </p>
            <p className="mt-0.5 truncate text-sm font-medium text-maroon-900">{shareUrl}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy Link'}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1C8E4E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#177840]"
          >
            <MessageCircle className="h-4 w-4" /> Share on WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
