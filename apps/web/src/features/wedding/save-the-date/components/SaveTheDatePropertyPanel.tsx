'use client';

import React, { useState } from 'react';
import {
  DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
  formatSaveTheDateParts,
  INVITATION_HOST_SIDES,
  INVITATION_HOST_SIDE_LABELS,
  resolveEffectiveCoupleNameOrder,
  resolveOrderedCoupleNames,
  SAVE_THE_DATE_BG_PRESETS,
  SAVE_THE_DATE_FONT_OPTIONS,
  toggleCoupleNameOrder,
  type InvitationHostSide,
  type SaveTheDateCornerStyle,
  type SaveTheDateCustomizationConfig,
  type SaveTheDateCustomTextBlock,
  type SaveTheDateFontFamily,
  type SaveTheDateOrientation,
  type SaveTheDateRsvpMode,
  type SaveTheDateTextAlign,
  type SaveTheDateWreathStyle,
} from '@utsavly/shared';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  CheckSquare,
  Flower2,
  Heart,
  Image as ImageIcon,
  Layout,
  Lock,
  Plus,
  Trash2,
  Type,
  Unlock,
  Upload,
  UserRound,
} from 'lucide-react';
import { Input, Textarea } from '@/components/ui';
import { DECORATIVE_ELEMENT_PALETTE } from '../assets/ArtworkLibrary';
import { saveTheDateApi } from '../services/saveTheDateApi';
import type { SaveTheDateFormData } from '../types';

type TabKey = 'details' | 'background' | 'decorations' | 'typography' | 'couple' | 'layout' | 'rsvp';

const TABS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'details', label: 'Details', icon: UserRound },
  { key: 'background', label: 'Bg', icon: ImageIcon },
  { key: 'decorations', label: 'Florals', icon: Flower2 },
  { key: 'typography', label: 'Type', icon: Type },
  { key: 'couple', label: 'Couple', icon: Heart },
  { key: 'layout', label: 'Layout', icon: Layout },
  { key: 'rsvp', label: 'RSVP', icon: CheckSquare },
];

const WREATH_OPTIONS: Array<{ value: SaveTheDateWreathStyle; label: string }> = [
  { value: 'floral-wreath', label: 'Watercolor Floral Wreath' },
  { value: 'botanical-oval', label: 'Botanical Eucalyptus Oval' },
  { value: 'royal-arch', label: 'Royal Indian Arch' },
  { value: 'mughal-arch', label: 'Mughal Cusped Arch' },
  { value: 'marigold-toran', label: 'Marigold Garland Ring' },
  { value: 'art-deco-frame', label: 'Art-Deco Geometric Frame' },
  { value: 'destination-arch', label: 'Destination Horizon Arch' },
  { value: 'minimal-frame', label: 'Minimalist Hairline Frame' },
  { value: 'none', label: 'None' },
];

const CORNER_OPTIONS: Array<{ value: SaveTheDateCornerStyle; label: string }> = [
  { value: 'rose-corners', label: 'Watercolor Roses' },
  { value: 'eucalyptus-sprigs', label: 'Eucalyptus Sprigs' },
  { value: 'paisley-gold', label: 'Gold Paisley Corners' },
  { value: 'mughal-filigree', label: 'Mughal Filigree' },
  { value: 'marigold-corners', label: 'Marigold & Mango Leaf' },
  { value: 'geometric-corners', label: 'Geometric Luxury' },
  { value: 'botanical-palm', label: 'Coastal Palm Fronds' },
  { value: 'hairline-ticks', label: 'Editorial Hairline' },
  { value: 'none', label: 'None' },
];

interface SaveTheDatePropertyPanelProps {
  formData: SaveTheDateFormData;
  onChangeForm: (patch: Partial<SaveTheDateFormData>) => void;
  config: SaveTheDateCustomizationConfig;
  onChangeConfig: (
    updater: (prev: SaveTheDateCustomizationConfig) => SaveTheDateCustomizationConfig,
  ) => void;
}

export function SaveTheDatePropertyPanel({
  formData,
  onChangeForm,
  config,
  onChangeConfig,
}: SaveTheDatePropertyPanelProps) {
  const [tab, setTab] = useState<TabKey>('details');
  const [typoTarget, setTypoTarget] = useState<keyof SaveTheDateCustomizationConfig['typography']>('coupleNames');
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const dateParts = formatSaveTheDateParts(formData.weddingDate);

  const handleUpload = async (
    file: File | undefined,
    target: 'background' | 'floral' | 'element' | 'music' | 'couplePhoto' | 'secondaryPhoto',
  ) => {
    if (!file) return;
    setUploadErr(null);
    setUploading(target);
    try {
      const uploaded = await saveTheDateApi.uploadMedia(file);
      if (target === 'background') {
        onChangeConfig((prev) => ({
          ...prev,
          background: { ...prev.background, mode: 'image', imageUrl: uploaded.publicUrl },
        }));
      } else if (target === 'floral') {
        onChangeConfig((prev) => ({
          ...prev,
          decorations: { ...prev.decorations, customFloralImageUrl: uploaded.publicUrl },
        }));
      } else if (target === 'music') {
        onChangeForm({ backgroundMusicUrl: uploaded.publicUrl });
        onChangeConfig((prev) => ({
          ...prev,
          visibility: { ...prev.visibility, showMusicToggle: true },
        }));
      } else if (target === 'couplePhoto') {
        onChangeConfig((prev) => ({
          ...prev,
          photo: {
            frameShape: prev.photo?.frameShape || 'arch',
            layoutMode: prev.photo?.layoutMode || 'single',
            posX: prev.photo?.posX ?? 50,
            posY: prev.photo?.posY ?? 40,
            ...prev.photo,
            scale: prev.photo?.scale && prev.photo.scale >= 80 ? prev.photo.scale : 100,
            visible: true,
            imageUrl: uploaded.publicUrl,
          },
        }));
      } else if (target === 'secondaryPhoto') {
        onChangeConfig((prev) => ({
          ...prev,
          photo: {
            imageUrl: prev.photo?.imageUrl || '',
            frameShape: prev.photo?.frameShape || 'arch',
            layoutMode: prev.photo?.layoutMode && prev.photo.layoutMode !== 'single' ? prev.photo.layoutMode : 'duo-side',
            posX: prev.photo?.posX ?? 50,
            posY: prev.photo?.posY ?? 40,
            ...prev.photo,
            scale: prev.photo?.scale && prev.photo.scale >= 80 ? prev.photo.scale : 100,
            visible: true,
            secondaryImageUrl: uploaded.publicUrl,
          },
        }));
      } else {
        onChangeConfig((prev) => ({
          ...prev,
          decorations: {
            ...prev.decorations,
            elements: [
              ...prev.decorations.elements,
              {
                id: `custom-${Date.now()}`,
                kind: 'custom-image',
                label: file.name.slice(0, 30),
                imageUrl: uploaded.publicUrl,
                x: 0,
                y: -30,
                scale: 1,
                rotation: 0,
                opacity: 0.95,
                color: '#C69749',
                zIndex: 8,
                visible: true,
              },
            ],
          },
        }));
      }
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(null);
    }
  };

  const activeTypo = config.typography[typoTarget];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-ivory-300 bg-white">
      {/* Tab bar */}
      <div className="grid grid-cols-7 border-b border-ivory-300 bg-ivory-50">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-pressed={active}
              className={`flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold transition ${
                active
                  ? 'border-b-2 border-maroon-800 bg-white text-maroon-900'
                  : 'text-ink-500 hover:text-maroon-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable panel body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {uploadErr && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {uploadErr}
          </div>
        )}

        {tab === 'details' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                label="Groom's Name"
                value={formData.groomName}
                onChange={(e) => onChangeForm({ groomName: e.target.value })}
                placeholder="e.g., Aarav"
              />
              <Input
                label="Bride's Name"
                value={formData.brideName}
                onChange={(e) => onChangeForm({ brideName: e.target.value })}
                placeholder="e.g., Meera"
              />
            </div>

            <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 space-y-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-maroon-900">
                  Who is sending this invitation?
                </span>
                <select
                  aria-label="Who is sending this invitation?"
                  value={formData.hostSide || 'BOTH_FAMILIES'}
                  onChange={(e) => {
                    const nextSide = e.target.value as InvitationHostSide;
                    const nextOrder = resolveEffectiveCoupleNameOrder({
                      hostSide: nextSide,
                      coupleNameOrder: formData.coupleNameOrder,
                    });
                    onChangeForm({ hostSide: nextSide, coupleNameOrder: nextOrder });
                  }}
                  className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
                >
                  {INVITATION_HOST_SIDES.map((side) => (
                    <option key={side} value={side}>
                      {INVITATION_HOST_SIDE_LABELS[side]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-ink-600">
                    Display order:{' '}
                    <strong className="text-maroon-900">
                      {formData.coupleNameOrder === 'GROOM_FIRST' ? 'Groom First' : 'Bride First'}
                    </strong>
                  </span>
                  <p className="text-[11px] font-medium text-maroon-800">
                    Card heading:{' '}
                    {resolveOrderedCoupleNames({
                      brideName: formData.brideName || 'Bride',
                      groomName: formData.groomName || 'Groom',
                      hostSide: formData.hostSide,
                      coupleNameOrder: formData.coupleNameOrder,
                      separator: config.couple.separator || '&',
                    }).combined}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextOrder = toggleCoupleNameOrder(formData.coupleNameOrder || 'BRIDE_FIRST');
                    const nextSide =
                      formData.hostSide === 'BRIDE_FAMILY' || formData.hostSide === 'GROOM_FAMILY'
                        ? 'CUSTOM'
                        : formData.hostSide;
                    onChangeForm({ hostSide: nextSide, coupleNameOrder: nextOrder });
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gold-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-maroon-900 hover:bg-gold-50"
                >
                  <ArrowLeftRight className="h-3 w-3" /> Swap Names
                </button>
              </div>
              <p className="text-[10px] text-ink-500">
                Changes display order only; Bride &amp; Groom identity fields remain unchanged.
              </p>

              <Input
                label="Family Variant Label (optional)"
                value={formData.variantLabel || ''}
                onChange={(e) => onChangeForm({ variantLabel: e.target.value })}
                placeholder="e.g., Bride's Family Edition"
              />
            </div>

            <Input
              label="Top Heading"
              value={config.labels.headingText}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  labels: { ...prev.labels, headingText: e.target.value },
                }))
              }
              placeholder="Save the Date"
            />

            <Input
              label="Introductory Line"
              value={formData.introMessage}
              onChange={(e) => onChangeForm({ introMessage: e.target.value })}
              placeholder="Together with their families"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <Input
                label="Wedding Date"
                type="date"
                value={formData.weddingDate}
                onChange={(e) => onChangeForm({ weddingDate: e.target.value })}
              />
              <Input
                label="Time (optional)"
                value={formData.weddingTime}
                onChange={(e) => onChangeForm({ weddingTime: e.target.value })}
                placeholder="6:30 PM onwards"
              />
            </div>
            {dateParts && (
              <p className="rounded-lg bg-ivory-100 px-3 py-1.5 text-[11px] font-medium text-maroon-900">
                Auto-calculated: {dateParts.fullDisplay}
              </p>
            )}

            <Textarea
              label="Announcement Message"
              rows={2}
              value={formData.message}
              onChange={(e) => onChangeForm({ message: e.target.value })}
            />

            <Input
              label="Venue Name"
              value={formData.venueName}
              onChange={(e) => onChangeForm({ venueName: e.target.value })}
              placeholder="Rambagh Palace Lawns"
            />
            <Input
              label="Address"
              value={formData.venueAddress}
              onChange={(e) => onChangeForm({ venueAddress: e.target.value })}
              placeholder="Street / Landmark"
            />
            <div className="grid grid-cols-3 gap-2">
              <Input
                label="City"
                value={formData.city}
                onChange={(e) => onChangeForm({ city: e.target.value })}
              />
              <Input
                label="State"
                value={formData.state}
                onChange={(e) => onChangeForm({ state: e.target.value })}
              />
              <Input
                label="PIN"
                value={formData.pinCode}
                onChange={(e) => onChangeForm({ pinCode: e.target.value })}
              />
            </div>

            <Input
              label="Family Names (optional)"
              value={formData.familyNames}
              onChange={(e) => onChangeForm({ familyNames: e.target.value })}
              placeholder="Sharma & Kapoor Families"
            />
            <Input
              label="Contact Details (optional)"
              value={formData.contactDetails}
              onChange={(e) => onChangeForm({ contactDetails: e.target.value })}
              placeholder="+91 98765 43210"
            />
            <Input
              label="Footer Note"
              value={config.labels.footerNote}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  labels: { ...prev.labels, footerNote: e.target.value },
                }))
              }
              placeholder="Formal invitation to follow"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                label="Monogram Initials"
                value={config.labels.monogramText || ''}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    labels: { ...prev.labels, monogramText: e.target.value },
                  }))
                }
                placeholder="A & M"
              />
              <Input
                label="Formal Follow-up Text"
                value={config.labels.formalToFollowText || ''}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    labels: { ...prev.labels, formalToFollowText: e.target.value },
                  }))
                }
                placeholder="Formal invitation to follow"
              />
            </div>

            {/* Custom Freeform Text Layers */}
            <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-maroon-900">Custom Text Layers</p>
                <button
                  type="button"
                  onClick={() => {
                    const nextLayer: SaveTheDateCustomTextBlock = {
                      id: `txt-${Date.now()}`,
                      text: 'With Blessings',
                      x: 0,
                      y: 32,
                      fontFamily: 'Cormorant Garamond',
                      fontSize: 16,
                      color: config.typography.message.color,
                      fontWeight: 500,
                      textAlign: 'center',
                      rotation: 0,
                      opacity: 1,
                      zIndex: 12,
                      visible: true,
                    };
                    onChangeConfig((prev) => ({
                      ...prev,
                      customTexts: [...(prev.customTexts || []), nextLayer],
                    }));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 bg-white px-2.5 py-1 text-[11px] font-medium text-maroon-900 hover:border-maroon-800"
                >
                  <Plus className="h-3 w-3" /> Add Text
                </button>
              </div>
              {(config.customTexts || []).map((layer) => (
                <div key={layer.id} className="rounded-lg border border-ivory-200 bg-white p-2 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={layer.text}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          customTexts: (prev.customTexts || []).map((t) =>
                            t.id === layer.id ? { ...t, text: e.target.value } : t,
                          ),
                        }))
                      }
                      className="h-7 flex-1 rounded border border-ivory-300 px-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          customTexts: (prev.customTexts || []).filter((t) => t.id !== layer.id),
                        }))
                      }
                      aria-label="Remove text layer"
                      className="text-red-600 p-1 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <label>
                      X ({layer.x}%)
                      <input
                        type="range"
                        min={-46}
                        max={46}
                        value={layer.x}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            customTexts: (prev.customTexts || []).map((t) =>
                              t.id === layer.id ? { ...t, x: Number(e.target.value) } : t,
                            ),
                          }))
                        }
                        className="std-range w-full"
                      />
                    </label>
                    <label>
                      Y ({layer.y}%)
                      <input
                        type="range"
                        min={-46}
                        max={46}
                        value={layer.y}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            customTexts: (prev.customTexts || []).map((t) =>
                              t.id === layer.id ? { ...t, y: Number(e.target.value) } : t,
                            ),
                          }))
                        }
                        className="std-range w-full"
                      />
                    </label>
                    <label>
                      Size ({layer.fontSize}px)
                      <input
                        type="range"
                        min={10}
                        max={44}
                        value={layer.fontSize}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            customTexts: (prev.customTexts || []).map((t) =>
                              t.id === layer.id ? { ...t, fontSize: Number(e.target.value) } : t,
                            ),
                          }))
                        }
                        className="std-range w-full"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 space-y-2">
              <p className="font-semibold text-maroon-900">Background Music (optional)</p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ivory-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-700 hover:bg-ivory-50">
                <Upload className="h-3.5 w-3.5" />
                {uploading === 'music' ? 'Uploading...' : 'Upload Audio (MP3/M4A)'}
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files?.[0], 'music')}
                />
              </label>
              {formData.backgroundMusicUrl && (
                <div className="flex items-center justify-between text-[11px] text-emerald-700">
                  <span>Audio attached</span>
                  <button
                    type="button"
                    onClick={() => onChangeForm({ backgroundMusicUrl: '' })}
                    className="text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'background' && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 font-semibold text-maroon-900">Predefined Palettes</p>
              <div className="grid grid-cols-3 gap-2">
                {SAVE_THE_DATE_BG_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        background: {
                          ...prev.background,
                          mode: 'gradient',
                          presetId: preset.id,
                          color: preset.color,
                          gradientTo: preset.gradientTo,
                          gradientAngle: preset.angle,
                          imageUrl: '',
                        },
                      }))
                    }
                    className={`rounded-lg border p-1.5 text-left transition ${
                      config.background.presetId === preset.id && !config.background.imageUrl
                        ? 'border-maroon-800 ring-1 ring-maroon-800/30'
                        : 'border-ivory-300 hover:border-gold-500'
                    }`}
                  >
                    <div
                      className="h-7 w-full rounded"
                      style={{
                        backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.color}, ${preset.gradientTo})`,
                      }}
                    />
                    <p className="mt-1 truncate text-[10px] font-medium text-ink-700">
                      {preset.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-medium text-ink-700">Primary Color</span>
                <input
                  type="color"
                  value={config.background.color}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      background: { ...prev.background, color: e.target.value },
                    }))
                  }
                  className="h-9 w-full cursor-pointer rounded-lg border border-ivory-300"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-ink-700">Gradient End</span>
                <input
                  type="color"
                  value={config.background.gradientTo}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      background: { ...prev.background, mode: 'gradient', gradientTo: e.target.value },
                    }))
                  }
                  className="h-9 w-full cursor-pointer rounded-lg border border-ivory-300"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="font-medium text-ink-700">Fill Mode</span>
                <select
                  value={config.background.mode}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      background: {
                        ...prev.background,
                        mode: e.target.value as 'solid' | 'gradient' | 'image',
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                >
                  <option value="solid">Solid Color</option>
                  <option value="gradient">Gradient</option>
                  <option value="image">Custom Image</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-ink-700">Paper Texture</span>
                <select
                  value={config.background.texture}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      background: {
                        ...prev.background,
                        texture: e.target.value as SaveTheDateCustomizationConfig['background']['texture'],
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                >
                  <option value="none">None</option>
                  <option value="paper">Fine Paper</option>
                  <option value="linen">Linen Weave</option>
                  <option value="shimmer">Royal Shimmer</option>
                  <option value="petals">Soft Petals</option>
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 space-y-2.5">
              <p className="font-semibold text-maroon-900">Custom Background Image</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-maroon-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-maroon-700">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === 'background' ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'background')}
                  />
                </label>
                {config.background.imageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        background: { ...prev.background, imageUrl: '', mode: 'gradient' },
                      }))
                    }
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove image
                  </button>
                )}
              </div>

              {config.background.imageUrl && (
                <div className="space-y-2 pt-1">
                  <label className="block">
                    <span className="flex justify-between text-[11px] text-ink-700">
                      <span>Scale</span>
                      <span>{config.background.imageScale}%</span>
                    </span>
                    <input
                      type="range"
                      min={60}
                      max={220}
                      value={config.background.imageScale}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          background: { ...prev.background, imageScale: Number(e.target.value) },
                        }))
                      }
                      className="std-range w-full"
                    />
                  </label>
                  <label className="block">
                    <span className="flex justify-between text-[11px] text-ink-700">
                      <span>Horizontal Position</span>
                      <span>{config.background.imagePosX}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={config.background.imagePosX}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          background: { ...prev.background, imagePosX: Number(e.target.value) },
                        }))
                      }
                      className="std-range w-full"
                    />
                  </label>
                  <label className="block">
                    <span className="flex justify-between text-[11px] text-ink-700">
                      <span>Vertical Position</span>
                      <span>{config.background.imagePosY}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={config.background.imagePosY}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          background: { ...prev.background, imagePosY: Number(e.target.value) },
                        }))
                      }
                      className="std-range w-full"
                    />
                  </label>
                  <label className="block">
                    <span className="flex justify-between text-[11px] text-ink-700">
                      <span>Soft Wash Overlay</span>
                      <span>{Math.round(config.background.imageOverlayOpacity * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={Math.round(config.background.imageOverlayOpacity * 100)}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          background: {
                            ...prev.background,
                            imageOverlayOpacity: Number(e.target.value) / 100,
                          },
                        }))
                      }
                      className="std-range w-full"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'decorations' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block font-semibold text-maroon-900">Centerpiece Wreath / Arch</label>
              <select
                value={config.decorations.wreathStyle}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    decorations: {
                      ...prev.decorations,
                      wreathStyle: e.target.value as SaveTheDateWreathStyle,
                      customFloralImageUrl: '',
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
              >
                {WREATH_OPTIONS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-ink-700">Primary Floral</span>
                  <input
                    type="color"
                    value={config.decorations.wreathColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, wreathColor: e.target.value },
                      }))
                    }
                    className="h-8 w-full rounded border border-ivory-300"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-ink-700">Leaf / Accent</span>
                  <input
                    type="color"
                    value={config.decorations.wreathAccentColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, wreathAccentColor: e.target.value },
                      }))
                    }
                    className="h-8 w-full rounded border border-ivory-300"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="flex justify-between text-[11px] text-ink-700">
                    <span>Scale</span>
                    <span>{config.decorations.wreathScale.toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={70}
                    max={135}
                    value={Math.round(config.decorations.wreathScale * 100)}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, wreathScale: Number(e.target.value) / 100 },
                      }))
                    }
                    className="std-range w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[11px] text-ink-700">
                    <span>Rotate</span>
                    <span>{config.decorations.wreathRotation}°</span>
                  </span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={config.decorations.wreathRotation}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, wreathRotation: Number(e.target.value) },
                      }))
                    }
                    className="std-range w-full"
                  />
                </label>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 py-1.5 text-[11px] font-medium text-ink-700 hover:bg-ivory-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === 'floral' ? 'Uploading...' : 'Upload Custom Floral'}
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'floral')}
                  />
                </label>
                {config.decorations.customFloralImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, customFloralImageUrl: '' },
                      }))
                    }
                    className="text-[11px] text-red-600 hover:underline"
                  >
                    Use vector wreath
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-ivory-200 pt-3">
              <label className="block font-semibold text-maroon-900">Corner Florals &amp; Border</label>
              <select
                value={config.decorations.cornerStyle}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    decorations: {
                      ...prev.decorations,
                      cornerStyle: e.target.value as SaveTheDateCornerStyle,
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
              >
                {CORNER_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-ink-700">Border Style</span>
                  <select
                    value={config.decorations.borderStyle}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: {
                          ...prev.decorations,
                          borderStyle: e.target.value as SaveTheDateCustomizationConfig['decorations']['borderStyle'],
                        },
                      }))
                    }
                    className="h-8 w-full rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                  >
                    <option value="none">None</option>
                    <option value="single">Single Line</option>
                    <option value="double">Double Line</option>
                    <option value="ornate">Ornate Double</option>
                    <option value="dashed">Dashed</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-ink-700">Border Color</span>
                  <input
                    type="color"
                    value={config.decorations.borderColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, borderColor: e.target.value },
                      }))
                    }
                    className="h-8 w-full rounded border border-ivory-300"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 pt-1 text-[11px] text-ink-700">
                <input
                  type="checkbox"
                  checked={config.decorations.showDivider}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      decorations: { ...prev.decorations, showDivider: e.target.checked },
                    }))
                  }
                  className="accent-maroon-800"
                />
                Show top ornament divider
              </label>
            </div>

            <div className="space-y-2 border-t border-ivory-200 pt-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-maroon-900">Extra Decorative Elements</p>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-ivory-300 px-2 py-1 text-[10px] font-medium text-ink-700 hover:bg-ivory-50">
                  <Upload className="h-3 w-3" /> Add Image
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'element')}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DECORATIVE_ELEMENT_PALETTE.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        decorations: {
                          ...prev.decorations,
                          elements: [
                            ...prev.decorations.elements,
                            {
                              id: `${item.kind}-${Date.now()}`,
                              kind: item.kind,
                              label: item.label,
                              x: 0,
                              y: -34,
                              scale: 0.9,
                              rotation: 0,
                              opacity: 0.9,
                              color: item.defaultColor,
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-ivory-300 bg-ivory-50 px-2.5 py-1 text-[10.5px] font-medium text-ink-700 hover:border-maroon-800 hover:text-maroon-900"
                  >
                    <Plus className="h-3 w-3" /> {item.label}
                  </button>
                ))}
              </div>

              {config.decorations.elements.length > 0 && (
                <div className="space-y-2 pt-2">
                  {config.decorations.elements.map((el) => (
                    <div
                      key={el.id}
                      className="rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-maroon-900 truncate">{el.label}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, zIndex: Math.min(30, (x.zIndex ?? 6) + 1) } : x,
                                  ),
                                },
                              }))
                            }
                            aria-label={`Bring ${el.label} forward`}
                            title="Bring forward"
                            className="rounded p-1 text-ink-600 hover:bg-ivory-200"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, zIndex: Math.max(1, (x.zIndex ?? 6) - 1) } : x,
                                  ),
                                },
                              }))
                            }
                            aria-label={`Send ${el.label} backward`}
                            title="Send backward"
                            className="rounded p-1 text-ink-600 hover:bg-ivory-200"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, locked: !x.locked } : x,
                                  ),
                                },
                              }))
                            }
                            aria-label={el.locked ? `Unlock ${el.label}` : `Lock ${el.label}`}
                            title={el.locked ? 'Unlock element' : 'Lock element'}
                            className="rounded p-1 text-ink-600 hover:bg-ivory-200"
                          >
                            {el.locked ? <Lock className="h-3 w-3 text-amber-700" /> : <Unlock className="h-3 w-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.filter((x) => x.id !== el.id),
                                },
                              }))
                            }
                            aria-label={`Remove ${el.label}`}
                            className="text-red-600 hover:underline p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <label>
                          X ({el.x}%)
                          <input
                            type="range"
                            min={-48}
                            max={48}
                            value={el.x}
                            onChange={(e) =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, x: Number(e.target.value) } : x,
                                  ),
                                },
                              }))
                            }
                            className="std-range w-full"
                          />
                        </label>
                        <label>
                          Y ({el.y}%)
                          <input
                            type="range"
                            min={-48}
                            max={48}
                            value={el.y}
                            onChange={(e) =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, y: Number(e.target.value) } : x,
                                  ),
                                },
                              }))
                            }
                            className="std-range w-full"
                          />
                        </label>
                        <label>
                          Size ({el.scale.toFixed(1)}x)
                          <input
                            type="range"
                            min={30}
                            max={220}
                            value={Math.round(el.scale * 100)}
                            onChange={(e) =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, scale: Number(e.target.value) / 100 } : x,
                                  ),
                                },
                              }))
                            }
                            className="std-range w-full"
                          />
                        </label>
                        <label>
                          Rotate ({el.rotation}°)
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={el.rotation}
                            onChange={(e) =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                decorations: {
                                  ...prev.decorations,
                                  elements: prev.decorations.elements.map((x) =>
                                    x.id === el.id ? { ...x, rotation: Number(e.target.value) } : x,
                                  ),
                                },
                              }))
                            }
                            className="std-range w-full"
                          />
                        </label>
                      </div>
                      {el.kind !== 'custom-image' && (
                        <input
                          type="color"
                          value={el.color}
                          aria-label={`${el.label} color`}
                          onChange={(e) =>
                            onChangeConfig((prev) => ({
                              ...prev,
                              decorations: {
                                ...prev.decorations,
                                elements: prev.decorations.elements.map((x) =>
                                  x.id === el.id ? { ...x, color: e.target.value } : x,
                                ),
                              },
                            }))
                          }
                          className="h-7 w-full rounded border border-ivory-300"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'typography' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['heading', 'Heading'],
                  ['coupleNames', 'Couple'],
                  ['message', 'Message'],
                  ['date', 'Date'],
                  ['venue', 'Venue'],
                  ['footer', 'Footer'],
                ] as Array<[keyof SaveTheDateCustomizationConfig['typography'], string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTypoTarget(key)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
                    typoTarget === key
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-300 bg-ivory-50 text-ink-700 hover:bg-ivory-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-maroon-900">Font Family</span>
              <select
                value={activeTypo.fontFamily}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      [typoTarget]: {
                        ...prev.typography[typoTarget],
                        fontFamily: e.target.value as SaveTheDateFontFamily,
                      },
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
              >
                {(['Script', 'Serif', 'Sans', 'Mono'] as const).map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {SAVE_THE_DATE_FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-ink-700">Color</span>
                <input
                  type="color"
                  value={activeTypo.color}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      typography: {
                        ...prev.typography,
                        [typoTarget]: { ...prev.typography[typoTarget], color: e.target.value },
                      },
                    }))
                  }
                  className="h-8 w-full rounded border border-ivory-300"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-ink-700">Weight</span>
                <select
                  value={activeTypo.fontWeight}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      typography: {
                        ...prev.typography,
                        [typoTarget]: {
                          ...prev.typography[typoTarget],
                          fontWeight: Number(e.target.value) as SaveTheDateCustomizationConfig['typography']['coupleNames']['fontWeight'],
                        },
                      },
                    }))
                  }
                  className="h-8 w-full rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                >
                  {[300, 400, 500, 600, 700].map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Font Size</span>
                <span>{activeTypo.fontSize}px</span>
              </span>
              <input
                type="range"
                min={9}
                max={78}
                value={activeTypo.fontSize}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      [typoTarget]: { ...prev.typography[typoTarget], fontSize: Number(e.target.value) },
                    },
                  }))
                }
                className="std-range w-full"
              />
            </label>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Line Spacing</span>
                <span>{activeTypo.lineHeight.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={85}
                max={200}
                value={Math.round(activeTypo.lineHeight * 100)}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      [typoTarget]: {
                        ...prev.typography[typoTarget],
                        lineHeight: Number(e.target.value) / 100,
                      },
                    },
                  }))
                }
                className="std-range w-full"
              />
            </label>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Letter Spacing</span>
                <span>{activeTypo.letterSpacing.toFixed(2)}em</span>
              </span>
              <input
                type="range"
                min={-4}
                max={50}
                value={Math.round(activeTypo.letterSpacing * 100)}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      [typoTarget]: {
                        ...prev.typography[typoTarget],
                        letterSpacing: Number(e.target.value) / 100,
                      },
                    },
                  }))
                }
                className="std-range w-full"
              />
            </label>

            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-ivory-300 bg-ivory-50 p-0.5">
                {(
                  [
                    ['left', AlignLeft],
                    ['center', AlignCenter],
                    ['right', AlignRight],
                  ] as Array<[SaveTheDateTextAlign, React.ComponentType<{ className?: string }>]>
                ).map(([align, Icon]) => (
                  <button
                    key={align}
                    type="button"
                    aria-label={`Align ${align}`}
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        typography: {
                          ...prev.typography,
                          [typoTarget]: { ...prev.typography[typoTarget], textAlign: align },
                        },
                      }))
                    }
                    className={`rounded p-1.5 ${
                      activeTypo.textAlign === align
                        ? 'bg-maroon-800 text-white'
                        : 'text-ink-700 hover:bg-ivory-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <label className="inline-flex items-center gap-1 text-[11px] text-ink-700">
                  <input
                    type="checkbox"
                    checked={Boolean(activeTypo.italic)}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        typography: {
                          ...prev.typography,
                          [typoTarget]: { ...prev.typography[typoTarget], italic: e.target.checked },
                        },
                      }))
                    }
                    className="accent-maroon-800"
                  />
                  Italic
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-ink-700">
                  <input
                    type="checkbox"
                    checked={Boolean(activeTypo.uppercase)}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        typography: {
                          ...prev.typography,
                          [typoTarget]: {
                            ...prev.typography[typoTarget],
                            uppercase: e.target.checked,
                          },
                        },
                      }))
                    }
                    className="accent-maroon-800"
                  />
                  Caps
                </label>
              </div>
            </div>
          </div>
        )}

        {tab === 'couple' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="font-medium text-ink-700">Separator</span>
                <input
                  type="text"
                  maxLength={12}
                  value={config.couple.separator}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      couple: { ...prev.couple, separator: e.target.value },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-ivory-300 px-2.5 text-xs"
                  placeholder="&"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-ink-700">Separator Color</span>
                <input
                  type="color"
                  value={config.couple.separatorColor}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      couple: { ...prev.couple, separatorColor: e.target.value },
                    }))
                  }
                  className="h-9 w-full rounded border border-ivory-300"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['&', 'and', 'weds', '♥'].map((sep) => (
                <button
                  key={sep}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      couple: { ...prev.couple, separator: sep },
                    }))
                  }
                  className="rounded-full border border-ivory-300 bg-ivory-50 px-3 py-1 text-xs font-medium text-ink-700 hover:border-maroon-800"
                >
                  {sep}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Separator Size</span>
                <span>{config.couple.separatorSize}px</span>
              </span>
              <input
                type="range"
                min={14}
                max={54}
                value={config.couple.separatorSize}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    couple: { ...prev.couple, separatorSize: Number(e.target.value) },
                  }))
                }
                className="std-range w-full"
              />
            </label>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(['stacked', 'inline'] as const).map((lyt) => (
                <button
                  key={lyt}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      couple: { ...prev.couple, layout: lyt },
                    }))
                  }
                  className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize ${
                    config.couple.layout === lyt
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-300 bg-white text-ink-700'
                  }`}
                >
                  {lyt}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] text-ink-700">Groom Y ({config.couple.groomOffsetY}px)</span>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  value={config.couple.groomOffsetY}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      couple: { ...prev.couple, groomOffsetY: Number(e.target.value) },
                    }))
                  }
                  className="std-range w-full"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-ink-700">Bride Y ({config.couple.brideOffsetY}px)</span>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  value={config.couple.brideOffsetY}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      couple: { ...prev.couple, brideOffsetY: Number(e.target.value) },
                    }))
                  }
                  className="std-range w-full"
                />
              </label>
            </div>

            <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 space-y-2.5">
              <p className="font-semibold text-maroon-900">Couple Photo &amp; Portrait Frames</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-maroon-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-maroon-700">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === 'couplePhoto' ? 'Uploading...' : 'Upload Photo 1'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'couplePhoto')}
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ivory-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-700 hover:bg-ivory-50">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === 'secondaryPhoto' ? 'Uploading...' : 'Photo 2 (Duo)'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'secondaryPhoto')}
                  />
                </label>
              </div>
              {(config.photo?.imageUrl || config.photo?.secondaryImageUrl) && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-ink-700">Frame Shape</span>
                      <select
                        value={config.photo?.frameShape || 'arch'}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            photo: {
                              imageUrl: prev.photo?.imageUrl || '',
                              posX: prev.photo?.posX ?? 50,
                              posY: prev.photo?.posY ?? 40,
                              ...prev.photo,
                              scale: prev.photo?.scale && prev.photo.scale >= 80 ? prev.photo.scale : 100,
                              frameShape: e.target.value as NonNullable<SaveTheDateCustomizationConfig['photo']>['frameShape'],
                            },
                          }))
                        }
                        className="h-8 w-full rounded-lg border border-ivory-300 bg-white px-2 text-[11px]"
                      >
                        <option value="arch">Royal Arch</option>
                        <option value="circle">Circle</option>
                        <option value="oval">Oval</option>
                        <option value="polaroid">Polaroid</option>
                        <option value="rect">Framed Rect</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-ink-700">Photo Layout</span>
                      <select
                        value={config.photo?.layoutMode || 'single'}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            photo: {
                              imageUrl: prev.photo?.imageUrl || '',
                              frameShape: prev.photo?.frameShape || 'arch',
                              posX: prev.photo?.posX ?? 50,
                              posY: prev.photo?.posY ?? 40,
                              ...prev.photo,
                              scale: prev.photo?.scale && prev.photo.scale >= 80 ? prev.photo.scale : 100,
                              layoutMode: e.target.value as 'single' | 'duo-side' | 'duo-arch',
                            },
                          }))
                        }
                        className="h-8 w-full rounded-lg border border-ivory-300 bg-white px-2 text-[11px]"
                      >
                        <option value="single">Single Portrait</option>
                        <option value="duo-side">Side by Side Duo</option>
                        <option value="duo-arch">Overlapping Duo Arch</option>
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <label>
                      Zoom ({config.photo?.scale && config.photo.scale >= 80 ? config.photo.scale : 100}%)
                      <input
                        type="range"
                        min={80}
                        max={220}
                        value={config.photo?.scale && config.photo.scale >= 80 ? config.photo.scale : 100}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            photo: prev.photo
                              ? { ...prev.photo, scale: Number(e.target.value) }
                              : prev.photo,
                          }))
                        }
                        className="std-range w-full"
                      />
                    </label>
                    <label>
                      Focus X ({config.photo?.posX ?? 50}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={config.photo?.posX ?? 50}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            photo: prev.photo
                              ? { ...prev.photo, posX: Number(e.target.value) }
                              : prev.photo,
                          }))
                        }
                        className="std-range w-full"
                      />
                    </label>
                    <label>
                      Focus Y ({config.photo?.posY ?? 40}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={config.photo?.posY ?? 40}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            photo: prev.photo
                              ? { ...prev.photo, posY: Number(e.target.value) }
                              : prev.photo,
                          }))
                        }
                        className="std-range w-full"
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <label className="inline-flex items-center gap-1.5 text-ink-700">
                      <input
                        type="checkbox"
                        checked={Boolean(config.photo?.grayscale)}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            photo: prev.photo ? { ...prev.photo, grayscale: e.target.checked } : prev.photo,
                          }))
                        }
                        className="accent-maroon-800"
                      />
                      Editorial B&amp;W
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          photo: {
                            imageUrl: '',
                            secondaryImageUrl: '',
                            layoutMode: 'single',
                            frameShape: prev.photo?.frameShape || 'arch',
                            scale: 100,
                            posX: 50,
                            posY: 40,
                            grayscale: false,
                            visible: false,
                          },
                        }))
                      }
                      className="text-red-600 hover:underline"
                    >
                      Remove photos
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5 border-t border-ivory-200 pt-3">
              <p className="font-semibold text-maroon-900">Show / Hide Sections</p>
              {(
                [
                  ['showHeading', 'Top "Save the Date" heading'],
                  ['showIntro', 'Introductory line'],
                  ['showCoupleNames', 'Couple names'],
                  ['showDate', 'Wedding date'],
                  ['showCountdown', 'Live countdown badge'],
                  ['showMessage', 'Announcement message'],
                  ['showDayOfWeek', 'Day of the week'],
                  ['showTime', 'Event time'],
                  ['showVenue', 'Venue name'],
                  ['showAddress', 'Venue address & city'],
                  ['showFamilyNames', 'Family names'],
                  ['showContactDetails', 'Contact details'],
                  ['showFormalToFollow', 'Formal invitation to follow note'],
                  ['showAddToCalendar', 'Show "Add to Calendar" on guest page'],
                ] as Array<[keyof SaveTheDateCustomizationConfig['visibility'], string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-ivory-200 bg-ivory-50 px-3 py-2 text-[11px]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={
                      key === 'showCoupleNames' || key === 'showDate'
                        ? config.visibility[key] !== false
                        : Boolean(config.visibility[key])
                    }
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        visibility: { ...prev.visibility, [key]: e.target.checked },
                      }))
                    }
                    className="h-4 w-4 accent-maroon-800"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {tab === 'layout' && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 font-semibold text-maroon-900">Card Dimensions</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    ['portrait', 'Classic Portrait (5:7)'],
                    ['square', 'Instagram Post (1080×1080)'],
                    ['social-portrait', 'Social Portrait (1080×1350)'],
                    ['story', 'Story / WhatsApp (1080×1920)'],
                    ['landscape', 'Landscape (1920×1080)'],
                    ['custom', 'Custom Dimensions'],
                  ] as Array<[SaveTheDateOrientation, string]>
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        layout: { ...prev.layout, orientation: val },
                      }))
                    }
                    className={`rounded-lg border px-2 py-2 text-[11px] font-medium ${
                      config.layout.orientation === val
                        ? 'border-maroon-800 bg-maroon-800 text-white'
                        : 'border-ivory-300 bg-white text-ink-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {config.layout.orientation === 'custom' && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Input
                    label="Export Width (px)"
                    type="number"
                    min={600}
                    max={2400}
                    value={String(config.layout.customWidth || 1080)}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        layout: { ...prev.layout, customWidth: Number(e.target.value) || 1080 },
                      }))
                    }
                  />
                  <Input
                    label="Export Height (px)"
                    type="number"
                    min={600}
                    max={2400}
                    value={String(config.layout.customHeight || 1350)}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        layout: { ...prev.layout, customHeight: Number(e.target.value) || 1350 },
                      }))
                    }
                  />
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-ivory-200 bg-ivory-50 px-3 py-2 text-[11px]">
              <span>Include Invitation QR Code on Card / Export</span>
              <input
                type="checkbox"
                checked={Boolean(config.layout.showQrOnExport)}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, showQrOnExport: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-maroon-800"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-maroon-900">Date Display Style</span>
              <select
                value={config.layout.dateLayout}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    layout: {
                      ...prev.layout,
                      dateLayout: e.target.value as SaveTheDateCustomizationConfig['layout']['dateLayout'],
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
              >
                <option value="editorial-bar">Editorial Sidebars</option>
                <option value="split-columns">Split Columns</option>
                <option value="stacked-hero">Stacked Hero</option>
                <option value="pill-badge">Framed Pill Badge</option>
              </select>
            </label>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Horizontal Safe Margin</span>
                <span>{config.layout.paddingX}px</span>
              </span>
              <input
                type="range"
                min={20}
                max={60}
                value={config.layout.paddingX}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, paddingX: Number(e.target.value) },
                  }))
                }
                className="std-range w-full"
              />
            </label>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Vertical Safe Margin</span>
                <span>{config.layout.paddingY}px</span>
              </span>
              <input
                type="range"
                min={22}
                max={68}
                value={config.layout.paddingY}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, paddingY: Number(e.target.value) },
                  }))
                }
                className="std-range w-full"
              />
            </label>

            <label className="block">
              <span className="flex justify-between text-[11px] text-ink-700">
                <span>Vertical Offset</span>
                <span>{config.layout.contentOffsetY}px</span>
              </span>
              <input
                type="range"
                min={-30}
                max={30}
                value={config.layout.contentOffsetY}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, contentOffsetY: Number(e.target.value) },
                  }))
                }
                className="std-range w-full"
              />
            </label>
          </div>
        )}

        {tab === 'rsvp' && (
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-ivory-300 bg-ivory-50 p-3">
              <div>
                <p className="font-semibold text-maroon-900">Enable Early RSVP</p>
                <p className="text-[11px] text-ink-600">
                  Collect preliminary headcount without replacing final wedding RSVPs.
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Enable Early RSVP"
                checked={Boolean(formData.rsvpEnabled)}
                onChange={(e) => onChangeForm({ rsvpEnabled: e.target.checked })}
                className="h-4 w-4 accent-maroon-800"
              />
            </label>

            {formData.rsvpEnabled && (
              <div className="space-y-3 rounded-xl border border-ivory-200 bg-white p-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-maroon-900">Collection Mode</span>
                  <select
                    aria-label="RSVP Collection Mode"
                    value={formData.rsvpConfig?.mode || DEFAULT_SAVE_THE_DATE_RSVP_CONFIG.mode}
                    onChange={(e) =>
                      onChangeForm({
                        rsvpConfig: {
                          ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                          ...formData.rsvpConfig,
                          mode: e.target.value as SaveTheDateRsvpMode,
                        },
                      })
                    }
                    className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
                  >
                    <option value="QUICK">Quick Mode (Planning to Attend / Tentative / Unable)</option>
                    <option value="COUNT">Count Mode (Adults &amp; Children Headcount)</option>
                    <option value="CUSTOM">Custom Mode (Count + Custom Questions)</option>
                  </select>
                </label>

                {(
                  [
                    ['hideDeclineOption', 'Hide "Unable to Attend" option'],
                    ['allowPublicSubmissions', 'Allow public link submissions (Pending Host Review)'],
                    ['collectArrivalDate', 'Ask for expected arrival date'],
                    ['collectMessage', 'Collect guest wishes / message'],
                  ] as Array<[keyof typeof DEFAULT_SAVE_THE_DATE_RSVP_CONFIG, string]>
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-ivory-200 bg-ivory-50 px-3 py-2 text-[11px]"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean((formData.rsvpConfig || DEFAULT_SAVE_THE_DATE_RSVP_CONFIG)[field])}
                      onChange={(e) =>
                        onChangeForm({
                          rsvpConfig: {
                            ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                            ...formData.rsvpConfig,
                            [field]: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-maroon-800"
                    />
                  </label>
                ))}

                {formData.rsvpConfig?.mode === 'CUSTOM' && (
                  <div className="space-y-2 border-t border-ivory-200 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-maroon-900">Custom Questions</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeForm({
                            rsvpConfig: {
                              ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                              ...formData.rsvpConfig,
                              customQuestions: [
                                ...(formData.rsvpConfig?.customQuestions || []),
                                {
                                  id: `q-${Date.now()}`,
                                  label: 'Will you require airport/station pickup?',
                                  type: 'yes_no',
                                },
                              ],
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-ivory-300 px-2 py-1 text-[10px] font-medium text-maroon-900 hover:bg-ivory-50"
                      >
                        <Plus className="h-3 w-3" /> Add Question
                      </button>
                    </div>
                    {(formData.rsvpConfig?.customQuestions || []).map((q) => (
                      <div key={q.id} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={q.label}
                          onChange={(e) =>
                            onChangeForm({
                              rsvpConfig: {
                                ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                                ...formData.rsvpConfig,
                                customQuestions: (formData.rsvpConfig?.customQuestions || []).map((item) =>
                                  item.id === q.id ? { ...item, label: e.target.value } : item,
                                ),
                              },
                            })
                          }
                          className="h-8 flex-1 rounded border border-ivory-300 px-2 text-xs"
                        />
                        <select
                          value={q.type}
                          onChange={(e) =>
                            onChangeForm({
                              rsvpConfig: {
                                ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                                ...formData.rsvpConfig,
                                customQuestions: (formData.rsvpConfig?.customQuestions || []).map((item) =>
                                  item.id === q.id
                                    ? { ...item, type: e.target.value as 'text' | 'yes_no' }
                                    : item,
                                ),
                              },
                            })
                          }
                          className="h-8 rounded border border-ivory-300 bg-white px-1.5 text-[11px]"
                        >
                          <option value="yes_no">Yes/No</option>
                          <option value="text">Text</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeForm({
                              rsvpConfig: {
                                ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                                ...formData.rsvpConfig,
                                customQuestions: (formData.rsvpConfig?.customQuestions || []).filter(
                                  (item) => item.id !== q.id,
                                ),
                              },
                            })
                          }
                          aria-label="Remove custom question"
                          className="p-1 text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <Input
                  label="Confirmed Message"
                  value={
                    formData.rsvpConfig?.confirmAttendingMessage ??
                    DEFAULT_SAVE_THE_DATE_RSVP_CONFIG.confirmAttendingMessage
                  }
                  onChange={(e) =>
                    onChangeForm({
                      rsvpConfig: {
                        ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
                        ...formData.rsvpConfig,
                        confirmAttendingMessage: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50 p-3 text-[11px]">
              <span>Show &ldquo;View Formal Invitation&rdquo; CTA when event invitation is live</span>
              <input
                type="checkbox"
                checked={formData.showFormalInviteLink !== false}
                onChange={(e) => onChangeForm({ showFormalInviteLink: e.target.checked })}
                className="h-4 w-4 accent-maroon-800"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50 p-3 text-[11px]">
              <span>Show &ldquo;Add to Calendar&rdquo; button on guest invitation page</span>
              <input
                type="checkbox"
                checked={Boolean(config.visibility.showAddToCalendar)}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    visibility: { ...prev.visibility, showAddToCalendar: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-maroon-800"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
