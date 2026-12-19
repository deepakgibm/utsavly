'use client';

import React, { useState } from 'react';
import type { SaveTheDateCustomizationConfig } from '@utsavly/shared';
import { Monitor, Smartphone, Grid3X3, ZoomIn, ZoomOut } from 'lucide-react';
import { SaveTheDateRenderer, type SaveTheDateRenderData } from './SaveTheDateRenderer';

interface SaveTheDateCanvasProps {
  data: SaveTheDateRenderData;
  config: SaveTheDateCustomizationConfig;
  cardRef?: React.RefObject<HTMLDivElement | null>;
}

export function SaveTheDateCanvas({ data, config, cardRef }: SaveTheDateCanvasProps) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState(0.88);
  const [showGuides, setShowGuides] = useState(false);

  const effectiveScale = device === 'mobile' ? Math.min(zoom, 0.72) : zoom;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-ivory-300 bg-[#EFEAE2]/70">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-300 bg-white/90 px-4 py-2.5 rounded-t-2xl">
        <div className="inline-flex rounded-lg border border-ivory-300 bg-ivory-50 p-0.5">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            aria-pressed={device === 'desktop'}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              device === 'desktop'
                ? 'bg-maroon-800 text-white shadow-sm'
                : 'text-ink-700 hover:text-maroon-900'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            aria-pressed={device === 'mobile'}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              device === 'mobile'
                ? 'bg-maroon-800 text-white shadow-sm'
                : 'text-ink-700 hover:text-maroon-900'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Mobile
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuides((g) => !g)}
            aria-pressed={showGuides}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              showGuides
                ? 'border-blue-500 bg-blue-50 text-blue-800'
                : 'border-ivory-300 bg-white text-ink-700 hover:bg-ivory-50'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" /> Guides
          </button>
          <div className="flex items-center gap-1 rounded-lg border border-ivory-300 bg-white px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="rounded p-1 text-ink-700 hover:bg-ivory-100"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[40px] text-center text-xs font-medium text-ink-700">
              {Math.round(effectiveScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="rounded p-1 text-ink-700 hover:bg-ivory-100"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div className="flex flex-1 items-center justify-center overflow-auto p-6 sm:p-8">
        {device === 'mobile' ? (
          <div className="rounded-[2.2rem] border-[8px] border-[#221A1D] bg-[#221A1D] p-2 shadow-2xl">
            <div className="mx-auto mb-1.5 h-1.5 w-16 rounded-full bg-white/20" />
            <div className="overflow-hidden rounded-[1.5rem] bg-white">
              <SaveTheDateRenderer
                data={data}
                config={config}
                cardRef={cardRef}
                scale={effectiveScale}
                showSafeGuides={showGuides}
              />
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl shadow-2xl ring-1 ring-black/5">
            <SaveTheDateRenderer
              data={data}
              config={config}
              cardRef={cardRef}
              scale={effectiveScale}
              showSafeGuides={showGuides}
            />
          </div>
        )}
      </div>
    </div>
  );
}
