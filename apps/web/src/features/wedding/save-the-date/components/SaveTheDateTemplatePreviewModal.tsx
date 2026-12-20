'use client';

import React, { useEffect, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui';
import type { SaveTheDateTemplateItem } from '../types';
import {
  SaveTheDateRenderer,
  type SaveTheDateRenderData,
} from './SaveTheDateRenderer';

interface SaveTheDateTemplatePreviewModalProps {
  template: SaveTheDateTemplateItem | null;
  renderData: SaveTheDateRenderData;
  onClose: () => void;
  onCustomize: (template: SaveTheDateTemplateItem) => void;
}

export function SaveTheDateTemplatePreviewModal({
  template,
  renderData,
  onClose,
  onCustomize,
}: SaveTheDateTemplatePreviewModalProps) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState(0.92);
  const [fullscreen, setFullscreen] = useState(false);

  // Keyboard Escape dismiss + background scroll lock while open
  useEffect(() => {
    if (!template) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (fullscreen) {
          setFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [template, fullscreen, onClose]);

  if (!template) return null;

  const effectiveScale = device === 'mobile' ? Math.min(zoom, 0.78) : fullscreen ? Math.min(zoom + 0.14, 1.25) : zoom;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="std-preview-modal-title"
      data-testid="std-template-preview-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`flex flex-col overflow-hidden bg-white shadow-2xl transition-all duration-200 ${
          fullscreen
            ? 'h-full w-full rounded-none'
            : 'max-h-[92vh] w-full max-w-5xl rounded-3xl'
        }`}
      >
        {/* Header Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-200 px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-700">
              {template.templateCategory}
              {template.designStyle ? ` · ${template.designStyle}` : ''}
            </p>
            <h2
              id="std-preview-modal-title"
              className="truncate font-serif text-xl font-semibold text-maroon-900 sm:text-2xl"
            >
              {template.templateName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-ivory-300 bg-ivory-50 p-0.5">
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                aria-pressed={device === 'desktop'}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  device === 'desktop' ? 'bg-maroon-800 text-white shadow-sm' : 'text-ink-700'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                aria-pressed={device === 'mobile'}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  device === 'mobile' ? 'bg-maroon-800 text-white shadow-sm' : 'text-ink-700'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </button>
            </div>

            <div className="hidden items-center gap-1 rounded-lg border border-ivory-300 bg-white px-1.5 py-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                aria-label="Zoom out preview"
                className="rounded p-1 text-ink-700 hover:bg-ivory-100"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[40px] text-center text-xs font-medium text-ink-700">
                {Math.round(effectiveScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
                aria-label="Zoom in preview"
                className="rounded p-1 text-ink-700 hover:bg-ivory-100"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              aria-label={fullscreen ? 'Exit fullscreen preview' : 'Enter fullscreen preview'}
              className="rounded-lg border border-ivory-300 p-2 text-ink-700 hover:bg-ivory-100"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg border border-ivory-300 p-2 text-ink-700 hover:bg-ivory-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 overflow-auto lg:grid-cols-12">
          {/* Preview Stage */}
          <div className="flex items-center justify-center overflow-auto bg-[#EFEAE2]/80 p-5 sm:p-8 lg:col-span-8">
            {device === 'mobile' ? (
              <div className="std-fade-in rounded-[2.2rem] border-[8px] border-[#221A1D] bg-[#221A1D] p-2 shadow-2xl">
                <div className="mx-auto mb-1.5 h-1.5 w-16 rounded-full bg-white/20" />
                <div className="overflow-hidden rounded-[1.5rem] bg-white">
                  <SaveTheDateRenderer
                    data={renderData}
                    config={template.templateConfig}
                    scale={effectiveScale}
                    interactiveAudio={false}
                  />
                </div>
              </div>
            ) : (
              <div className="std-fade-in overflow-hidden rounded-xl shadow-2xl ring-1 ring-black/5">
                <SaveTheDateRenderer
                  data={renderData}
                  config={template.templateConfig}
                  scale={effectiveScale}
                  interactiveAudio={false}
                />
              </div>
            )}
          </div>

          {/* Info & Actions Sidebar */}
          <div className="flex flex-col justify-between gap-5 border-t border-ivory-200 p-5 lg:col-span-4 lg:border-l lg:border-t-0">
            <div className="space-y-4">
              {template.description && (
                <p className="text-sm leading-relaxed text-ink-700">{template.description}</p>
              )}

              <div className="flex items-center gap-2">
                <span
                  className="h-6 w-6 rounded-full border border-black/15"
                  style={{ backgroundColor: template.backgroundSwatch }}
                  title="Background swatch"
                />
                <span
                  className="h-6 w-6 rounded-full border border-black/15"
                  style={{ backgroundColor: template.accentSwatch }}
                  title="Accent swatch"
                />
                {template.primaryColour && (
                  <span className="ml-1 text-xs font-medium text-ink-600">
                    {template.primaryColour}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {template.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-ivory-300 bg-ivory-50 px-2.5 py-0.5 text-[11px] font-medium text-ink-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3.5 text-xs text-ink-600">
                <p className="font-semibold text-maroon-900">100% Live Editable</p>
                <p className="mt-1 leading-relaxed">
                  Preview shows your entered couple details. Customize fonts, colours, borders, florals, photos, and layouts inside the Utsavly Save the Date Studio.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                className="w-full"
                onClick={() => {
                  onCustomize(template);
                  onClose();
                }}
              >
                <Sparkles className="h-4 w-4" /> Customize This Design
              </Button>
              <Button variant="outline" className="w-full" onClick={onClose}>
                Back to Catalogue
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
