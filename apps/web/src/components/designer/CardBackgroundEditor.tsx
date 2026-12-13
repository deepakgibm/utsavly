'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CARD_BACKGROUND_GRADIENT_PRESETS,
  CARD_BACKGROUND_PATTERNS,
  CARD_BACKGROUND_PRESETS,
  CARD_BACKGROUND_SOLID_PALETTES,
  CardBackgroundConfig,
  CardImageRepeat,
  CardImageScaling,
  evaluateCardBackgroundReadability,
  getDefaultCardBackgroundConfig,
  hexToRgbString,
  isValidHexColor,
  rgbStringToHex,
} from '@utsavly/shared';
import { CardBackgroundLayer } from '@/components/themes/CardBackgroundLayer';
import { Button } from '@/components/ui';
import { apiFetch } from '@/lib/api';

type CardBgTab = 'presets' | 'solid' | 'image' | 'gradient' | 'pattern';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BG_UPLOAD_BYTES = 5 * 1024 * 1024;

async function optimizeImageIfOversized(file: File): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return file;
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file'));
      el.src = imgUrl;
    });
    const maxDim = 2400;
    if (img.naturalWidth <= maxDim && img.naturalHeight <= maxDim) {
      return file;
    }
    const scale = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const outType = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outType, 0.9),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name, { type: outType });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export function CardBackgroundEditor({
  activeEventId,
  config,
  currentTextColor,
  fallbackBgColor,
  onChange,
  onApplySuggestedTextColor,
}: {
  activeEventId: string;
  config: CardBackgroundConfig;
  currentTextColor: string;
  fallbackBgColor: string;
  onChange: (next: CardBackgroundConfig) => void;
  onApplySuggestedTextColor: (suggestedHex: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<CardBgTab>(() => {
    if (config.mode === 'solid') return 'solid';
    if (config.mode === 'image') return 'image';
    if (config.mode === 'gradient') return 'gradient';
    if (config.mode === 'pattern') return 'pattern';
    return 'presets';
  });

  const [solidHexDraft, setSolidHexDraft] = useState(config.solidColor);
  const [rgbDraft, setRgbDraft] = useState(() => hexToRgbString(config.solidColor));
  const [hexError, setHexError] = useState<string | null>(null);

  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [stagedPreviewUrl, setStagedPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSolidHexDraft(config.solidColor);
    setRgbDraft(hexToRgbString(config.solidColor));
  }, [config.solidColor]);

  useEffect(() => {
    return () => {
      if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
    };
  }, [stagedPreviewUrl]);

  const readability = evaluateCardBackgroundReadability(
    config,
    currentTextColor,
    fallbackBgColor,
  );

  const handleSolidHexChange = (raw: string) => {
    setSolidHexDraft(raw);
    const trimmed = raw.trim();
    if (isValidHexColor(trimmed)) {
      setHexError(null);
      const upper = trimmed.toUpperCase();
      setRgbDraft(hexToRgbString(upper));
      onChange({
        ...config,
        mode: 'solid',
        presetId: null,
        solidColor: upper,
      });
    } else {
      setHexError('Enter a valid 6-digit HEX color (e.g. #FAF5EE).');
    }
  };

  const handleRgbChange = (raw: string) => {
    setRgbDraft(raw);
    const hex = rgbStringToHex(raw);
    if (hex) {
      setHexError(null);
      setSolidHexDraft(hex);
      onChange({
        ...config,
        mode: 'solid',
        presetId: null,
        solidColor: hex,
      });
    }
  };

  const handleStageFile = (file: File) => {
    setUploadError(null);
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      setUploadError('Unsupported image format. Please select a JPG, PNG, or WebP file.');
      return;
    }
    if (file.size > MAX_BG_UPLOAD_BYTES) {
      setUploadError(
        `Image (${(file.size / 1024 / 1024).toFixed(1)} MB) exceeds the 5 MB upload limit.`,
      );
      return;
    }
    if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
    setStagedFile(file);
    setStagedPreviewUrl(URL.createObjectURL(file));
  };

  const handleApplyStagedImage = async () => {
    if (!stagedFile) return;
    setUploading(true);
    setUploadError(null);
    try {
      const optimized = await optimizeImageIfOversized(stagedFile);
      const fd = new FormData();
      fd.append('file', optimized);
      fd.append('eventId', activeEventId);
      fd.append('purpose', 'card_background');
      const res = await apiFetch<{ publicUrl: string }>('/media/upload', {
        method: 'POST',
        isFormData: true,
        body: fd,
      });
      if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
      setStagedFile(null);
      setStagedPreviewUrl(null);
      onChange({
        ...config,
        mode: 'image',
        presetId: null,
        image: {
          ...config.image,
          url: res.publicUrl,
        },
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Background upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDiscardStaged = () => {
    if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
    setStagedFile(null);
    setStagedPreviewUrl(null);
    setUploadError(null);
  };

  const modeBadgeLabel: Record<CardBackgroundConfig['mode'], string> = {
    default: 'Theme Default',
    solid: `Solid (${config.solidColor})`,
    gradient: `${config.gradient.kind === 'radial' ? 'Radial' : 'Linear'} Gradient`,
    image: 'Custom Image',
    pattern:
      CARD_BACKGROUND_PATTERNS.find((p) => p.id === config.pattern.id)?.name || 'Pattern',
  };

  return (
    <div
      data-testid="card-background-editor"
      className="space-y-4 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-maroon-900">
            <Layers className="h-4 w-4 text-maroon-700" />
            Card Background
          </p>
          <p className="text-[11px] text-ink-600">
            Active: <span className="font-semibold text-maroon-900">{modeBadgeLabel[config.mode]}</span>
          </p>
        </div>

        <button
          type="button"
          data-testid="card-bg-reset-btn"
          onClick={() => {
            handleDiscardStaged();
            setHexError(null);
            onChange(getDefaultCardBackgroundConfig());
          }}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-ivory-300 bg-white px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-ivory-100"
        >
          <RotateCcw className="h-3 w-3" /> Reset Background
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Card background categories">
        {(
          [
            ['presets', 'Presets'],
            ['solid', 'Solid Colors'],
            ['image', 'Upload Image'],
            ['gradient', 'Gradients'],
            ['pattern', 'Patterns'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === id
                ? 'bg-maroon-800 text-white shadow-sm'
                : 'border border-ivory-300 bg-white text-ink-800 hover:bg-ivory-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: PRESET GALLERY */}
      {activeTab === 'presets' && (
        <div className="grid grid-cols-2 gap-2.5">
          {CARD_BACKGROUND_PRESETS.map((preset) => {
            const isSelected =
              config.mode !== 'default' && config.presetId === preset.id;
            return (
              <div
                key={preset.id}
                className={`overflow-hidden rounded-xl border bg-white p-2 transition-all ${
                  isSelected
                    ? 'border-maroon-800 ring-2 ring-maroon-800/20'
                    : 'border-ivory-300 hover:border-amber-600/50'
                }`}
              >
                <div className="relative h-16 w-full overflow-hidden rounded-lg border border-ivory-200">
                  <CardBackgroundLayer config={preset.config} />
                  {isSelected && (
                    <span className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-maroon-800 text-white shadow">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-start justify-between gap-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink-900">{preset.name}</p>
                    <p className="truncate text-[10px] text-ink-600">{preset.subtitle}</p>
                    <div className="mt-1 flex items-center gap-1">
                      {preset.colors.map((hex) => (
                        <span
                          key={hex}
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChange(preset.config)}
                    className="shrink-0 rounded-lg border border-ivory-300 bg-ivory-50 px-2 py-1 text-[11px] font-semibold text-maroon-900 hover:bg-ivory-200"
                  >
                    {isSelected ? 'Applied' : 'Apply'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: SOLID COLORS */}
      {activeTab === 'solid' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-maroon-900">
              <Palette className="h-3.5 w-3.5" /> Wedding Color Palettes
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {CARD_BACKGROUND_SOLID_PALETTES.map((sw) => {
                const active =
                  config.mode === 'solid' &&
                  config.solidColor.toUpperCase() === sw.hex.toUpperCase();
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => {
                      setHexError(null);
                      onChange({
                        ...config,
                        mode: 'solid',
                        presetId: null,
                        solidColor: sw.hex,
                      });
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium ${
                      active
                        ? 'border-maroon-800 bg-maroon-50/50 text-maroon-900'
                        : 'border-ivory-200 bg-white text-ink-800 hover:bg-ivory-50'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span className="truncate">{sw.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-2.5 border-t border-ivory-200 pt-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-ink-800">
              <span>Custom Picker</span>
              <input
                type="color"
                aria-label="Card solid background color picker"
                value={isValidHexColor(config.solidColor) ? config.solidColor : '#FAF5EE'}
                onChange={(e) => handleSolidHexChange(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-lg border border-ivory-300"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-800">
              <span>HEX Value</span>
              <input
                type="text"
                aria-label="Card solid background HEX"
                value={solidHexDraft}
                onChange={(e) => handleSolidHexChange(e.target.value)}
                placeholder="#FAF5EE"
                className="h-10 w-full rounded-lg border border-ivory-300 px-2.5 font-mono text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-800">
              <span>RGB Value</span>
              <input
                type="text"
                aria-label="Card solid background RGB"
                value={rgbDraft}
                onChange={(e) => handleRgbChange(e.target.value)}
                placeholder="rgb(250, 245, 238)"
                className="h-10 w-full rounded-lg border border-ivory-300 px-2.5 font-mono text-xs"
              />
            </label>
          </div>
          {hexError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {hexError}
            </p>
          )}
        </div>
      )}

      {/* TAB 3: UPLOAD IMAGE + POSITIONING */}
      {activeTab === 'image' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleStageFile(file);
            }}
            className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
              dragOver
                ? 'border-maroon-800 bg-maroon-50/40'
                : 'border-ivory-300 bg-ivory-50/50'
            }`}
          >
            <ImageIcon className="mx-auto h-6 w-6 text-maroon-700" />
            <p className="mt-1.5 text-xs font-medium text-ink-900">
              Drag &amp; drop a background image, or browse (JPG, PNG, WebP up to 5 MB)
            </p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="h-3.5 w-3.5" />
                {config.image.url ? 'Replace Background Image' : 'Choose Image'}
              </Button>
              {config.image.url && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onChange({
                      ...config,
                      mode: 'default',
                      image: { ...config.image, url: '' },
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-700" /> Remove Background
                </Button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              aria-label="Upload Card Background Image (JPG/PNG/WebP)"
              accept="image/jpeg,image/png,image/webp"
              className="visually-hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleStageFile(file);
              }}
            />
          </div>

          {uploadError && (
            <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
              {uploadError}
            </div>
          )}

          {/* Staged preview before applying */}
          {stagedPreviewUrl && (
            <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/50 p-3">
              <p className="text-xs font-semibold text-maroon-900">
                Preview Before Applying ({stagedFile?.name})
              </p>
              <div className="h-32 w-full overflow-hidden rounded-lg border border-ivory-300 bg-white">
                <img
                  src={stagedPreviewUrl}
                  alt="Staged card background preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleApplyStagedImage}
                  disabled={uploading}
                >
                  <Check className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading…' : 'Apply Background Image'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDiscardStaged}
                  disabled={uploading}
                >
                  Discard
                </Button>
              </div>
            </div>
          )}

          {/* Positioning & Scaling Controls */}
          {config.image.url && (
            <div className="space-y-3 border-t border-ivory-200 pt-3">
              <p className="text-xs font-semibold text-maroon-900">
                Background Image Positioning &amp; Effects
              </p>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-ink-700">Scaling</span>
                  <select
                    aria-label="Background image scaling"
                    value={config.image.scaling}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'image',
                        image: {
                          ...config.image,
                          scaling: e.target.value as CardImageScaling,
                        },
                      })
                    }
                    className="min-h-[36px] w-full rounded-lg border border-ivory-300 px-2"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                    <option value="original">Original</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-ink-700">Repeat</span>
                  <select
                    aria-label="Background image repeat"
                    value={config.image.repeat}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'image',
                        image: {
                          ...config.image,
                          repeat: e.target.value as CardImageRepeat,
                        },
                      })
                    }
                    className="min-h-[36px] w-full rounded-lg border border-ivory-300 px-2"
                  >
                    <option value="no-repeat">No Repeat</option>
                    <option value="repeat">Repeat Tile</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <label className="space-y-1">
                  <span>Horizontal Pos ({config.image.posX}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={config.image.posX}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'image',
                        image: { ...config.image, posX: Number(e.target.value) },
                      })
                    }
                    className="w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span>Vertical Pos ({config.image.posY}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={config.image.posY}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'image',
                        image: { ...config.image, posY: Number(e.target.value) },
                      })
                    }
                    className="w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span>Opacity ({config.image.opacity}%)</span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={config.image.opacity}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'image',
                        image: { ...config.image, opacity: Number(e.target.value) },
                      })
                    }
                    className="w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span>Blur ({config.image.blur}px)</span>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    value={config.image.blur}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'image',
                        image: { ...config.image, blur: Number(e.target.value) },
                      })
                    }
                    className="w-full"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-ink-700">
                  Zoom ({config.image.zoom.toFixed(2)}x)
                </span>
                <button
                  type="button"
                  aria-label="Zoom out background image"
                  onClick={() =>
                    onChange({
                      ...config,
                      mode: 'image',
                      image: {
                        ...config.image,
                        zoom: Math.max(0.5, Number((config.image.zoom - 0.1).toFixed(2))),
                      },
                    })
                  }
                  className="rounded border border-ivory-300 p-1 hover:bg-ivory-100"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  aria-label="Background image zoom"
                  min={0.5}
                  max={3}
                  step={0.05}
                  value={config.image.zoom}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      mode: 'image',
                      image: { ...config.image, zoom: Number(e.target.value) },
                    })
                  }
                  className="flex-1"
                />
                <button
                  type="button"
                  aria-label="Zoom in background image"
                  onClick={() =>
                    onChange({
                      ...config,
                      mode: 'image',
                      image: {
                        ...config.image,
                        zoom: Math.min(3, Number((config.image.zoom + 0.1).toFixed(2))),
                      },
                    })
                  }
                  className="rounded border border-ivory-300 p-1 hover:bg-ivory-100"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GRADIENTS */}
      {activeTab === 'gradient' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-maroon-900">
              Wedding Gradient Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CARD_BACKGROUND_GRADIENT_PRESETS.map((gp) => (
                <button
                  key={gp.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      mode: 'gradient',
                      presetId: null,
                      gradient: gp.gradient,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ivory-300 px-2.5 py-1.5 text-[11px] font-medium hover:bg-ivory-50"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{
                      background: `linear-gradient(135deg, ${gp.gradient.color1}, ${gp.gradient.color2})`,
                    }}
                  />
                  {gp.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label className="space-y-1">
              <span>Type</span>
              <select
                aria-label="Gradient type"
                value={config.gradient.kind}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mode: 'gradient',
                    presetId: null,
                    gradient: {
                      ...config.gradient,
                      kind: e.target.value as 'linear' | 'radial',
                      direction:
                        e.target.value === 'radial' ? 'circle at center' : '145deg',
                    },
                  })
                }
                className="min-h-[36px] w-full rounded-lg border border-ivory-300 px-2"
              >
                <option value="linear">Linear</option>
                <option value="radial">Radial</option>
              </select>
            </label>
            <label className="space-y-1">
              <span>Color Stops</span>
              <select
                aria-label="Gradient color stops"
                value={config.gradient.stops}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mode: 'gradient',
                    presetId: null,
                    gradient: {
                      ...config.gradient,
                      stops: Number(e.target.value) === 3 ? 3 : 2,
                    },
                  })
                }
                className="min-h-[36px] w-full rounded-lg border border-ivory-300 px-2"
              >
                <option value={2}>2 Colors</option>
                <option value={3}>3 Colors</option>
              </select>
            </label>
            <label className="space-y-1">
              <span>Direction</span>
              <select
                aria-label="Gradient direction"
                value={config.gradient.direction}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mode: 'gradient',
                    presetId: null,
                    gradient: { ...config.gradient, direction: e.target.value },
                  })
                }
                className="min-h-[36px] w-full rounded-lg border border-ivory-300 px-2"
              >
                {config.gradient.kind === 'radial' ? (
                  <>
                    <option value="circle at center">Center</option>
                    <option value="ellipse at top">Top Glow</option>
                    <option value="circle at bottom">Bottom Glow</option>
                  </>
                ) : (
                  <>
                    <option value="145deg">Diagonal (145°)</option>
                    <option value="180deg">Top to Bottom</option>
                    <option value="90deg">Left to Right</option>
                    <option value="45deg">Bottom-Left to Top-Right</option>
                  </>
                )}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(
              [
                ['color1', 'Color 1'],
                ['color2', 'Color 2'],
                ...(config.gradient.stops === 3 ? ([['color3', 'Color 3']] as const) : []),
              ] as Array<['color1' | 'color2' | 'color3', string]>
            ).map(([field, label]) => (
              <div key={field} className="space-y-1">
                <span className="text-[11px] font-medium text-ink-700">{label}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label={`Gradient ${label}`}
                    value={config.gradient[field]}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mode: 'gradient',
                        presetId: null,
                        gradient: {
                          ...config.gradient,
                          [field]: e.target.value.toUpperCase(),
                        },
                      })
                    }
                    className="h-8 w-9 shrink-0 cursor-pointer rounded border border-ivory-300"
                  />
                  <input
                    type="text"
                    aria-label={`Gradient ${label} HEX`}
                    value={config.gradient[field]}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      if (isValidHexColor(val)) {
                        onChange({
                          ...config,
                          mode: 'gradient',
                          presetId: null,
                          gradient: { ...config.gradient, [field]: val.toUpperCase() },
                        });
                      }
                    }}
                    className="w-full rounded border border-ivory-300 px-1.5 py-1 font-mono text-[11px]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TEXTURES & PATTERNS */}
      {activeTab === 'pattern' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div className="grid grid-cols-2 gap-2">
            {CARD_BACKGROUND_PATTERNS.map((pat) => {
              const selected =
                config.mode === 'pattern' && config.pattern.id === pat.id;
              return (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      mode: 'pattern',
                      presetId: null,
                      pattern: {
                        id: pat.id,
                        baseColor: pat.defaultBase,
                        accentColor: pat.defaultAccent,
                        opacity: config.pattern.opacity || 26,
                      },
                    })
                  }
                  className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                    selected
                      ? 'border-maroon-800 bg-maroon-50/40 ring-1 ring-maroon-800'
                      : 'border-ivory-200 hover:border-amber-600/50'
                  }`}
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-ivory-300">
                    <CardBackgroundLayer
                      config={{
                        ...config,
                        mode: 'pattern',
                        pattern: {
                          id: pat.id,
                          baseColor: pat.defaultBase,
                          accentColor: pat.defaultAccent,
                          opacity: 35,
                        },
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-ink-900">{pat.name}</p>
                    <p className="truncate text-[10px] text-ink-600">{pat.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-ivory-200 pt-3 text-[11px]">
            <label className="space-y-1">
              <span>Base Color</span>
              <input
                type="color"
                value={config.pattern.baseColor}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mode: 'pattern',
                    pattern: {
                      ...config.pattern,
                      baseColor: e.target.value.toUpperCase(),
                    },
                  })
                }
                className="h-8 w-full rounded border"
              />
            </label>
            <label className="space-y-1">
              <span>Motif Color</span>
              <input
                type="color"
                value={config.pattern.accentColor}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mode: 'pattern',
                    pattern: {
                      ...config.pattern,
                      accentColor: e.target.value.toUpperCase(),
                    },
                  })
                }
                className="h-8 w-full rounded border"
              />
            </label>
            <label className="space-y-1">
              <span>Strength ({config.pattern.opacity}%)</span>
              <input
                type="range"
                min={5}
                max={75}
                value={config.pattern.opacity}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mode: 'pattern',
                    pattern: { ...config.pattern, opacity: Number(e.target.value) },
                  })
                }
                className="mt-2 w-full"
              />
            </label>
          </div>
        </div>
      )}

      {/* READABILITY & CONTRAST OVERLAY PROTECTION */}
      {config.mode !== 'default' && (
        <div className="space-y-2.5 rounded-xl border border-ivory-300 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-900">
              <input
                type="checkbox"
                checked={config.overlay.enabled}
                onChange={(e) =>
                  onChange({
                    ...config,
                    overlay: { ...config.overlay, enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
              <span>Add Contrast Overlay Layer</span>
            </label>

            {config.overlay.enabled && (
              <div className="flex items-center gap-2 text-[11px]">
                <input
                  type="color"
                  aria-label="Overlay tint color"
                  value={config.overlay.color}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      overlay: { ...config.overlay, color: e.target.value.toUpperCase() },
                    })
                  }
                  className="h-7 w-8 rounded border"
                />
                <span>{config.overlay.opacity}%</span>
                <input
                  type="range"
                  aria-label="Overlay opacity"
                  min={5}
                  max={85}
                  value={config.overlay.opacity}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      overlay: { ...config.overlay, opacity: Number(e.target.value) },
                    })
                  }
                  className="w-20"
                />
              </div>
            )}
          </div>

          {readability.lowContrastWarning && readability.message && (
            <div
              role="status"
              data-testid="card-bg-readability-warning"
              className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{readability.message}</span>
              </div>
              <button
                type="button"
                data-testid="card-bg-apply-suggested-text"
                onClick={() => onApplySuggestedTextColor(readability.suggestedTextColor)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-maroon-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-maroon-700"
              >
                <Sparkles className="h-3 w-3" />
                Use Suggested Text ({readability.suggestedTextColor})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
