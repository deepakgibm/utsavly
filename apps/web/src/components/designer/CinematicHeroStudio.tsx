'use client';

import React, { useRef, useState } from 'react';
import {
  CinematicHeroConfig,
  ContinuousBackdropStyle,
  getDefaultCinematicHeroConfig,
  HERO_ARTWORK_PRESETS,
  HERO_THEME_PALETTES,
  HeroArtworkPresetId,
  HeroPaletteId,
} from '@utsavly/shared';
import {
  Eye,
  Globe,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import {
  CinematicHeroEventContext,
  CinematicRoyalHero,
} from '@/components/wedding/CinematicRoyalHero';
import { CONTINUOUS_BACKDROP_OPTIONS } from '@/components/wedding/InvitationContinuousBackdrop';

export function CinematicHeroStudio({
  hero,
  onChange,
  eventCtx,
  onUploadImage,
  onSaveDraft,
  onPublish,
  onPreviewGuest,
  busy = false,
}: {
  hero: CinematicHeroConfig;
  onChange: (next: CinematicHeroConfig) => void;
  eventCtx: CinematicHeroEventContext;
  onUploadImage: (file: File, purpose: string) => Promise<string>;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  onPreviewGuest?: () => void;
  busy?: boolean;
}) {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [replayNonce, setReplayNonce] = useState(0);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const bgInputRef = useRef<HTMLInputElement>(null);
  const coupleInputRef = useRef<HTMLInputElement>(null);
  const backdropInputRef = useRef<HTMLInputElement>(null);

  const patch = (partial: Partial<CinematicHeroConfig>) => {
    onChange({ ...hero, ...partial });
  };

  const handleUpload = async (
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
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white px-4 py-3 shadow-2xs">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">
            <Sparkles className="h-3.5 w-3.5" /> First-Page Cinematic Royal Wedding Hero
          </p>
          <p className="mt-0.5 text-xs text-ink-600">
            Appears full-screen immediately after guests open the invitation envelope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange(getDefaultCinematicHeroConfig(eventCtx))}
            disabled={busy}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Hero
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

      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT PANEL: Dynamic Hero Settings */}
        <div className="flex flex-col rounded-2xl border border-ivory-300 bg-white p-4 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-ivory-200 pb-3">
            <h3 className="flex items-center gap-1.5 font-serif text-lg font-semibold text-maroon-900">
              <Palette className="h-4 w-4 text-gold-600" /> Hero Scene &amp; Story
            </h3>
            <label className="flex items-center gap-1.5 text-xs font-medium text-ink-700">
              <input
                type="checkbox"
                checked={hero.enabled}
                onChange={(e) => patch({ enabled: e.target.checked })}
                className="h-3.5 w-3.5 accent-maroon-800"
              />
              Show After Envelope
            </label>
          </div>

          {uploadError && (
            <div role="alert" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {uploadError}
            </div>
          )}

          <div
            className="mt-3 space-y-4 overflow-y-auto pr-1 text-xs"
            style={{ maxHeight: '690px' }}
          >
            {/* 1. Colour Palette */}
            <div className="space-y-2 rounded-xl border border-ivory-200 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                1. Royal Colour Palette
              </p>
              <div className="space-y-1.5">
                {HERO_THEME_PALETTES.map((pal) => {
                  const active = hero.paletteId === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() =>
                        patch({
                          paletteId: pal.id as HeroPaletteId,
                          artworkPresetId:
                            hero.artworkPresetId === 'custom' ||
                            hero.artworkPresetId === 'palace-architectural-empty'
                              ? hero.artworkPresetId
                              : pal.defaultArtworkPresetId,
                        })
                      }
                      className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-maroon-800 bg-maroon-50 ring-1 ring-maroon-800'
                          : 'border-ivory-200 hover:bg-ivory-50'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-white shadow-xs"
                        style={{
                          background: `linear-gradient(135deg, ${pal.headingColor} 0%, ${pal.petalColors[0]} 60%, ${pal.accentColor} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-maroon-900">{pal.name}</p>
                        <p className="truncate text-[10px] text-ink-500">{pal.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Palace Background & Couple Artwork */}
            <div className="space-y-2.5 rounded-xl border border-ivory-200 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                2. Palace Artwork &amp; Couple Scene
              </p>
              <div className="grid grid-cols-2 gap-2">
                {HERO_ARTWORK_PRESETS.map((art) => {
                  const active = hero.artworkPresetId === art.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() =>
                        patch({
                          artworkPresetId: art.id as HeroArtworkPresetId,
                          ...(art.id === 'palace-architectural-empty' && hero.customCoupleImageUrl
                            ? { coupleArtworkMode: 'custom-uploaded' }
                            : art.includesCouple
                              ? { coupleArtworkMode: 'integrated-scene' }
                              : {}),
                        })
                      }
                      className={`overflow-hidden rounded-xl border text-left transition ${
                        active
                          ? 'border-maroon-800 ring-2 ring-maroon-800/30'
                          : 'border-ivory-200 hover:border-gold-400'
                      }`}
                    >
                      {art.imageUrl ? (
                        <div
                          className="h-20 w-full bg-cover bg-center"
                          style={{ backgroundImage: `url("${art.imageUrl}")` }}
                        />
                      ) : (
                        <div className="flex h-20 items-center justify-center bg-ivory-100 text-[10px] font-medium text-ink-500">
                          Custom Artwork
                        </div>
                      )}
                      <div className="p-2">
                        <p className="truncate font-semibold text-maroon-900">{art.name}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleUpload(f, 'hero_background', (url) =>
                      patch({ artworkPresetId: 'custom', customBackgroundUrl: url }),
                    );
                  }}
                />
                <button
                  type="button"
                  onClick={() => bgInputRef.current?.click()}
                  disabled={uploadingKey === 'hero_background'}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 font-medium text-maroon-900 hover:bg-ivory-100"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingKey === 'hero_background' ? 'Uploading...' : 'Upload Palace Background'}
                </button>

                <input
                  ref={coupleInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleUpload(f, 'hero_couple', (url) =>
                      patch({
                        coupleArtworkMode: 'custom-uploaded',
                        customCoupleImageUrl: url,
                        artworkPresetId: 'palace-architectural-empty',
                      }),
                    );
                  }}
                />
                <button
                  type="button"
                  onClick={() => coupleInputRef.current?.click()}
                  disabled={uploadingKey === 'hero_couple'}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 font-medium text-maroon-900 hover:bg-ivory-100"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingKey === 'hero_couple' ? 'Uploading...' : 'Upload Couple Portrait'}
                </button>
              </div>
            </div>

            {/* 2b. Continuous Full-Invitation Environmental Backdrop */}
            <div className="space-y-2.5 rounded-xl border border-ivory-200 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                2b. Continuous Invitation Backdrop
              </p>
              <p className="text-[11px] text-ink-600">
                Extends the royal palace or floral atmosphere behind Patrika, Sacred Union, Venue &amp; RSVP sections.
              </p>
              <select
                value={hero.continuousBackdropStyle || 'match-theme'}
                onChange={(e) =>
                  patch({ continuousBackdropStyle: e.target.value as ContinuousBackdropStyle })
                }
                className="w-full rounded-lg border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {CONTINUOUS_BACKDROP_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-ink-600">
                  <span>Backdrop Richness</span>
                  <span>{hero.backdropOpacity ?? 68}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={95}
                  value={hero.backdropOpacity ?? 68}
                  onChange={(e) => patch({ backdropOpacity: Number(e.target.value) })}
                  className="w-full accent-maroon-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[10px] text-ink-600">
                  Vertical Framing ({hero.backdropPosY ?? 35}%)
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={hero.backdropPosY ?? 35}
                    onChange={(e) => patch({ backdropPosY: Number(e.target.value) })}
                    className="mt-1 w-full accent-maroon-800"
                  />
                </label>
                <label className="block text-[10px] text-ink-600">
                  Scene Scale ({hero.backdropScale ?? 107}%)
                  <input
                    type="range"
                    min={100}
                    max={130}
                    value={hero.backdropScale ?? 107}
                    onChange={(e) => patch({ backdropScale: Number(e.target.value) })}
                    className="mt-1 w-full accent-maroon-800"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={hero.backdropShowArches ?? true}
                    onChange={(e) => patch({ backdropShowArches: e.target.checked })}
                    className="h-3.5 w-3.5 accent-maroon-800"
                  />
                  Palace Arches
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={hero.backdropShowFlorals ?? true}
                    onChange={(e) => patch({ backdropShowFlorals: e.target.checked })}
                    className="h-3.5 w-3.5 accent-maroon-800"
                  />
                  Floral Layers
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={backdropInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleUpload(f, 'hero_continuous_backdrop', (url) =>
                      patch({ continuousBackdropStyle: 'custom', customBackdropUrl: url }),
                    );
                  }}
                />
                <button
                  type="button"
                  onClick={() => backdropInputRef.current?.click()}
                  disabled={uploadingKey === 'hero_continuous_backdrop'}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 font-medium text-maroon-900 hover:bg-ivory-100"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingKey === 'hero_continuous_backdrop'
                    ? 'Uploading...'
                    : 'Upload Custom Continuous Backdrop'}
                </button>
              </div>
            </div>

            {/* 3. Dynamic Text & Typography */}
            <div className="space-y-2.5 rounded-xl border border-ivory-200 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                3. Wedding Titles &amp; Typography
              </p>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-ink-600">Couple Separator</label>
                  <select
                    value={hero.nameSeparator}
                    onChange={(e) =>
                      patch({ nameSeparator: e.target.value as CinematicHeroConfig['nameSeparator'] })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="♡">♡ (Romantic Heart)</option>
                    <option value="&">&amp; (Ampersand)</option>
                    <option value="weds">weds</option>
                    <option value="and">and</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-ink-600">Heading Font</label>
                  <select
                    value={hero.headingFont}
                    onChange={(e) =>
                      patch({ headingFont: e.target.value as CinematicHeroConfig['headingFont'] })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="Cormorant Garamond">Cormorant Garamond</option>
                    <option value="Cinzel">Cinzel Royal</option>
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="Noto Serif Devanagari">Noto Serif Devanagari</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-ink-600">Text Placement</label>
                  <select
                    value={hero.textPlacement}
                    onChange={(e) =>
                      patch({ textPlacement: e.target.value as CinematicHeroConfig['textPlacement'] })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="upper-middle">Upper-Middle Arch</option>
                    <option value="top">Upper Ceiling</option>
                    <option value="center">Center</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-ink-600">Language Style</label>
                  <select
                    value={hero.language}
                    onChange={(e) =>
                      patch({ language: e.target.value as CinematicHeroConfig['language'] })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="en">English Editorial</option>
                    <option value="hi">Hindi / Devanagari</option>
                    <option value="bilingual">Bilingual</option>
                  </select>
                </div>
              </div>

              <Input
                label="Couple names display override (optional)"
                placeholder="Defaults to synced Bride & Groom names"
                value={hero.coupleNamesOverride}
                onChange={(e) => patch({ coupleNamesOverride: e.target.value })}
              />

              <Textarea
                label="Romantic introductory line"
                rows={2}
                value={hero.introLine}
                onChange={(e) => patch({ introLine: e.target.value })}
              />

              <Input
                label="Additional romantic message"
                value={hero.romanticMessage}
                onChange={(e) => patch({ romanticMessage: e.target.value })}
              />

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Wedding time override"
                  placeholder={eventCtx.mainWeddingTime || 'e.g., 7:30 PM Onwards'}
                  value={hero.weddingTimeOverride}
                  onChange={(e) => patch({ weddingTimeOverride: e.target.value })}
                />
                <Input
                  label="Bottom button label"
                  value={hero.ctaLabel}
                  onChange={(e) => patch({ ctaLabel: e.target.value })}
                />
              </div>
            </div>

            {/* 4. Animation & Atmospheric Controls */}
            <div className="space-y-2 rounded-xl border border-ivory-200 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                4. Cinematic Motion &amp; Layers
              </p>
              {(
                [
                  ['showHangingFlorals', 'Swaying Hanging Floral Garlands'],
                  ['showFallingPetals', 'Slow Falling Rose & Jasmine Petals'],
                  ['showLightRays', 'Warm Sunlit Palace Light Rays'],
                  ['enableSlowZoom', 'Subtle Camera Push-In Motion'],
                  ['showVenueDetails', 'Show Synced Venue & City'],
                  ['showGaneshEmblem', 'Interactive Ganesh Blessing Crest'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(hero[field])}
                    onChange={(e) => patch({ [field]: e.target.checked })}
                    className="h-3.5 w-3.5 accent-maroon-800"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Live Portrait / Desktop Cinematic Hero Preview */}
        <div className="flex flex-col rounded-2xl border border-ivory-300 bg-stone-900 p-4 shadow-inner lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ivory-100">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-amber-200">
                Live Post-Envelope Hero Scene Preview
              </span>
              <button
                type="button"
                onClick={() => setReplayNonce((n) => n + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 bg-amber-500/20 px-2.5 py-1 font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                <RotateCcw className="h-3 w-3" /> Replay 10s Film
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewportMode('mobile')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
                  viewportMode === 'mobile'
                    ? 'bg-white text-maroon-900'
                    : 'bg-white/10 text-ivory-100'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile Portrait
              </button>
              <button
                type="button"
                onClick={() => setViewportMode('desktop')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
                  viewportMode === 'desktop'
                    ? 'bg-white text-maroon-900'
                    : 'bg-white/10 text-ivory-100'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop Theater
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-auto">
            <div
              className={`w-full overflow-hidden rounded-3xl border border-white/15 shadow-2xl transition-all ${
                viewportMode === 'mobile' ? 'max-w-[390px]' : ''
              }`}
            >
              <CinematicRoyalHero
                heroConfig={hero}
                eventCtx={eventCtx}
                householdName="Sharma Family"
                compact={viewportMode === 'mobile'}
                introKey={`studio-${replayNonce}`}
                playOpeningSequence={replayNonce > 0}
                replayNonce={replayNonce}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
