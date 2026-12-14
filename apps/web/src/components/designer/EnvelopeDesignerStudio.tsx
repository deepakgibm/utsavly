'use client';

import React, { useRef, useState } from 'react';
import {
  DESIGN_COLLECTION_THEMES,
  ENVELOPE_SCENES,
  EnvelopeBorderPattern,
  EnvelopeCollectionCategory,
  EnvelopeDesignConfig,
  EnvelopeEmbellishmentStyle,
  EnvelopeFlapStyle,
  EnvelopeSceneId,
  EnvelopeWaxSealStyle,
  getDefaultEnvelopeDesignConfig,
  InnerLiningStyle,
  InvitationMaterialFinish,
  InvitationObjectCategory,
  InvitationObjectSubtype,
  MATERIAL_FINISH_LABELS,
  OBJECT_SUBTYPES_BY_CATEGORY,
  OBJECT_SUPPORTED_MATERIALS,
  resolveCompatibleMaterial,
  SacredDeityKey,
  SceneMoodTint,
} from '@utsavly/shared';
import {
  Eye,
  Globe,
  Layers,
  MailOpen,
  Maximize2,
  Minimize2,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEITY_OPTIONS } from '@/components/wedding/HinduMotifs';
import {
  EnvelopeSelectablePart,
  LuxurySceneStage,
} from '@/components/wedding/LuxuryPresentationStage';
import { SignaturePrototypesShowcase } from '@/components/wedding/SignaturePrototypesShowcase';
import { Button, Input } from '@/components/ui';

type CustomisationAccordionId =
  | 'scene'
  | 'object'
  | 'collection'
  | 'material'
  | 'personalisation'
  | 'animation';

const COLLECTION_OPTIONS: Array<{ id: EnvelopeCollectionCategory; label: string }> = [
  { id: 'royal-traditional', label: 'A. Royal Traditional' },
  { id: 'ivory-luxury', label: 'B. Ivory & Luxury' },
  { id: 'floral-collection', label: 'C. Floral Collection' },
  { id: 'modern-luxury', label: 'D. Modern Luxury' },
  { id: 'heritage-cultural', label: 'E. Heritage & Cultural' },
  { id: 'nature-contemporary', label: 'F. Nature & Contemporary' },
  { id: 'emerald-collection', label: 'G. Emerald Collection' },
];

const OBJECT_CATEGORIES: Array<{ id: InvitationObjectCategory; label: string }> = [
  { id: 'envelope', label: 'Envelope' },
  { id: 'box', label: 'Invitation Box' },
  { id: 'book', label: 'Invitation Book' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'folded', label: 'Multi-Fold' },
  { id: 'keepsake', label: 'Keepsake' },
];

const BORDER_OPTIONS: Array<{ id: EnvelopeBorderPattern; label: string }> = [
  { id: 'gold-filigree', label: 'Antique Gold Filigree' },
  { id: 'rajasthani-jharokha', label: 'Rajasthani Double Border' },
  { id: 'jaali-lattice', label: 'Indian Jaali Lattice' },
  { id: 'lotus-frame', label: 'Lotus Corner Frame' },
  { id: 'floral-vine', label: 'Floral Vine Frame' },
  { id: 'temple-arch', label: 'Temple Arch Dashed' },
  { id: 'geometric-clean', label: 'Modern Clean Geometric' },
  { id: 'none', label: 'No Border' },
];

const FLAP_OPTIONS: Array<{ id: EnvelopeFlapStyle; label: string }> = [
  { id: 'pointed-royal', label: 'Pointed Royal Flap' },
  { id: 'curved-mughal', label: 'Curved Mughal Flap' },
  { id: 'classic-scallop', label: 'Classic Scallop' },
  { id: 'straight-minimal', label: 'Straight Minimal' },
];

const WAX_SEALS: Array<{ id: EnvelopeWaxSealStyle; label: string }> = [
  { id: 'couple-monogram', label: 'Couple Monogram Crest' },
  { id: 'ganesha-crest', label: 'Ganesh Crest (श्री)' },
  { id: 'shubh-vivah', label: 'Shubh Seal (शुभ)' },
  { id: 'lotus-seal', label: 'Lotus Seal' },
  { id: 'om-seal', label: 'Sacred Om (ॐ)' },
  { id: 'none', label: 'No Wax Seal' },
];

export function EnvelopeDesignerStudio({
  envelope,
  onChange,
  coupleNames,
  mainEventDate,
  timezone = 'Asia/Kolkata',
  onUploadImage,
  onSaveDraft,
  onPublish,
  onPreviewGuest,
  busy = false,
}: {
  envelope: EnvelopeDesignConfig;
  onChange: (next: EnvelopeDesignConfig) => void;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  onUploadImage: (file: File, purpose: string) => Promise<string>;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  onPreviewGuest?: () => void;
  busy?: boolean;
}) {
  const [studioMode, setStudioMode] = useState<'studio' | 'prototypes'>('studio');
  const [activeSection, setActiveSection] = useState<CustomisationAccordionId>('scene');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [isOpenPreview, setIsOpenPreview] = useState(false);
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [fullScreenPreview, setFullScreenPreview] = useState(false);
  const [selectedPart, setSelectedPart] = useState<EnvelopeSelectablePart>('surface');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const sceneFileRef = useRef<HTMLInputElement>(null);
  const deityFileRef = useRef<HTMLInputElement>(null);

  const patch = (partial: Partial<EnvelopeDesignConfig>) => {
    onChange({ ...envelope, ...partial });
  };

  const patchScene = (partial: Partial<EnvelopeDesignConfig['scene']>) => {
    onChange({ ...envelope, scene: { ...envelope.scene, ...partial } });
  };

  const patchAnimation = (partial: Partial<EnvelopeDesignConfig['animation']>) => {
    onChange({ ...envelope, animation: { ...envelope.animation, ...partial } });
  };

  const handleSelectObjectCategory = (cat: InvitationObjectCategory) => {
    const firstSubtype = OBJECT_SUBTYPES_BY_CATEGORY[cat][0]?.id || 'wax-sealed';
    const compatMat = resolveCompatibleMaterial(cat, envelope.materialFinish);
    patch({
      objectCategory: cat,
      objectSubtype: firstSubtype,
      materialFinish: compatMat,
    });
  };

  const handleUploadAsset = async (
    file: File | undefined,
    purpose: string,
    onUrl: (url: string) => void,
  ) => {
    if (!file) return;
    setUploadError(null);
    setUploadingKey(purpose);
    try {
      const url = await onUploadImage(file, purpose);
      onUrl(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const supportedMaterials =
    OBJECT_SUPPORTED_MATERIALS[envelope.objectCategory] || OBJECT_SUPPORTED_MATERIALS.envelope;
  const collectionThemes = DESIGN_COLLECTION_THEMES.filter(
    (t) => t.collection === envelope.collection,
  );

  const sectionButtons: Array<{ id: CustomisationAccordionId; label: string; icon: React.ReactNode }> = [
    { id: 'scene', label: '1. Scene & Background', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'object', label: '2. Invitation Object', icon: <MailOpen className="h-3.5 w-3.5" /> },
    { id: 'collection', label: '3. Design Collection', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'material', label: '4. Material & Finish', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'personalisation', label: '5. Personalisation', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'animation', label: '6. Opening Animation', icon: <Eye className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="space-y-4">
      {/* Studio Top Bar: Prototypes Gallery vs 6-Section Customisation Studio + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white px-4 py-3 shadow-2xs">
        <div className="inline-flex rounded-xl border border-ivory-300 bg-ivory-50 p-1">
          <button
            type="button"
            onClick={() => setStudioMode('studio')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              studioMode === 'studio'
                ? 'bg-maroon-800 text-white'
                : 'text-ink-700 hover:bg-white'
            }`}
          >
            Dynamic Studio (6 Controls)
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('prototypes')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              studioMode === 'prototypes'
                ? 'bg-maroon-800 text-white'
                : 'text-ink-700 hover:bg-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> 6 Visual Prototypes
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange(getDefaultEnvelopeDesignConfig())}
            disabled={busy}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Design
          </Button>
          {onPreviewGuest && (
            <Button variant="outline" size="sm" onClick={onPreviewGuest} disabled={busy}>
              <Eye className="h-3.5 w-3.5" /> Preview Guest Experience
            </Button>
          )}
          {onSaveDraft && (
            <Button variant="outline" size="sm" onClick={onSaveDraft} disabled={busy}>
              <Save className="h-3.5 w-3.5" /> Save Draft
            </Button>
          )}
          {onPublish && (
            <Button size="sm" onClick={onPublish} disabled={busy}>
              <Globe className="h-3.5 w-3.5" /> Publish Changes
            </Button>
          )}
        </div>
      </div>

      {studioMode === 'prototypes' ? (
        <SignaturePrototypesShowcase
          currentEnvelope={envelope}
          coupleNames={coupleNames}
          mainEventDate={mainEventDate}
          timezone={timezone}
          onApplyPrototype={(next) => {
            onChange(next);
            setStudioMode('studio');
          }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* LEFT PANEL: 6-Section Customisation */}
          <div className="flex flex-col rounded-2xl border border-ivory-300 bg-white p-4 shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3">
              <h3 className="font-serif text-lg font-semibold text-maroon-900">
                Presentation Studio Customisation
              </h3>
              <label className="flex items-center gap-1.5 text-xs font-medium text-ink-700">
                <input
                  type="checkbox"
                  checked={envelope.enabled}
                  onChange={(e) => patch({ enabled: e.target.checked })}
                  className="h-3.5 w-3.5 accent-maroon-800"
                />
                Show First
              </label>
            </div>

            {/* 6 Section Selector Pills */}
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {sectionButtons.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                    activeSection === sec.id
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-200 bg-ivory-50 text-ink-800 hover:bg-ivory-100'
                  }`}
                >
                  {sec.icon}
                  <span className="leading-tight">{sec.label}</span>
                </button>
              ))}
            </div>

            {uploadError && (
              <div role="alert" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
                {uploadError}
              </div>
            )}

            <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1 text-xs" style={{ maxHeight: '640px' }}>
              {/* 1. SCENE & BACKGROUND */}
              {activeSection === 'scene' && (
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                    Environment Collection
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ENVELOPE_SCENES.map((sc) => {
                      const active = envelope.scene.sceneId === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() =>
                            patchScene({
                              sceneId: sc.id as EnvelopeSceneId,
                              brightness: sc.defaultBrightness,
                            })
                          }
                          className={`overflow-hidden rounded-xl border text-left transition ${
                            active
                              ? 'border-maroon-800 ring-2 ring-maroon-800/30'
                              : 'border-ivory-200 hover:border-gold-400'
                          }`}
                        >
                          {sc.imageUrl ? (
                            <div
                              className="h-16 w-full bg-cover bg-center"
                              style={{ backgroundImage: `url("${sc.imageUrl}")` }}
                            />
                          ) : (
                            <div className="flex h-16 items-center justify-center bg-ivory-100 text-[10px] font-medium text-ink-500">
                              Custom Uploaded Backdrop
                            </div>
                          )}
                          <div className="p-2">
                            <p className="truncate font-semibold text-maroon-900">{sc.name}</p>
                            <p className="truncate text-[10px] text-ink-500">{sc.category}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3 space-y-2.5">
                    <input
                      ref={sceneFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleUploadAsset(f, 'envelope_scene', (url) =>
                          patchScene({ sceneId: 'custom', customImageUrl: url }),
                        );
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => sceneFileRef.current?.click()}
                      disabled={uploadingKey === 'envelope_scene'}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-2 font-medium text-maroon-900 hover:bg-ivory-50"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingKey === 'envelope_scene'
                        ? 'Uploading Background...'
                        : 'Upload Custom Background Photo'}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-[11px]">
                        Position X ({envelope.scene.posX}%)
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={envelope.scene.posX}
                          onChange={(e) => patchScene({ posX: Number(e.target.value) })}
                          className="mt-1 w-full accent-maroon-800"
                        />
                      </label>
                      <label className="block text-[11px]">
                        Position Y ({envelope.scene.posY}%)
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={envelope.scene.posY}
                          onChange={(e) => patchScene({ posY: Number(e.target.value) })}
                          className="mt-1 w-full accent-maroon-800"
                        />
                      </label>
                      <label className="block text-[11px]">
                        Scale ({envelope.scene.scale.toFixed(2)}x)
                        <input
                          type="range"
                          min={1}
                          max={1.7}
                          step={0.05}
                          value={envelope.scene.scale}
                          onChange={(e) => patchScene({ scale: Number(e.target.value) })}
                          className="mt-1 w-full accent-maroon-800"
                        />
                      </label>
                      <label className="block text-[11px]">
                        Brightness ({envelope.scene.brightness}%)
                        <input
                          type="range"
                          min={55}
                          max={130}
                          value={envelope.scene.brightness}
                          onChange={(e) => patchScene({ brightness: Number(e.target.value) })}
                          className="mt-1 w-full accent-maroon-800"
                        />
                      </label>
                      <label className="block text-[11px]">
                        Soft-Focus Blur ({envelope.scene.blurPx ?? 0}px)
                        <input
                          type="range"
                          min={0}
                          max={8}
                          step={1}
                          value={envelope.scene.blurPx ?? 0}
                          onChange={(e) => patchScene({ blurPx: Number(e.target.value) })}
                          className="mt-1 w-full accent-maroon-800"
                        />
                      </label>
                      <label className="block text-[11px]">
                        Vignette Depth ({envelope.scene.vignetteOpacity}%)
                        <input
                          type="range"
                          min={0}
                          max={60}
                          step={2}
                          value={envelope.scene.vignetteOpacity}
                          onChange={(e) => patchScene({ vignetteOpacity: Number(e.target.value) })}
                          className="mt-1 w-full accent-maroon-800"
                        />
                      </label>
                      <div className="col-span-2">
                        <label className="block text-[11px]">Ambient Lighting Mood</label>
                        <select
                          value={envelope.scene.moodTint || 'natural'}
                          onChange={(e) =>
                            patchScene({ moodTint: e.target.value as SceneMoodTint })
                          }
                          className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="natural">Natural Daylight</option>
                          <option value="warm-gold">Golden Hour Sunlight</option>
                          <option value="candlelight">Warm Candlelight Glow</option>
                          <option value="moonlit-indigo">Moonlit Sangeet Evening</option>
                          <option value="ivory-soft">Soft Editorial Ivory</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. INVITATION OBJECT */}
              {activeSection === 'object' && (
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                    Presentation Format
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {OBJECT_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectObjectCategory(cat.id)}
                        className={`rounded-xl border px-3 py-2 text-center font-semibold transition ${
                          envelope.objectCategory === cat.id
                            ? 'border-maroon-800 bg-maroon-50 text-maroon-900 ring-1 ring-maroon-800'
                            : 'border-ivory-200 hover:bg-ivory-50'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      Object Craft &amp; Style
                    </p>
                    {OBJECT_SUBTYPES_BY_CATEGORY[envelope.objectCategory].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() =>
                          patch({ objectSubtype: sub.id as InvitationObjectSubtype })
                        }
                        className={`flex w-full flex-col rounded-xl border p-2.5 text-left transition ${
                          envelope.objectSubtype === sub.id
                            ? 'border-maroon-800 bg-maroon-50/70'
                            : 'border-ivory-200 hover:bg-ivory-50'
                        }`}
                      >
                        <span className="font-semibold text-maroon-900">{sub.label}</span>
                        <span className="text-[11px] text-ink-500">{sub.desc}</span>
                      </button>
                    ))}
                  </div>

                  {envelope.objectCategory === 'envelope' && (
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                        Envelope Flap Cut
                      </label>
                      <select
                        value={envelope.flapStyle}
                        onChange={(e) => patch({ flapStyle: e.target.value as EnvelopeFlapStyle })}
                        className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                      >
                        {FLAP_OPTIONS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* 3. DESIGN COLLECTION */}
              {activeSection === 'collection' && (
                <div className="space-y-3">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                    Curated Design Collection
                  </label>
                  <select
                    value={envelope.collection}
                    onChange={(e) => {
                      const nextCol = e.target.value as EnvelopeCollectionCategory;
                      const firstTheme = DESIGN_COLLECTION_THEMES.find(
                        (t) => t.collection === nextCol,
                      );
                      patch({
                        collection: nextCol,
                        ...(firstTheme
                          ? {
                              collectionThemeId: firstTheme.id,
                              presetId: firstTheme.id,
                              frontColor: firstTheme.frontColor,
                              backColor: firstTheme.backColor,
                              flapColor: firstTheme.flapColor,
                              accentColor: firstTheme.accentColor,
                              textColor: firstTheme.textColor,
                              borderColor: firstTheme.borderColor,
                              waxSealColor: firstTheme.waxSealColor,
                              ribbonColor: firstTheme.ribbonColor,
                              borderPattern: firstTheme.borderPattern,
                              headingFont: firstTheme.headingFont,
                            }
                          : {}),
                      });
                    }}
                    className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs font-medium"
                  >
                    {COLLECTION_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>

                  <div className="space-y-2">
                    {collectionThemes.map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() =>
                          patch({
                            collectionThemeId: theme.id,
                            presetId: theme.id,
                            frontColor: theme.frontColor,
                            backColor: theme.backColor,
                            flapColor: theme.flapColor,
                            accentColor: theme.accentColor,
                            textColor: theme.textColor,
                            borderColor: theme.borderColor,
                            waxSealColor: theme.waxSealColor,
                            ribbonColor: theme.ribbonColor,
                            borderPattern: theme.borderPattern,
                            headingFont: theme.headingFont,
                          })
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                          envelope.collectionThemeId === theme.id
                            ? 'border-maroon-800 bg-maroon-50/70'
                            : 'border-ivory-200 hover:bg-ivory-50'
                        }`}
                      >
                        <div className="flex shrink-0 -space-x-1">
                          <span
                            className="h-6 w-6 rounded-full border border-white shadow-xs"
                            style={{ backgroundColor: theme.frontColor }}
                          />
                          <span
                            className="h-6 w-6 rounded-full border border-white shadow-xs"
                            style={{ backgroundColor: theme.accentColor }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-maroon-900">{theme.name}</p>
                          <p className="truncate text-[10px] text-ink-500">{theme.subtitle}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-ivory-200 bg-ivory-50/60 p-3">
                    {(
                      [
                        ['frontColor', 'Front / Lid'],
                        ['backColor', 'Back / Tray'],
                        ['flapColor', 'Flap'],
                        ['accentColor', 'Foil Accent'],
                        ['borderColor', 'Border'],
                        ['textColor', 'Text'],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="block text-[10px] text-ink-600">
                        {label}
                        <input
                          type="color"
                          value={envelope[field]}
                          onChange={(e) => patch({ [field]: e.target.value })}
                          className="mt-1 h-7 w-full cursor-pointer rounded border border-ivory-300"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. MATERIAL & FINISH (Object-Compatible Only) */}
              {activeSection === 'material' && (
                <div className="space-y-3">
                  <p className="text-[11px] text-ink-600">
                    Showing physical finishes compatible with{' '}
                    <strong className="capitalize">{envelope.objectCategory}</strong>:
                  </p>
                  <div className="space-y-2">
                    {supportedMaterials.map((mat) => {
                      const info = MATERIAL_FINISH_LABELS[mat];
                      const active = envelope.materialFinish === mat;
                      return (
                        <button
                          key={mat}
                          type="button"
                          onClick={() => patch({ materialFinish: mat as InvitationMaterialFinish })}
                          className={`flex w-full flex-col rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-maroon-800 bg-maroon-50 ring-1 ring-maroon-800'
                              : 'border-ivory-200 hover:bg-ivory-50'
                          }`}
                        >
                          <span className="font-semibold text-maroon-900">{info.label}</span>
                          <span className="text-[11px] text-ink-500">{info.desc}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      Inner Envelope / Box Tray Lining
                    </label>
                    <p className="mt-0.5 text-[10px] text-ink-500">
                      Visible inside the flap or tray when opened.
                    </p>
                    <select
                      value={envelope.innerLining || 'gold-leaf'}
                      onChange={(e) =>
                        patch({ innerLining: e.target.value as InnerLiningStyle })
                      }
                      className="mt-1.5 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="gold-leaf">Antique Gold Leaf Liner</option>
                      <option value="ivory-silk">Ivory Woven Silk</option>
                      <option value="crimson-velvet">Royal Crimson Velvet Cushion</option>
                      <option value="floral-botanical">Blush Floral Botanical</option>
                      <option value="midnight-foil">Midnight Sapphire Foil</option>
                    </select>
                  </div>
                </div>
              )}

              {/* 5. PERSONALISATION */}
              {activeSection === 'personalisation' && (
                <div className="space-y-3">
                  <div className="space-y-2 rounded-xl border border-ivory-200 p-3">
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={envelope.showDeitySymbol}
                        onChange={(e) => patch({ showDeitySymbol: e.target.checked })}
                        className="h-3.5 w-3.5 accent-maroon-800"
                      />
                      Show Ganesh / Sacred Emblem
                    </label>
                    {envelope.showDeitySymbol && (
                      <>
                        <select
                          value={envelope.deitySymbol}
                          onChange={(e) => patch({ deitySymbol: e.target.value as SacredDeityKey })}
                          className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                        >
                          {DEITY_OPTIONS.map((d) => (
                            <option key={d.key} value={d.key}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                        <Input
                          label="Sacred heading"
                          value={envelope.religiousHeading}
                          onChange={(e) => patch({ religiousHeading: e.target.value })}
                        />
                        <input
                          ref={deityFileRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            handleUploadAsset(f, 'envelope_deity', (url) =>
                              patch({ deitySymbol: 'custom', customDeityImageUrl: url }),
                            );
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => deityFileRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-ivory-300 bg-white px-3 py-1.5 font-medium text-maroon-900"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingKey === 'envelope_deity'
                            ? 'Uploading...'
                            : 'Upload Custom Emblem'}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="space-y-2 rounded-xl border border-ivory-200 p-3">
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={envelope.showCoupleNames}
                        onChange={(e) => patch({ showCoupleNames: e.target.checked })}
                        className="h-3.5 w-3.5 accent-maroon-800"
                      />
                      Show Couple Names ({coupleNames || 'From Event'})
                    </label>
                    {envelope.showCoupleNames && (
                      <>
                        <Input
                          label="Couple names display override"
                          placeholder={coupleNames}
                          value={envelope.coupleNamesOverride}
                          onChange={(e) => patch({ coupleNamesOverride: e.target.value })}
                        />
                        <Input
                          label="Header kicker line (leave blank to hide)"
                          placeholder="e.g., Shubh Vivah"
                          value={envelope.kickerText ?? 'Shubh Vivah'}
                          onChange={(e) => patch({ kickerText: e.target.value })}
                        />
                      </>
                    )}
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={envelope.showWeddingDate}
                        onChange={(e) => patch({ showWeddingDate: e.target.checked })}
                        className="h-3.5 w-3.5 accent-maroon-800"
                      />
                      Show Synced Main Wedding Date
                    </label>
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={envelope.showFamilyName}
                        onChange={(e) => patch({ showFamilyName: e.target.checked })}
                        className="h-3.5 w-3.5 accent-maroon-800"
                      />
                      Show Optional Family Name
                    </label>
                    {envelope.showFamilyName && (
                      <Input
                        label="Family name line"
                        placeholder="e.g., With Blessings of Rathore Family"
                        value={envelope.familyNameText}
                        onChange={(e) => patch({ familyNameText: e.target.value })}
                      />
                    )}
                  </div>

                  <div className="space-y-2 rounded-xl border border-ivory-200 p-3">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      Border, Ribbon &amp; Wax Seal
                    </label>
                    <select
                      value={envelope.borderPattern}
                      onChange={(e) =>
                        patch({ borderPattern: e.target.value as EnvelopeBorderPattern })
                      }
                      className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      {BORDER_OPTIONS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={envelope.embellishmentStyle}
                      onChange={(e) =>
                        patch({
                          embellishmentStyle: e.target.value as EnvelopeEmbellishmentStyle,
                        })
                      }
                      className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="corner-florals">Corner Florals</option>
                      <option value="mandala-medallion">Mandala Medallion</option>
                      <option value="gold-foil-lines">Foil Framing Lines</option>
                      <option value="floral-garland">Floral Garland</option>
                      <option value="jaali-arch">Jaali Arch Detail</option>
                      <option value="none">No Motif Overlay</option>
                    </select>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={envelope.waxSeal}
                        onChange={(e) => patch({ waxSeal: e.target.value as EnvelopeWaxSealStyle })}
                        className="rounded-xl border border-ivory-300 bg-white px-2.5 py-2 text-xs"
                      >
                        {WAX_SEALS.map((ws) => (
                          <option key={ws.id} value={ws.id}>
                            {ws.label}
                          </option>
                        ))}
                      </select>
                      <Input
                        label="Monogram"
                        value={envelope.waxSealMonogram}
                        onChange={(e) => patch({ waxSealMonogram: e.target.value.slice(0, 8) })}
                      />
                      <select
                        value={envelope.waxSealShape || 'wax-drop'}
                        onChange={(e) =>
                          patch({
                            waxSealShape: e.target.value as EnvelopeDesignConfig['waxSealShape'],
                          })
                        }
                        className="rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="wax-drop">Wax Seal: Organic Drop</option>
                        <option value="scalloped-gold">Wax Seal: Gold Rim Crest</option>
                        <option value="square-crest">Wax Seal: Square Stamp</option>
                      </select>
                      {envelope.objectCategory === 'envelope' && (
                        <select
                          value={envelope.waxSealPlacement || 'bottom'}
                          onChange={(e) =>
                            patch({
                              waxSealPlacement: e.target.value as 'bottom' | 'flap-tip',
                            })
                          }
                          className="rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="bottom">Seal: Lower Front</option>
                          <option value="flap-tip">Seal: Flap Tip Closure</option>
                        </select>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <label className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={envelope.ribbonEnabled}
                          onChange={(e) => patch({ ribbonEnabled: e.target.checked })}
                          className="h-3.5 w-3.5 accent-maroon-800"
                        />
                        Silk Ribbon Tie
                      </label>
                      {envelope.ribbonEnabled && (
                        <select
                          value={envelope.ribbonStyle}
                          onChange={(e) =>
                            patch({
                              ribbonStyle: e.target.value as EnvelopeDesignConfig['ribbonStyle'],
                            })
                          }
                          className="rounded-lg border border-ivory-300 bg-white px-2 py-1 text-xs"
                        >
                          <option value="satin-bow">Satin Bow</option>
                          <option value="vertical-sash">Vertical Sash</option>
                          <option value="corner-wrap">Diagonal Corner Wrap</option>
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-ivory-200 p-3">
                    <div>
                      <label className="block text-[10px] text-ink-600">Heading Font</label>
                      <select
                        value={envelope.headingFont}
                        onChange={(e) => patch({ headingFont: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="Cormorant Garamond">Cormorant Garamond</option>
                        <option value="Cinzel">Cinzel Royal</option>
                        <option value="Playfair Display">Playfair Display</option>
                        <option value="Plus Jakarta Sans">Modern Sans</option>
                        <option value="Noto Serif Devanagari">Noto Serif Devanagari</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-ink-600">Alignment</label>
                      <select
                        value={envelope.textAlign}
                        onChange={(e) =>
                          patch({ textAlign: e.target.value as 'left' | 'center' | 'right' })
                        }
                        className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="center">Center</option>
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-ink-600">Vertical Position</label>
                      <select
                        value={envelope.textPosition}
                        onChange={(e) =>
                          patch({ textPosition: e.target.value as 'top' | 'center' | 'bottom' })
                        }
                        className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="top">Upper</option>
                        <option value="center">Centered</option>
                        <option value="bottom">Lower</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-ink-600">Couple Name Foil</label>
                      <select
                        value={envelope.nameFoilStyle || 'classic'}
                        onChange={(e) =>
                          patch({
                            nameFoilStyle: e.target.value as EnvelopeDesignConfig['nameFoilStyle'],
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="classic">Classic Stationery Ink</option>
                        <option value="gold-shimmer">Raised Gold Foil</option>
                        <option value="embossed-press">Blind Letterpress</option>
                      </select>
                    </div>
                    <label className="col-span-2 block text-[10px] text-ink-600">
                      Text Scale ({envelope.fontScale.toFixed(2)}x)
                      <input
                        type="range"
                        min={0.8}
                        max={1.35}
                        step={0.05}
                        value={envelope.fontScale}
                        onChange={(e) => patch({ fontScale: Number(e.target.value) })}
                        className="mt-1 w-full accent-maroon-800"
                      />
                    </label>
                    <div className="col-span-2">
                      <Input
                        label="Back note"
                        value={envelope.backReturnNote}
                        onChange={(e) => patch({ backReturnNote: e.target.value })}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        label="Action button text"
                        value={envelope.tapPromptText}
                        onChange={(e) => patch({ tapPromptText: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 6. ANIMATION */}
              {activeSection === 'animation' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      Opening Timing
                    </label>
                    <select
                      value={envelope.animation.openingSpeed}
                      onChange={(e) =>
                        patchAnimation({
                          openingSpeed: e.target.value as EnvelopeDesignConfig['animation']['openingSpeed'],
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="slow-ceremonial">Slow Ceremonial (1.1s)</option>
                      <option value="natural">Natural Luxury (0.75s)</option>
                      <option value="brisk">Brisk &amp; Crisp (0.45s)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      Subtle Idle Motion
                    </label>
                    <select
                      value={envelope.animation.idleMotion}
                      onChange={(e) =>
                        patchAnimation({
                          idleMotion: e.target.value as EnvelopeDesignConfig['animation']['idleMotion'],
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="gentle-float">Gentle Ambient Presence</option>
                      <option value="soft-glint">Soft Light Shimmer</option>
                      <option value="none">Still (Reduced Motion)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                      Tabletop Depth Shadow
                    </label>
                    <select
                      value={envelope.animation.shadowDepth}
                      onChange={(e) =>
                        patchAnimation({
                          shadowDepth: e.target.value as 'soft' | 'dramatic',
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="soft">Soft Natural Daylight</option>
                      <option value="dramatic">Dramatic Studio Spotlight</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3 font-medium">
                    <input
                      type="checkbox"
                      checked={envelope.animation.petalEffect}
                      onChange={(e) => patchAnimation({ petalEffect: e.target.checked })}
                      className="h-3.5 w-3.5 accent-maroon-800"
                    />
                    Floating Rose &amp; Marigold Petals
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* MAIN PANEL: Live Complete Scene & Interactive Object Preview */}
          <div
            className={
              fullScreenPreview
                ? 'fixed inset-0 z-50 flex flex-col bg-stone-950 p-4 sm:p-8'
                : 'flex flex-col rounded-2xl border border-ivory-300 bg-stone-900 p-4 shadow-inner lg:col-span-7'
            }
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ivory-100">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-white/15 bg-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setSide('front')}
                    className={`rounded-lg px-3 py-1 font-medium ${
                      side === 'front' ? 'bg-amber-200 text-maroon-900' : 'text-ivory-100'
                    }`}
                  >
                    Front
                  </button>
                  <button
                    type="button"
                    onClick={() => setSide('back')}
                    className={`rounded-lg px-3 py-1 font-medium ${
                      side === 'back' ? 'bg-amber-200 text-maroon-900' : 'text-ivory-100'
                    }`}
                  >
                    Back
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpenPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-500/20 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-500/30"
                >
                  {isOpenPreview ? (
                    <RotateCcw className="h-3.5 w-3.5" />
                  ) : (
                    <MailOpen className="h-3.5 w-3.5" />
                  )}
                  {isOpenPreview ? 'Close Preview' : 'Test Opening Animation'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewportMode('desktop')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
                    viewportMode === 'desktop' ? 'bg-white text-maroon-900' : 'bg-white/10 text-ivory-100'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode('mobile')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
                    viewportMode === 'mobile' ? 'bg-white text-maroon-900' : 'bg-white/10 text-ivory-100'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setFullScreenPreview((v) => !v)}
                  aria-label="Toggle full-screen preview"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 font-medium text-ivory-100 hover:bg-white/20"
                >
                  {fullScreenPreview ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                  {fullScreenPreview ? 'Exit Full Screen' : 'Full Screen'}
                </button>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto">
              <div
                className={`w-full transition-all ${
                  viewportMode === 'mobile'
                    ? 'max-w-[390px] overflow-hidden rounded-3xl border-4 border-stone-700 shadow-2xl'
                    : ''
                }`}
              >
                <LuxurySceneStage
                  envelope={envelope}
                  coupleNames={coupleNames}
                  mainEventDate={mainEventDate}
                  timezone={timezone}
                  side={side}
                  isOpen={isOpenPreview}
                  selectedPart={selectedPart}
                  onSelectPart={(part) => {
                    setSelectedPart(part);
                    setActiveSection('personalisation');
                  }}
                  compact={viewportMode === 'mobile'}
                  householdName={
                    envelope.showFamilyName && envelope.familyNameText
                      ? undefined
                      : 'Sample Guest Family'
                  }
                  fullScreenHeight={fullScreenPreview}
                />
              </div>
            </div>

            <p className="mt-2 text-center text-[11px] text-amber-100/75">
              Live Studio Scene • Object: <strong className="capitalize">{envelope.objectCategory}</strong> ({envelope.objectSubtype.replace(/-/g, ' ')}) • Finish: <strong className="capitalize">{envelope.materialFinish.replace(/-/g, ' ')}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
