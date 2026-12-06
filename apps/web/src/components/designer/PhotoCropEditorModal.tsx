'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CoverAspectPreset,
  CoverImageLayout,
  CoverImageSettings,
  DEFAULT_COVER_IMAGE_SETTINGS,
  normalizeCoverImageSettings,
  resolveCoverAspectRatio,
} from '@utsavly/shared';
import {
  Crop,
  Expand,
  Monitor,
  Move,
  RotateCw,
  RotateCcw,
  ScanFace,
  Shrink,
  Smartphone,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  InvitationRenderData,
  InvitationRenderer,
} from '@/components/themes/InvitationRenderer';
import { Button, ModalDialog } from '@/components/ui';
import { detectLocalFaceFocus } from '@/lib/face-focus';

const LAYOUT_OPTIONS: Array<{
  id: CoverImageLayout;
  label: string;
  hint: string;
}> = [
  { id: 'framed', label: 'Elegant Framed', hint: 'Double matte border' },
  { id: 'full-hero', label: 'Full-Width Hero', hint: 'Wide couple showcase' },
  { id: 'portrait-hero', label: 'Portrait Hero', hint: 'Vertical couple frame' },
  { id: 'background', label: 'Background Photo', hint: 'Full bleed with scrim' },
];

const ASPECT_OPTIONS: Array<{ id: CoverAspectPreset; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'square', label: 'Square' },
];

export function PhotoCropEditorModal({
  open,
  onClose,
  imageUrl,
  initialSettings,
  previewData,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  initialSettings: CoverImageSettings;
  previewData: InvitationRenderData | null;
  onSave: (nextSettings: CoverImageSettings) => void | Promise<void>;
}) {
  const [draft, setDraft] = useState<CoverImageSettings>(() =>
    normalizeCoverImageSettings(initialSettings, imageUrl),
  );
  const [modalPreviewMode, setModalPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isDragging, setIsDragging] = useState(false);
  const [detectingFaces, setDetectingFaces] = useState(false);
  const [detectHint, setDetectHint] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startFocalX: number;
    startFocalY: number;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(normalizeCoverImageSettings(initialSettings, imageUrl));
      setDetectHint(null);
      setIsDragging(false);
    }
  }, [open, initialSettings, imageUrl]);

  const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

  const updateDraft = (patch: Partial<CoverImageSettings>) => {
    setDraft((prev) => normalizeCoverImageSettings({ ...prev, ...patch }, imageUrl));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startFocalX: draft.focalX,
      startFocalY: draft.focalY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;

    // Dragging image right brings left edge into frame (decreases focalX); dragging down decreases focalY
    const sensitivity = 100 / Math.max(1, draft.zoom);
    const nextX = clamp(
      dragOriginRef.current.startFocalX - (dx / rect.width) * sensitivity,
      0,
      100,
    );
    const nextY = clamp(
      dragOriginRef.current.startFocalY - (dy / rect.height) * sensitivity,
      0,
      100,
    );
    updateDraft({
      focalX: Number(nextX.toFixed(1)),
      focalY: Number(nextY.toFixed(1)),
      autoDetectedFocal: false,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 5 : 2;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateDraft({ focalX: clamp(draft.focalX - step, 0, 100), autoDetectedFocal: false });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateDraft({ focalX: clamp(draft.focalX + step, 0, 100), autoDetectedFocal: false });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateDraft({ focalY: clamp(draft.focalY - step, 0, 100), autoDetectedFocal: false });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateDraft({ focalY: clamp(draft.focalY + step, 0, 100), autoDetectedFocal: false });
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      updateDraft({ zoom: clamp(Number((draft.zoom + 0.1).toFixed(2)), 1, 2.5) });
    } else if (e.key === '-') {
      e.preventDefault();
      updateDraft({ zoom: clamp(Number((draft.zoom - 0.1).toFixed(2)), 1, 2.5) });
    }
  };

  const handleAutoDetectFaces = async () => {
    setDetectingFaces(true);
    setDetectHint(null);
    try {
      const detected = await detectLocalFaceFocus(imageUrl);
      updateDraft({
        focalX: detected.focalX,
        focalY: detected.focalY,
        autoDetectedFocal: detected.autoDetectedFocal,
        detectedFaceCount: detected.detectedFaceCount,
      });
      setDetectHint(
        detected.autoDetectedFocal
          ? `Centered locally on subject (${detected.focalX}%, ${detected.focalY}%).`
          : 'Applied upper-third portrait safe framing (25% vertical). Adjust freely by dragging.',
      );
    } finally {
      setDetectingFaces(false);
    }
  };

  const handleReset = () => {
    setDetectHint(null);
    updateDraft({
      focalX: DEFAULT_COVER_IMAGE_SETTINGS.focalX,
      focalY: DEFAULT_COVER_IMAGE_SETTINGS.focalY,
      zoom: 1,
      rotation: 0,
      fitMode: 'fill',
      aspectPreset: 'auto',
      autoDetectedFocal: false,
    });
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const stageAspectRatio = resolveCoverAspectRatio(draft);
  const objectPosition = `${draft.focalX}% ${draft.focalY}%`;
  const isQuarterTurn = draft.rotation === 90 || draft.rotation === 270;
  const numericAr = (() => {
    const parts = stageAspectRatio.split('/').map((n) => Number(n.trim()));
    return parts.length === 2 && parts[0] > 0 && parts[1] > 0 ? parts[0] / parts[1] : 4 / 3;
  })();
  const rotationBoost = isQuarterTurn
    ? draft.fitMode === 'fit'
      ? Math.min(numericAr, 1 / numericAr)
      : Math.max(numericAr, 1 / numericAr)
    : 1;
  const effectiveScale = Number((draft.zoom * rotationBoost).toFixed(3));

  const liveModalPreviewData: InvitationRenderData | null = previewData
    ? {
        ...previewData,
        design: {
          ...previewData.design,
          coverImageUrl: imageUrl,
          coverImageSettings: draft,
        },
      }
    : null;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Adjust Cover Photo"
      maxWidthClass="max-w-6xl"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Interactive Drag Cropper & Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-700">
            <span className="inline-flex items-center gap-1.5 font-medium text-maroon-900">
              <Move className="h-3.5 w-3.5 text-maroon-700" />
              Drag photo or use arrow keys to position faces in safe zone
            </span>
            <span className="rounded-full bg-ivory-200 px-2.5 py-0.5 font-mono text-[11px]">
              X {Math.round(draft.focalX)}% · Y {Math.round(draft.focalY)}% · {draft.zoom.toFixed(2)}x
            </span>
          </div>

          {/* Interactive Crop Viewport */}
          <div className="flex justify-center rounded-2xl border border-ivory-300 bg-ink-900/95 p-4">
            <div
              ref={stageRef}
              tabIndex={0}
              role="region"
              aria-label="Interactive photo crop frame. Drag with mouse or touch, or use arrow keys to adjust focal position and plus or minus to zoom."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleStageKeyDown}
              data-testid="photo-crop-stage"
              style={{
                aspectRatio: stageAspectRatio,
                touchAction: 'none',
              }}
              className={`relative w-full max-w-[440px] select-none overflow-hidden rounded-xl border-2 border-gold-400/80 bg-ink-900 shadow-2xl focus-visible:outline-gold-400 ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <img
                src={imageUrl}
                alt="Cover photo crop workspace"
                draggable={false}
                style={{
                  objectFit: draft.fitMode === 'fit' ? 'contain' : 'cover',
                  objectPosition,
                  transformOrigin: objectPosition,
                  transform: `scale(${effectiveScale}) rotate(${draft.rotation}deg)`,
                }}
                className="pointer-events-none h-full w-full"
              />

              {/* Rule-of-thirds grid overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35"
              >
                <div className="border-b border-r border-white/50" />
                <div className="border-b border-r border-white/50" />
                <div className="border-b border-white/50" />
                <div className="border-b border-r border-white/50" />
                <div className="border-b border-r border-white/50" />
                <div className="border-b border-white/50" />
                <div className="border-r border-white/50" />
                <div className="border-r border-white/50" />
                <div />
              </div>

              {/* Face Safe-Area Guide */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[11%] bottom-[15%] top-[9%] rounded-lg border-2 border-dashed border-gold-300/90 shadow-[inset_0_0_0_9999px_rgba(0,0,0,0.08)]"
              >
                <span className="absolute left-2 top-1.5 rounded bg-ink-900/75 px-2 py-0.5 text-[10px] font-medium tracking-wide text-gold-200">
                  Face Safe Area
                </span>
              </div>

              {/* Active Focal Point Indicator */}
              <div
                aria-hidden="true"
                style={{ left: `${draft.focalX}%`, top: `${draft.focalY}%` }}
                className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-maroon-700/80 shadow-md ring-2 ring-gold-400"
              />
            </div>
          </div>

          {/* Quick Actions: Fit / Fill / Rotate / Face Detect / Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-ivory-300 bg-white p-0.5">
              <button
                type="button"
                onClick={() => updateDraft({ fitMode: 'fill' })}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                  draft.fitMode === 'fill'
                    ? 'bg-maroon-800 text-white'
                    : 'text-ink-700 hover:bg-ivory-100'
                }`}
              >
                <Expand className="h-3.5 w-3.5" /> Fill Frame
              </button>
              <button
                type="button"
                onClick={() => updateDraft({ fitMode: 'fit' })}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                  draft.fitMode === 'fit'
                    ? 'bg-maroon-800 text-white'
                    : 'text-ink-700 hover:bg-ivory-100'
                }`}
              >
                <Shrink className="h-3.5 w-3.5" /> Fit Image
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => updateDraft({ rotation: (draft.rotation + 90) % 360 })}
            >
              <RotateCw className="h-3.5 w-3.5" /> Rotate 90°
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleAutoDetectFaces}
              disabled={detectingFaces}
            >
              <ScanFace className="h-3.5 w-3.5" />
              {detectingFaces ? 'Detecting...' : 'Auto-Center Faces'}
            </Button>

            <Button variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>

          {detectHint && (
            <div role="status" className="rounded-xl bg-ivory-200/80 px-3 py-2 text-xs text-maroon-900">
              {detectHint}
            </div>
          )}

          {/* Zoom + Position Sliders */}
          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="crop-zoom-slider" className="flex items-center gap-1.5 text-xs font-semibold text-ink-900">
                <ZoomIn className="h-3.5 w-3.5 text-maroon-700" />
                Zoom ({draft.zoom.toFixed(2)}x)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => updateDraft({ zoom: clamp(Number((draft.zoom - 0.1).toFixed(2)), 1, 2.5) })}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ivory-300 hover:bg-ivory-100"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <input
                  id="crop-zoom-slider"
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.05}
                  value={draft.zoom}
                  onChange={(e) => updateDraft({ zoom: Number(e.target.value) })}
                  className="w-36 accent-maroon-800 sm:w-48"
                />
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => updateDraft({ zoom: clamp(Number((draft.zoom + 0.1).toFixed(2)), 1, 2.5) })}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ivory-300 hover:bg-ivory-100"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="crop-x-slider" className="flex justify-between text-xs font-medium text-ink-700">
                  <span>Horizontal Focus</span>
                  <span>{Math.round(draft.focalX)}%</span>
                </label>
                <input
                  id="crop-x-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.focalX}
                  onChange={(e) =>
                    updateDraft({ focalX: Number(e.target.value), autoDetectedFocal: false })
                  }
                  className="mt-1 w-full accent-maroon-800"
                />
              </div>
              <div>
                <label htmlFor="crop-y-slider" className="flex justify-between text-xs font-medium text-ink-700">
                  <span>Vertical Focus</span>
                  <span>{Math.round(draft.focalY)}%</span>
                </label>
                <input
                  id="crop-y-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.focalY}
                  onChange={(e) =>
                    updateDraft({ focalY: Number(e.target.value), autoDetectedFocal: false })
                  }
                  className="mt-1 w-full accent-maroon-800"
                />
              </div>
            </div>
          </div>

          {/* Aspect Ratio & Layout Presets */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-ivory-300 bg-white p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink-900">
                <Crop className="h-3.5 w-3.5 text-maroon-700" /> Aspect Ratio Preset
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {ASPECT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDraft({ aspectPreset: opt.id })}
                    className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      draft.aspectPreset === opt.id
                        ? 'border-maroon-800 bg-maroon-800 text-white'
                        : 'border-ivory-300 bg-ivory-50 text-ink-800 hover:bg-ivory-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ivory-300 bg-white p-3.5">
              <p className="mb-2 text-xs font-semibold text-ink-900">Invitation Photo Layout</p>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDraft({ layout: opt.id })}
                    className={`min-h-[34px] rounded-lg border px-2 py-1 text-left transition-colors ${
                      draft.layout === opt.id
                        ? 'border-maroon-800 bg-maroon-800 text-white'
                        : 'border-ivory-300 bg-ivory-50 text-ink-800 hover:bg-ivory-200'
                    }`}
                  >
                    <span className="block text-[11px] font-semibold leading-tight">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Final Invitation Preview */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl border border-ivory-300 bg-white px-4 py-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-600">
                Final Invitation Preview
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setModalPreviewMode('desktop')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                    modalPreviewMode === 'desktop'
                      ? 'bg-maroon-800 text-white'
                      : 'text-ink-700 hover:bg-ivory-100'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setModalPreviewMode('mobile')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                    modalPreviewMode === 'mobile'
                      ? 'bg-maroon-800 text-white'
                      : 'text-ink-700 hover:bg-ivory-100'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Mobile
                </button>
              </div>
            </div>

            <div className="flex justify-center rounded-2xl border border-ivory-300 bg-ivory-200/70 p-3">
              <div
                tabIndex={0}
                role="region"
                aria-label="Final invitation live preview"
                data-testid="crop-modal-live-preview"
                className={`overflow-y-auto rounded-xl border border-ivory-300 bg-white shadow-xl transition-all ${
                  modalPreviewMode === 'mobile' ? 'h-[470px] w-[340px]' : 'h-[470px] w-full'
                }`}
              >
                {liveModalPreviewData ? (
                  <InvitationRenderer
                    data={liveModalPreviewData}
                    compact={modalPreviewMode === 'mobile'}
                  />
                ) : (
                  <div className="p-8 text-center text-sm text-ink-500">Preview unavailable</div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-ivory-200 pt-4">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleConfirmSave} disabled={saving}>
              {saving ? 'Saving Crop...' : 'Save Crop'}
            </Button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
