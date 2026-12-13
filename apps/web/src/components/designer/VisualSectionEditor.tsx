'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Layers,
  Music,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  FontFamilyOption,
  GalleryPhotoRole,
  getDefaultRamMandirConfig,
  HostAccommodationEntry,
  HostTravelEntry,
  RAM_MANDIR_DEFAULT_PALETTE,
  ReorderableSectionKey,
  SectionBgKey,
  SectionPatternKind,
  TemplateCustomConfig,
  TemplateGalleryItem,
  TemplateImageSlot,
  TypographySlotConfig,
} from '@utsavly/shared';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';
import { Button, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

type EditorTabId =
  | 'layout'
  | 'colors'
  | 'backgrounds'
  | 'images'
  | 'typography'
  | 'decorations'
  | 'header-hero'
  | 'invitation'
  | 'gallery'
  | 'events'
  | 'travel'
  | 'countdown-venue'
  | 'animations'
  | 'audio-footer';

const EDITOR_TABS: Array<{ id: EditorTabId; label: string }> = [
  { id: 'layout', label: '1. Layout & Order' },
  { id: 'colors', label: '2. Theme & Colours' },
  { id: 'backgrounds', label: '3. Backgrounds' },
  { id: 'images', label: '4. Temple & Role Images' },
  { id: 'typography', label: '5. Typography' },
  { id: 'decorations', label: '6. Temple Decorations' },
  { id: 'header-hero', label: '7–8. Header & Hero' },
  { id: 'invitation', label: '9. Invitation Message' },
  { id: 'gallery', label: '10. Couple Gallery' },
  { id: 'events', label: '11. Wedding Events' },
  { id: 'travel', label: '12. Travel & Stay' },
  { id: 'countdown-venue', label: '13–14. Countdown & Venue' },
  { id: 'animations', label: '15. Animations' },
  { id: 'audio-footer', label: '16. Music & Footer' },
];

const COLOR_PRESETS: Array<{
  name: string;
  colors: Partial<TemplateCustomConfig['colors']>;
  paletteSync: Record<string, string>;
}> = [
  {
    name: 'Ram Mandir Saffron (Default)',
    colors: {
      primaryBackground: RAM_MANDIR_DEFAULT_PALETTE.ivory,
      secondaryBackground: RAM_MANDIR_DEFAULT_PALETTE.sandstone,
      sectionBackground: RAM_MANDIR_DEFAULT_PALETTE.lightSandstone,
      foreground: RAM_MANDIR_DEFAULT_PALETTE.darkBrown,
      headingColor: RAM_MANDIR_DEFAULT_PALETTE.templeRed,
      bodyTextColor: RAM_MANDIR_DEFAULT_PALETTE.text,
      coupleNameColor: RAM_MANDIR_DEFAULT_PALETTE.secondary,
      eventTitleColor: RAM_MANDIR_DEFAULT_PALETTE.secondary,
      borderColor: RAM_MANDIR_DEFAULT_PALETTE.accent,
      buttonColor: RAM_MANDIR_DEFAULT_PALETTE.primary,
      iconColor: RAM_MANDIR_DEFAULT_PALETTE.primary,
      decorativeColor: RAM_MANDIR_DEFAULT_PALETTE.accent,
    },
    paletteSync: {
      background: RAM_MANDIR_DEFAULT_PALETTE.ivory,
      surface: RAM_MANDIR_DEFAULT_PALETTE.lightSandstone,
      primary: RAM_MANDIR_DEFAULT_PALETTE.primary,
      secondary: RAM_MANDIR_DEFAULT_PALETTE.secondary,
      accent: RAM_MANDIR_DEFAULT_PALETTE.accent,
      text: RAM_MANDIR_DEFAULT_PALETTE.text,
    },
  },
  {
    name: 'Ayodhya Deep Kumkum & Sandstone',
    colors: {
      primaryBackground: '#FBF5EA',
      secondaryBackground: '#EAD6B3',
      sectionBackground: '#F4E8D2',
      foreground: '#3F221C',
      headingColor: '#7C2923',
      bodyTextColor: '#29221C',
      coupleNameColor: '#7C2923',
      eventTitleColor: '#A94F20',
      borderColor: '#B58A42',
      buttonColor: '#A94F20',
      iconColor: '#D97732',
      decorativeColor: '#B58A42',
    },
    paletteSync: {
      background: '#FBF5EA',
      surface: '#F4E8D2',
      primary: '#A94F20',
      secondary: '#7C2923',
      accent: '#B58A42',
      text: '#29221C',
    },
  },
  {
    name: 'Sacred Tulsi & Antique Gold',
    colors: {
      primaryBackground: '#F9F4E8',
      secondaryBackground: '#E7DAC0',
      sectionBackground: '#F3EBDA',
      foreground: '#2C3B2D',
      headingColor: '#386044',
      bodyTextColor: '#29221C',
      coupleNameColor: '#386044',
      eventTitleColor: '#A94F20',
      borderColor: '#B58A42',
      buttonColor: '#386044',
      iconColor: '#D97732',
      decorativeColor: '#B58A42',
    },
    paletteSync: {
      background: '#F9F4E8',
      surface: '#F3EBDA',
      primary: '#386044',
      secondary: '#A94F20',
      accent: '#B58A42',
      text: '#29221C',
    },
  },
];

const FONT_OPTIONS: FontFamilyOption[] = [
  'Cormorant Garamond',
  'Playfair Display',
  'Plus Jakarta Sans',
  'Inter',
  'Noto Serif Devanagari',
  'Noto Sans Devanagari',
];

const SECTION_LABELS: Record<ReorderableSectionKey, string> = {
  hero: 'Hero (Temple Arch)',
  invitation: 'Invitation Message',
  countdown: 'Wedding Countdown',
  gallery: 'Couple Photography',
  events: 'Wedding Events',
  travel: 'Travel & Accommodation',
  venue: 'Venue & Directions',
  rsvp: 'Guest RSVP',
  wishlist: 'Gift Wishlist',
  announcements: 'Announcements',
};

const BG_SECTIONS: Array<{ key: SectionBgKey; label: string }> = [
  { key: 'opening', label: 'Opening Temple Screen' },
  { key: 'hero', label: 'Hero Section' },
  { key: 'invitation', label: 'Invitation Message' },
  { key: 'gallery', label: 'Couple Gallery' },
  { key: 'events', label: 'Wedding Events' },
  { key: 'travel', label: 'Travel & Stay' },
  { key: 'countdown', label: 'Countdown' },
  { key: 'venue', label: 'Venue' },
  { key: 'footer', label: 'Final Footer' },
];

const IMAGE_SLOTS: Array<{
  key: keyof TemplateCustomConfig['images'];
  label: string;
}> = [
  { key: 'templeBackground', label: 'Temple Entrance Background' },
  { key: 'couplePhoto', label: 'Couple Portrait' },
  { key: 'bridePhoto', label: 'Bride Portrait' },
  { key: 'groomPhoto', label: 'Groom Portrait' },
  { key: 'headerImage', label: 'Header Banner Image' },
  { key: 'footerImage', label: 'Footer Couple Image' },
  { key: 'venueImage', label: 'Venue Photograph' },
  { key: 'sideDecorImage', label: 'Side Pillar / Decor Asset' },
  { key: 'centerIllustrationImage', label: 'Center Illustration / Crest' },
  { key: 'floralOrnamentImage', label: 'Floral Ornament Asset' },
  { key: 'templeElementImage', label: 'Temple Arch / Shikhara Asset' },
];

export function VisualSectionEditor({
  activeEventId,
  config,
  onChange,
  onSyncPalette,
  visibleSections,
  onChangeVisibleSections,
  functions,
}: {
  activeEventId: string;
  config: TemplateCustomConfig;
  onChange: (next: TemplateCustomConfig) => void;
  onSyncPalette: (nextPalette: Record<string, string>) => void;
  visibleSections: Record<string, boolean>;
  onChangeVisibleSections: (next: Record<string, boolean>) => void;
  functions: InvitationFunctionView[];
}) {
  const [activeTab, setActiveTab] = useState<EditorTabId>('colors');
  const [selectedBgKey, setSelectedBgKey] = useState<SectionBgKey>('hero');
  const [uploadBusy, setUploadBusy] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploadAsset = async (
    file: File,
    purpose: string,
    acceptAudio = false,
  ): Promise<string | null> => {
    setUploadError(null);
    const validImages = ['image/jpeg', 'image/png', 'image/webp'];
    const validAudio = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-wav'];
    const isAllowed = acceptAudio
      ? validAudio.includes(file.type)
      : validImages.includes(file.type);
    if (!isAllowed) {
      setUploadError(
        acceptAudio
          ? 'Unsupported audio format. Upload MP3, M4A, OGG, or WAV.'
          : 'Unsupported image format. Upload JPG, PNG, or WebP.',
      );
      return null;
    }
    const maxBytes = acceptAudio ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setUploadError(`File exceeds ${acceptAudio ? 10 : 5} MB upload limit.`);
      return null;
    }
    setUploadBusy(purpose);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('eventId', activeEventId);
      fd.append('purpose', purpose);
      const res = await apiFetch<{ publicUrl: string }>('/media/upload', {
        method: 'POST',
        isFormData: true,
        body: fd,
      });
      return res.publicUrl;
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
      return null;
    } finally {
      setUploadBusy(null);
    }
  };

  const updateSlot = (
    key: keyof TemplateCustomConfig['images'],
    patch: Partial<TemplateImageSlot>,
  ) => {
    onChange({
      ...config,
      images: {
        ...config.images,
        [key]: { ...config.images[key], ...patch },
      },
    });
  };

  const moveSectionOrder = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.sectionOrder.length) return;
    const nextOrder = [...config.sectionOrder];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    onChange({ ...config, sectionOrder: nextOrder });
  };

  const updateTypo = (
    slot: keyof TemplateCustomConfig['typography'],
    patch: Partial<TypographySlotConfig>,
  ) => {
    onChange({
      ...config,
      typography: {
        ...config.typography,
        [slot]: { ...config.typography[slot], ...patch },
      },
    });
  };

  const currentBg = config.backgrounds[selectedBgKey];

  return (
    <div className="space-y-4 rounded-2xl border border-amber-300/70 bg-amber-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-700" />
          <h2 className="text-sm font-semibold text-maroon-900">
            Ram Mandir Visual Section Editor (16 Controls)
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            const def = getDefaultRamMandirConfig();
            onChange(def);
            onSyncPalette(COLOR_PRESETS[0].paletteSync);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 bg-white px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-ivory-100"
        >
          <RotateCcw className="h-3 w-3" /> Reset Theme Defaults
        </button>
      </div>

      {/* Section Navigation Pills */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Visual editor sections">
        {EDITOR_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-maroon-800 text-white shadow-sm'
                : 'border border-ivory-300 bg-white text-ink-800 hover:bg-ivory-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {uploadError && (
        <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
          {uploadError}
        </div>
      )}

      {/* 1. Template & Section Layout / Reordering */}
      {activeTab === 'layout' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-maroon-900">
            <Layers className="h-3.5 w-3.5" /> Section Visibility &amp; Ordering
          </p>
          <div className="space-y-1.5">
            {config.sectionOrder.map((key, idx) => (
              <div
                key={key}
                className="flex items-center justify-between gap-2 rounded-lg border border-ivory-200 bg-ivory-50/70 px-3 py-2 text-xs"
              >
                <label className="flex cursor-pointer items-center gap-2 font-medium text-ink-900">
                  <input
                    type="checkbox"
                    checked={
                      key === 'invitation'
                        ? visibleSections.story !== false
                        : key === 'events'
                          ? visibleSections.functions !== false
                          : visibleSections[key] !== false
                    }
                    onChange={(e) => {
                      const mappedKey =
                        key === 'invitation'
                          ? 'story'
                          : key === 'events'
                            ? 'functions'
                            : key;
                      onChangeVisibleSections({
                        ...visibleSections,
                        [mappedKey]: e.target.checked,
                      });
                    }}
                    className="h-4 w-4 accent-maroon-800"
                  />
                  <span>{SECTION_LABELS[key]}</span>
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSectionOrder(idx, -1)}
                    aria-label={`Move ${SECTION_LABELS[key]} up`}
                    className="rounded border border-ivory-300 bg-white p-1 disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === config.sectionOrder.length - 1}
                    onClick={() => moveSectionOrder(idx, 1)}
                    aria-label={`Move ${SECTION_LABELS[key]} down`}
                    className="rounded border border-ivory-300 bg-white p-1 disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            {(['opening', 'footer', 'contacts'] as const).map((extraKey) => (
              <label key={extraKey} className="flex items-center gap-2 capitalize">
                <input
                  type="checkbox"
                  checked={visibleSections[extraKey] !== false}
                  onChange={(e) =>
                    onChangeVisibleSections({
                      ...visibleSections,
                      [extraKey]: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-maroon-800"
                />
                Show {extraKey}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 2. Theme & Colours */}
      {activeTab === 'colors' && (
        <div className="space-y-4 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-maroon-900">
              <Palette className="h-3.5 w-3.5" /> Colour Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    onChange({
                      ...config,
                      colors: { ...config.colors, ...preset.colors },
                    });
                    onSyncPalette(preset.paletteSync);
                  }}
                  className="rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 py-1.5 text-[11px] font-medium hover:bg-ivory-100"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {(
              [
                ['primaryBackground', 'Primary Bg'],
                ['secondaryBackground', 'Sandstone Bg'],
                ['sectionBackground', 'Card Surface'],
                ['foreground', 'Footer / Deep'],
                ['headingColor', 'Heading Colour'],
                ['bodyTextColor', 'Body Text'],
                ['coupleNameColor', 'Couple Names'],
                ['eventTitleColor', 'Event Titles'],
                ['borderColor', 'Gold Border'],
                ['buttonColor', 'Saffron Button'],
                ['iconColor', 'Icon Colour'],
                ['decorativeColor', 'Decor Accent'],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="space-y-1">
                <span className="block text-[11px] font-medium text-ink-700">{label}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label={label}
                    value={config.colors[field]}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        colors: { ...config.colors, [field]: e.target.value },
                      })
                    }
                    className="h-8 w-9 shrink-0 cursor-pointer rounded border border-ivory-300"
                  />
                  <input
                    type="text"
                    aria-label={`${label} HEX`}
                    value={config.colors[field]}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        colors: { ...config.colors, [field]: e.target.value },
                      })
                    }
                    className="w-full rounded border border-ivory-300 px-1.5 py-1 text-[11px] font-mono"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-ivory-200 pt-3">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={config.colors.gradientEnabled}
                onChange={(e) =>
                  onChange({
                    ...config,
                    colors: { ...config.colors, gradientEnabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
              Enable Ambient Gradient Overlay
            </label>
            {config.colors.gradientEnabled && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span>From</span>
                  <input
                    type="color"
                    value={config.colors.gradientFrom}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        colors: { ...config.colors, gradientFrom: e.target.value },
                      })
                    }
                    className="h-8 w-full rounded border"
                  />
                </label>
                <label className="space-y-1">
                  <span>To</span>
                  <input
                    type="color"
                    value={config.colors.gradientTo}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        colors: { ...config.colors, gradientTo: e.target.value },
                      })
                    }
                    className="h-8 w-full rounded border"
                  />
                </label>
                <label className="space-y-1">
                  <span>Opacity ({config.colors.gradientOpacity}%)</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={config.colors.gradientOpacity}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        colors: { ...config.colors, gradientOpacity: Number(e.target.value) },
                      })
                    }
                    className="w-full"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Backgrounds */}
      {activeTab === 'backgrounds' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div>
            <label htmlFor="rma-bg-section" className="text-xs font-semibold text-ink-800">
              Section to Customize
            </label>
            <select
              id="rma-bg-section"
              value={selectedBgKey}
              onChange={(e) => setSelectedBgKey(e.target.value as SectionBgKey)}
              className="mt-1 min-h-[38px] w-full rounded-xl border border-ivory-300 px-3 text-xs"
            >
              {BG_SECTIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="rma-bg-mode" className="text-[11px] font-medium text-ink-700">
                Background Type
              </label>
              <select
                id="rma-bg-mode"
                value={currentBg.mode}
                onChange={(e) =>
                  onChange({
                    ...config,
                    backgrounds: {
                      ...config.backgrounds,
                      [selectedBgKey]: {
                        ...currentBg,
                        mode: e.target.value as typeof currentBg.mode,
                      },
                    },
                  })
                }
                className="mt-1 min-h-[36px] w-full rounded-lg border border-ivory-300 px-2 text-xs"
              >
                <option value="default">Theme Default</option>
                <option value="solid">Solid Colour</option>
                <option value="gradient">Gradient</option>
                <option value="pattern">Sandstone / Temple Pattern</option>
                <option value="image">Custom Photograph</option>
              </select>
            </div>

            <div>
              <label htmlFor="rma-bg-pattern" className="text-[11px] font-medium text-ink-700">
                Traditional Pattern
              </label>
              <select
                id="rma-bg-pattern"
                value={currentBg.pattern}
                onChange={(e) =>
                  onChange({
                    ...config,
                    backgrounds: {
                      ...config.backgrounds,
                      [selectedBgKey]: {
                        ...currentBg,
                        pattern: e.target.value as SectionPatternKind,
                      },
                    },
                  })
                }
                className="mt-1 min-h-[36px] w-full rounded-lg border border-ivory-300 px-2 text-xs"
              >
                <option value="none">None</option>
                <option value="sandstone">Sandstone Grain</option>
                <option value="nagara-carving">Nagara Stone Carving</option>
                <option value="lotus-mandala">Lotus Mandala</option>
                <option value="rangoli">Rangoli Motif</option>
              </select>
            </div>
          </div>

          {currentBg.mode === 'solid' && (
            <label className="flex items-center gap-2 text-xs">
              <span>Solid Colour:</span>
              <input
                type="color"
                value={currentBg.solidColor}
                onChange={(e) =>
                  onChange({
                    ...config,
                    backgrounds: {
                      ...config.backgrounds,
                      [selectedBgKey]: { ...currentBg, solidColor: e.target.value },
                    },
                  })
                }
                className="h-8 w-12 rounded border"
              />
            </label>
          )}

          {currentBg.mode === 'gradient' && (
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span>From</span>
                <input
                  type="color"
                  value={currentBg.gradientFrom}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      backgrounds: {
                        ...config.backgrounds,
                        [selectedBgKey]: { ...currentBg, gradientFrom: e.target.value },
                      },
                    })
                  }
                  className="h-8 w-full rounded border"
                />
              </label>
              <label className="space-y-1">
                <span>To</span>
                <input
                  type="color"
                  value={currentBg.gradientTo}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      backgrounds: {
                        ...config.backgrounds,
                        [selectedBgKey]: { ...currentBg, gradientTo: e.target.value },
                      },
                    })
                  }
                  className="h-8 w-full rounded border"
                />
              </label>
              <label className="space-y-1">
                <span>Direction</span>
                <select
                  value={currentBg.gradientDirection}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      backgrounds: {
                        ...config.backgrounds,
                        [selectedBgKey]: {
                          ...currentBg,
                          gradientDirection: e.target.value as 'to-b' | 'to-br' | 'to-r',
                        },
                      },
                    })
                  }
                  className="h-8 w-full rounded border px-1"
                >
                  <option value="to-b">Vertical</option>
                  <option value="to-br">Diagonal</option>
                  <option value="to-r">Horizontal</option>
                </select>
              </label>
            </div>
          )}

          {currentBg.mode === 'image' && (
            <div className="space-y-2">
              <Input
                label="Background Image URL"
                value={currentBg.imageUrl}
                onChange={(e) =>
                  onChange({
                    ...config,
                    backgrounds: {
                      ...config.backgrounds,
                      [selectedBgKey]: { ...currentBg, imageUrl: e.target.value },
                    },
                  })
                }
                placeholder="/uploads/... or https://..."
              />
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ivory-300 bg-ivory-50 px-3 py-1.5 text-xs font-medium hover:bg-ivory-100">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadBusy === `bg-${selectedBgKey}` ? 'Uploading…' : 'Upload Background'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const url = await uploadAsset(file, `bg-${selectedBgKey}`);
                      if (url) {
                        onChange({
                          ...config,
                          backgrounds: {
                            ...config.backgrounds,
                            [selectedBgKey]: { ...currentBg, mode: 'image', imageUrl: url },
                          },
                        });
                      }
                    }}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <span>Overlay ({currentBg.overlayOpacity}%):</span>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={currentBg.overlayOpacity}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        backgrounds: {
                          ...config.backgrounds,
                          [selectedBgKey]: {
                            ...currentBg,
                            overlayOpacity: Number(e.target.value),
                          },
                        },
                      })
                    }
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Images */}
      {activeTab === 'images' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-maroon-900">
            <ImageIcon className="h-3.5 w-3.5" /> Replaceable Temple, Couple &amp; Decorative Images
          </p>
          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {IMAGE_SLOTS.map(({ key, label }) => {
              const slot = config.images[key];
              return (
                <div key={key} className="space-y-2 rounded-lg border border-ivory-200 bg-ivory-50/60 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-900">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-ivory-300 bg-white px-2 py-1 text-[11px] font-medium hover:bg-ivory-100">
                        <Upload className="h-3 w-3" />
                        <span>{uploadBusy === `slot-${key}` ? 'Uploading…' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const url = await uploadAsset(file, `slot-${key}`);
                            if (url) updateSlot(key, { url });
                          }}
                        />
                      </label>
                      {slot.url && (
                        <button
                          type="button"
                          onClick={() => updateSlot(key, { url: '' })}
                          aria-label={`Remove ${label}`}
                          className="rounded border border-red-200 bg-white p-1 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <Input
                    label=""
                    value={slot.url}
                    onChange={(e) => updateSlot(key, { url: e.target.value })}
                    placeholder="Paste image URL or upload JPG/PNG/WebP"
                  />
                  {slot.url && (
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <label>
                        <span>Fit</span>
                        <select
                          value={slot.fitMode}
                          onChange={(e) =>
                            updateSlot(key, { fitMode: e.target.value as 'fill' | 'fit' })
                          }
                          className="mt-0.5 w-full rounded border bg-white px-1 py-1"
                        >
                          <option value="fill">Fill (Cover)</option>
                          <option value="fit">Fit (Contain)</option>
                        </select>
                      </label>
                      <label>
                        <span>Zoom ({slot.zoom.toFixed(1)}x)</span>
                        <input
                          type="range"
                          min={1}
                          max={2.5}
                          step={0.1}
                          value={slot.zoom}
                          onChange={(e) => updateSlot(key, { zoom: Number(e.target.value) })}
                          className="mt-1.5 w-full"
                        />
                      </label>
                      <label>
                        <span>Opacity ({slot.opacity}%)</span>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={slot.opacity}
                          onChange={(e) => updateSlot(key, { opacity: Number(e.target.value) })}
                          className="mt-1.5 w-full"
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Typography */}
      {activeTab === 'typography' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-maroon-900">
            <Type className="h-3.5 w-3.5" /> Indian Wedding &amp; Devanagari Typography
          </p>
          {(
            [
              ['coupleName', 'Couple Names'],
              ['heading', 'Section Headings'],
              ['body', 'Body & Message Text'],
              ['eventTitle', 'Event Card Titles'],
            ] as const
          ).map(([slotKey, label]) => {
            const slot = config.typography[slotKey];
            return (
              <div key={slotKey} className="space-y-2 rounded-lg border border-ivory-200 p-2.5">
                <span className="text-xs font-semibold text-ink-900">{label}</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <select
                    aria-label={`${label} font`}
                    value={slot.fontFamily}
                    onChange={(e) =>
                      updateTypo(slotKey, { fontFamily: e.target.value as FontFamilyOption })
                    }
                    className="rounded-lg border border-ivory-300 px-2 py-1.5"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${label} weight`}
                    value={slot.fontWeight}
                    onChange={(e) =>
                      updateTypo(slotKey, {
                        fontWeight: e.target.value as TypographySlotConfig['fontWeight'],
                      })
                    }
                    className="rounded-lg border border-ivory-300 px-2 py-1.5"
                  >
                    <option value="400">Regular (400)</option>
                    <option value="500">Medium (500)</option>
                    <option value="600">Semi-Bold (600)</option>
                    <option value="700">Bold (700)</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <label>
                    <span>Scale ({slot.fontSizeScale.toFixed(2)}x)</span>
                    <input
                      type="range"
                      min={0.8}
                      max={1.35}
                      step={0.05}
                      value={slot.fontSizeScale}
                      onChange={(e) =>
                        updateTypo(slotKey, { fontSizeScale: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </label>
                  <label>
                    <span>Tracking</span>
                    <select
                      value={slot.letterSpacing}
                      onChange={(e) =>
                        updateTypo(slotKey, {
                          letterSpacing: e.target.value as TypographySlotConfig['letterSpacing'],
                        })
                      }
                      className="mt-0.5 w-full rounded border px-1 py-1"
                    >
                      <option value="tight">Tight</option>
                      <option value="normal">Normal</option>
                      <option value="wide">Wide</option>
                      <option value="wider">Wider</option>
                    </select>
                  </label>
                  <label>
                    <span>Align</span>
                    <select
                      value={slot.align}
                      onChange={(e) =>
                        updateTypo(slotKey, {
                          align: e.target.value as TypographySlotConfig['align'],
                        })
                      }
                      className="mt-0.5 w-full rounded border px-1 py-1"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. Architectural Temple Decorations */}
      {activeTab === 'decorations' && (
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-ivory-300 bg-white p-3.5 text-xs">
          {(
            [
              ['templeArch', 'Nagara Temple Arch'],
              ['carvedPillars', 'Carved Sandstone Pillars'],
              ['decorativeBorders', 'Decorative Borders'],
              ['floralOrnaments', 'Marigold & Floral Garlands'],
              ['lotusMotifs', 'Lotus Dividers'],
              ['diyaGlow', 'Sacred Diya Glow'],
              ['templeBells', 'Temple Bells (Ghanta)'],
              ['rangoliPatterns', 'Rangoli Corner Motifs'],
              ['weddingMotifs', 'Ceremonial Monogram Crest'],
              ['heroShowPhoto', 'Show Photo in Hero Arch'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-ivory-200 px-2.5 py-2"
            >
              <input
                type="checkbox"
                checked={config.decorations[key]}
                onChange={(e) =>
                  onChange({
                    ...config,
                    decorations: { ...config.decorations, [key]: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      )}

      {/* 7-8. Header & Hero */}
      {activeTab === 'header-hero' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <Input
            label="Header Sacred Mantra / Tagline (Hindi or English)"
            value={config.content.headerTagline}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, headerTagline: e.target.value },
              })
            }
          />
          <Input
            label="Opening Blessing Line"
            value={config.content.openingBlurb}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, openingBlurb: e.target.value },
              })
            }
          />
          <Input
            label="Opening Invitation Subtitle"
            value={config.content.openingSubBlurb}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, openingSubBlurb: e.target.value },
              })
            }
          />
          <Input
            label="Opening Button Label"
            value={config.content.openingCtaLabel}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, openingCtaLabel: e.target.value },
              })
            }
          />
          <Textarea
            label="Hero Short Invitation Note (optional)"
            value={config.content.heroShortMessage}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, heroShortMessage: e.target.value },
              })
            }
          />
        </div>
      )}

      {/* 9. Invitation Message & Parents */}
      {activeTab === 'invitation' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <Input
            label="Section Heading"
            value={config.content.invitationHeading}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, invitationHeading: e.target.value },
              })
            }
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              label="Bride Full Name"
              value={config.content.brideFullName}
              onChange={(e) =>
                onChange({
                  ...config,
                  content: { ...config.content, brideFullName: e.target.value },
                })
              }
              placeholder="Defaults to event primary honoree"
            />
            <Input
              label="Groom Full Name"
              value={config.content.groomFullName}
              onChange={(e) =>
                onChange({
                  ...config,
                  content: { ...config.content, groomFullName: e.target.value },
                })
              }
              placeholder="Defaults to event secondary honoree"
            />
          </div>
          <Input
            label="Bride's Parents Details"
            value={config.content.brideParents}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, brideParents: e.target.value },
              })
            }
            placeholder="e.g., Daughter of Smt. Meera & Shri Rajesh Sharma"
          />
          <Input
            label="Groom's Parents Details"
            value={config.content.groomParents}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, groomParents: e.target.value },
              })
            }
            placeholder="e.g., Son of Smt. Sunita & Shri Anil Verma"
          />
        </div>
      )}

      {/* 10. Couple Gallery */}
      {activeTab === 'gallery' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-maroon-900">
              Couple &amp; Pre-Wedding Photography ({config.galleryItems.length})
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-maroon-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-maroon-700">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadBusy === 'gallery' ? 'Uploading…' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const url = await uploadAsset(file, 'gallery');
                  if (url) {
                    const nextItem: TemplateGalleryItem = {
                      id: `gal-${Date.now().toString(36)}`,
                      url,
                      caption: '',
                      role: 'couple',
                      focalX: 50,
                      focalY: 35,
                      zoom: 1,
                      fitMode: 'fill',
                      opacity: 100,
                    };
                    onChange({
                      ...config,
                      galleryItems: [...config.galleryItems, nextItem],
                    });
                  }
                }}
              />
            </label>
          </div>

          {config.galleryItems.length === 0 ? (
            <p className="text-xs text-ink-600">
              No gallery photographs added yet. Section hides automatically until photos are added.
            </p>
          ) : (
            <div className="space-y-2.5">
              {config.galleryItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-lg border border-ivory-200 bg-ivory-50/70 p-2.5"
                >
                  <img
                    src={item.url}
                    alt={item.caption || 'Gallery item'}
                    className="h-16 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex gap-1.5">
                      <select
                        value={item.role}
                        onChange={(e) => {
                          const next = [...config.galleryItems];
                          next[idx] = { ...item, role: e.target.value as GalleryPhotoRole };
                          onChange({ ...config, galleryItems: next });
                        }}
                        className="rounded border bg-white px-2 py-1 text-xs"
                      >
                        <option value="couple">Couple</option>
                        <option value="bride">Bride</option>
                        <option value="groom">Groom</option>
                        <option value="pre-wedding">Pre-Wedding</option>
                        <option value="gallery">Gallery</option>
                      </select>
                      <input
                        type="text"
                        value={item.caption}
                        onChange={(e) => {
                          const next = [...config.galleryItems];
                          next[idx] = { ...item, caption: e.target.value };
                          onChange({ ...config, galleryItems: next });
                        }}
                        placeholder="Optional caption"
                        className="min-w-0 flex-1 rounded border bg-white px-2 py-1 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...config.galleryItems];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          onChange({ ...config, galleryItems: next });
                        }}
                        className="rounded border bg-white px-1.5 py-0.5 disabled:opacity-40"
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        disabled={idx === config.galleryItems.length - 1}
                        onClick={() => {
                          const next = [...config.galleryItems];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          onChange({ ...config, galleryItems: next });
                        }}
                        className="rounded border bg-white px-1.5 py-0.5 disabled:opacity-40"
                      >
                        Down
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            galleryItems: config.galleryItems.filter((_, i) => i !== idx),
                          })
                        }
                        className="ml-auto text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 11. Wedding Events Per-Card Images & Backgrounds */}
      {activeTab === 'events' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-maroon-900">
              Event Card Photo &amp; Background Overrides
            </span>
            <Link href="/dashboard/functions" className="text-xs font-semibold text-maroon-800 underline">
              Manage / Reorder Functions
            </Link>
          </div>
          {functions.length === 0 ? (
            <p className="text-xs text-ink-600">No wedding functions configured yet.</p>
          ) : (
            <div className="space-y-2.5">
              {functions.map((fn) => {
                const ov = config.eventOverrides[fn.id] || {};
                const updateOv = (patch: Partial<typeof ov>) =>
                  onChange({
                    ...config,
                    eventOverrides: {
                      ...config.eventOverrides,
                      [fn.id]: { ...ov, ...patch },
                    },
                  });
                return (
                  <div key={fn.id} className="space-y-2 rounded-lg border border-ivory-200 p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink-900">{fn.title}</span>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded border bg-ivory-50 px-2 py-1 text-[11px]">
                        <Upload className="h-3 w-3" />
                        <span>{uploadBusy === `fn-${fn.id}` ? 'Uploading…' : 'Event Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const url = await uploadAsset(file, `fn-${fn.id}`);
                            if (url) updateOv({ imageUrl: url });
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={ov.imageUrl || ''}
                      onChange={(e) => updateOv({ imageUrl: e.target.value })}
                      placeholder="Event photo URL (optional)"
                      className="w-full rounded border border-ivory-300 px-2 py-1 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <span>Card Tint:</span>
                      <input
                        type="color"
                        value={ov.backgroundColor || config.colors.sectionBackground}
                        onChange={(e) => updateOv({ backgroundColor: e.target.value })}
                        className="h-7 w-10 rounded border"
                      />
                      {ov.backgroundColor && (
                        <button
                          type="button"
                          onClick={() => updateOv({ backgroundColor: undefined, imageUrl: undefined })}
                          className="text-[11px] text-ink-600 underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 12. Structured Travel & Accommodation */}
      {activeTab === 'travel' && (
        <div className="space-y-4 rounded-xl border border-ivory-300 bg-white p-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-maroon-900">
                Travel Entries ({config.travelEntries.length})
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const next: HostTravelEntry = {
                    id: `trv-${Date.now().toString(36)}`,
                    transportMode: 'FLIGHT',
                    transportName: '',
                    carrierNumber: '',
                    departureLocation: '',
                    arrivalLocation: '',
                    departureDate: '',
                    departureTime: '',
                    arrivalDate: '',
                    arrivalTime: '',
                    travellersCount: 2,
                    instructions: '',
                    mapUrl: '',
                  };
                  onChange({ ...config, travelEntries: [...config.travelEntries, next] });
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Travel Entry
              </Button>
            </div>

            {config.travelEntries.map((entry, idx) => {
              const patchEntry = (patch: Partial<HostTravelEntry>) => {
                const next = [...config.travelEntries];
                next[idx] = { ...entry, ...patch };
                onChange({ ...config, travelEntries: next });
              };
              return (
                <div key={entry.id} className="space-y-2 rounded-lg border border-ivory-200 bg-ivory-50/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={entry.transportMode}
                      onChange={(e) =>
                        patchEntry({
                          transportMode: e.target.value as HostTravelEntry['transportMode'],
                        })
                      }
                      className="rounded border bg-white px-2 py-1"
                    >
                      <option value="FLIGHT">Flight</option>
                      <option value="TRAIN">Train</option>
                      <option value="BUS">Bus</option>
                      <option value="CAR">Car</option>
                      <option value="OTHER">Other</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          travelEntries: config.travelEntries.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={entry.transportName}
                      onChange={(e) => patchEntry({ transportName: e.target.value })}
                      placeholder="Airline / Train / Coach Name"
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="text"
                      value={entry.carrierNumber}
                      onChange={(e) => patchEntry({ carrierNumber: e.target.value })}
                      placeholder="Flight / Train / Bus No."
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="text"
                      value={entry.departureLocation}
                      onChange={(e) => patchEntry({ departureLocation: e.target.value })}
                      placeholder="Departure Location"
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="text"
                      value={entry.arrivalLocation}
                      onChange={(e) => patchEntry({ arrivalLocation: e.target.value })}
                      placeholder="Arrival Location"
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="date"
                      value={entry.departureDate}
                      onChange={(e) => patchEntry({ departureDate: e.target.value })}
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="text"
                      value={entry.departureTime}
                      onChange={(e) => patchEntry({ departureTime: e.target.value })}
                      placeholder="Departure Time (e.g. 09:30 AM)"
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="date"
                      value={entry.arrivalDate}
                      onChange={(e) => patchEntry({ arrivalDate: e.target.value })}
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="text"
                      value={entry.arrivalTime}
                      onChange={(e) => patchEntry({ arrivalTime: e.target.value })}
                      placeholder="Arrival Time (e.g. 12:15 PM)"
                      className="rounded border bg-white px-2 py-1"
                    />
                  </div>
                  <input
                    type="text"
                    value={entry.instructions}
                    onChange={(e) => patchEntry({ instructions: e.target.value })}
                    placeholder="Additional travel instructions"
                    className="w-full rounded border bg-white px-2 py-1"
                  />
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-ivory-200 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-maroon-900">
                Accommodations ({config.accommodations.length})
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const next: HostAccommodationEntry = {
                    id: `acc-${Date.now().toString(36)}`,
                    hotelName: '',
                    hotelAddress: '',
                    checkInDate: '',
                    checkInTime: '14:00',
                    checkOutDate: '',
                    roomsCount: 1,
                    guestsCount: 2,
                    contactDetails: '',
                    mapUrl: '',
                  };
                  onChange({ ...config, accommodations: [...config.accommodations, next] });
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Hotel / Stay
              </Button>
            </div>

            {config.accommodations.map((acc, idx) => {
              const patchAcc = (patch: Partial<HostAccommodationEntry>) => {
                const next = [...config.accommodations];
                next[idx] = { ...acc, ...patch };
                onChange({ ...config, accommodations: next });
              };
              return (
                <div key={acc.id} className="space-y-2 rounded-lg border border-ivory-200 bg-ivory-50/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={acc.hotelName}
                      onChange={(e) => patchAcc({ hotelName: e.target.value })}
                      placeholder="Hotel Name"
                      className="flex-1 rounded border bg-white px-2 py-1 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          accommodations: config.accommodations.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    value={acc.hotelAddress}
                    onChange={(e) => patchAcc({ hotelAddress: e.target.value })}
                    placeholder="Hotel Full Address"
                    className="w-full rounded border bg-white px-2 py-1"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="date"
                      value={acc.checkInDate}
                      onChange={(e) => patchAcc({ checkInDate: e.target.value })}
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="date"
                      value={acc.checkOutDate}
                      onChange={(e) => patchAcc({ checkOutDate: e.target.value })}
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="text"
                      value={acc.contactDetails}
                      onChange={(e) => patchAcc({ contactDetails: e.target.value })}
                      placeholder="Hospitality Contact / Phone"
                      className="rounded border bg-white px-2 py-1"
                    />
                    <input
                      type="url"
                      value={acc.mapUrl || ''}
                      onChange={(e) => patchAcc({ mapUrl: e.target.value })}
                      placeholder="Google Maps Link"
                      className="rounded border bg-white px-2 py-1"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 13-14. Countdown & Venue */}
      {activeTab === 'countdown-venue' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5">
          <Input
            label="Countdown Title"
            value={config.content.countdownTitle}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, countdownTitle: e.target.value },
              })
            }
          />
          <Input
            label="Custom Muhurat / Countdown ISO Date-Time (optional)"
            value={config.content.countdownTargetDate}
            onChange={(e) =>
              onChange({
                ...config,
                content: { ...config.content, countdownTargetDate: e.target.value },
              })
            }
            placeholder="YYYY-MM-DDTHH:MM:SSZ (defaults to Main Wedding Date)"
          />
          <div className="border-t border-ivory-200 pt-2">
            <Input
              label="Venue Photograph URL"
              value={config.images.venueImage.url}
              onChange={(e) => updateSlot('venueImage', { url: e.target.value })}
              placeholder="/uploads/... or https://..."
            />
            <Link
              href="/dashboard/settings"
              className="mt-2 inline-block text-xs font-semibold text-maroon-800 underline"
            >
              Edit Venue Addresses &amp; Directions in Event Settings →
            </Link>
          </div>
        </div>
      )}

      {/* 15. Animations */}
      {activeTab === 'animations' && (
        <div className="space-y-2 rounded-xl border border-ivory-300 bg-white p-3.5 text-xs">
          {(
            [
              ['enabled', 'Enable Traditional Animations'],
              ['openingReveal', 'Opening Temple Frame Reveal'],
              ['scrollReveal', 'Gentle Scroll Fade-In Reveals'],
              ['diyaGlow', 'Subtle Warm Diya Glow'],
              ['floatingPetals', 'Gentle Floating Marigold Petals'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between rounded-lg border border-ivory-200 px-3 py-2"
            >
              <span className="font-medium text-ink-900">{label}</span>
              <input
                type="checkbox"
                checked={config.animations[key]}
                onChange={(e) =>
                  onChange({
                    ...config,
                    animations: { ...config.animations, [key]: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
            </label>
          ))}
        </div>
      )}

      {/* 16. Music & Audio + Footer */}
      {activeTab === 'audio-footer' && (
        <div className="space-y-3 rounded-xl border border-ivory-300 bg-white p-3.5 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-maroon-900">
            <Music className="h-3.5 w-3.5" /> Background Music &amp; Audio
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-ivory-200 px-2.5 py-2">
              <input
                type="checkbox"
                checked={config.audio.enabled}
                onChange={(e) =>
                  onChange({
                    ...config,
                    audio: { ...config.audio, enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
              <span>Show Music Control</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-ivory-200 px-2.5 py-2">
              <input
                type="checkbox"
                checked={config.audio.autoplayOnOpen}
                onChange={(e) =>
                  onChange({
                    ...config,
                    audio: { ...config.audio, autoplayOnOpen: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
              <span>Autoplay on Enter</span>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Audio preset"
              value={config.audio.preset}
              onChange={(e) =>
                onChange({
                  ...config,
                  audio: {
                    ...config.audio,
                    preset: e.target.value as TemplateCustomConfig['audio']['preset'],
                  },
                })
              }
              className="rounded-lg border border-ivory-300 px-2 py-1.5"
            >
              <option value="temple-chime">Sacred Temple Chimes</option>
              <option value="shehnai-chime">Festive Shehnai Chimes</option>
              <option value="custom">Custom Audio Track</option>
            </select>
            <label className="flex items-center gap-2">
              <span>Vol ({config.audio.volume}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={config.audio.volume}
                onChange={(e) =>
                  onChange({
                    ...config,
                    audio: { ...config.audio, volume: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <Input
              label="Custom Audio URL (MP3/M4A/OGG)"
              value={config.audio.trackUrl}
              onChange={(e) =>
                onChange({
                  ...config,
                  audio: { ...config.audio, trackUrl: e.target.value, preset: 'custom' },
                })
              }
              placeholder="/uploads/... or https://..."
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ivory-300 bg-ivory-50 px-3 py-1.5 font-medium hover:bg-ivory-100">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadBusy === 'invitation_audio' ? 'Uploading Audio…' : 'Upload Audio File'}</span>
            <input
              type="file"
              accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const url = await uploadAsset(file, 'invitation_audio', true);
                if (url) {
                  onChange({
                    ...config,
                    audio: {
                      ...config.audio,
                      trackUrl: url,
                      trackTitle: file.name,
                      preset: 'custom',
                    },
                  });
                }
              }}
            />
          </label>

          <div className="space-y-2 border-t border-ivory-200 pt-3">
            <Textarea
              label="Footer Closing Blessing Message"
              value={config.content.closingMessage}
              onChange={(e) =>
                onChange({
                  ...config,
                  content: { ...config.content, closingMessage: e.target.value },
                })
              }
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={config.decorations.footerShowCouplePhoto}
                onChange={(e) =>
                  onChange({
                    ...config,
                    decorations: {
                      ...config.decorations,
                      footerShowCouplePhoto: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-maroon-800"
              />
              <span>Display Couple Photo in Footer Crest</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
