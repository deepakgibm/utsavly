'use client';

import React, { useRef } from 'react';
import {
  CinematicHeroConfig,
  ContinuousBackdropStyle,
  getDefaultHinduWeddingCardConfig,
  HinduWeddingCardConfig,
  LocationMapThemeId,
  OurStoryPhotoItem,
  ReceptionThemeId,
} from '@utsavly/shared';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import type { CardEventLiveContext } from '@/components/wedding/HinduWeddingCardCanvas';
import { CONTINUOUS_BACKDROP_OPTIONS } from '@/components/wedding/InvitationContinuousBackdrop';
import { MAP_THEME_OPTIONS } from '@/components/wedding/LocationMapCard';
import { RECEPTION_THEME_OPTIONS } from '@/components/wedding/GrandReceptionCard';
import { Input, Textarea } from '@/components/ui';

export type StudioSectionView =
  | 'cards'
  | 'our-story'
  | 'reception'
  | 'location'
  | 'rsvp'
  | 'closing'
  | 'backdrop';

export function InvitationSectionsStudioPanel({
  studioView,
  cardConfig,
  onChangeCard,
  heroConfig,
  onChangeHero,
  eventCtx,
  uploadingField,
  onUploadImage,
}: {
  studioView: Exclude<StudioSectionView, 'cards'>;
  cardConfig: HinduWeddingCardConfig;
  onChangeCard: (next: HinduWeddingCardConfig) => void;
  heroConfig?: CinematicHeroConfig;
  onChangeHero?: (next: CinematicHeroConfig) => void;
  eventCtx: CardEventLiveContext;
  uploadingField: string | null;
  onUploadImage: (file: File, purpose: string, onDone: (url: string) => void) => Promise<void>;
}) {
  const storyFileRef = useRef<HTMLInputElement>(null);
  const backdropFileRef = useRef<HTMLInputElement>(null);
  const defaults = getDefaultHinduWeddingCardConfig();

  const ourStory = cardConfig.ourStorySection || defaults.ourStorySection!;
  const reception = cardConfig.receptionSection || defaults.receptionSection!;
  const location = cardConfig.locationSection || defaults.locationSection!;
  const rsvpVisual = cardConfig.rsvpSection || defaults.rsvpSection!;
  const closing = cardConfig.closingSection || defaults.closingSection!;

  const patchStory = (patch: Partial<typeof ourStory>) =>
    onChangeCard({ ...cardConfig, ourStorySection: { ...ourStory, ...patch } });

  const patchReception = (patch: Partial<typeof reception>) =>
    onChangeCard({ ...cardConfig, receptionSection: { ...reception, ...patch } });

  const patchLocation = (patch: Partial<typeof location>) =>
    onChangeCard({ ...cardConfig, locationSection: { ...location, ...patch } });

  const patchRsvp = (patch: Partial<typeof rsvpVisual>) =>
    onChangeCard({ ...cardConfig, rsvpSection: { ...rsvpVisual, ...patch } });

  const patchClosing = (patch: Partial<typeof closing>) =>
    onChangeCard({ ...cardConfig, closingSection: { ...closing, ...patch } });

  if (studioView === 'our-story') {
    const items = ourStory.items || [];
    const movePhoto = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= items.length) return;
      const next = [...items];
      const tmp = next[idx];
      next[idx] = next[target];
      next[target] = tmp;
      patchStory({ items: next });
    };
    const updatePhoto = (id: string, patch: Partial<OurStoryPhotoItem>) => {
      patchStory({
        items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      });
    };

    return (
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-ivory-200 pb-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
              Section Inspector
            </p>
            <h3 className="font-serif text-lg font-semibold text-maroon-900">
              Our Story (3D Carousel)
            </h3>
          </div>
          <label className="flex items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={ourStory.enabled}
              onChange={(e) => patchStory({ enabled: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Visible
          </label>
        </div>

        <Input
          label="Section Heading"
          value={ourStory.heading}
          onChange={(e) => patchStory({ heading: e.target.value })}
        />
        <Input
          label="Subheading"
          value={ourStory.subheading}
          onChange={(e) => patchStory({ subheading: e.target.value })}
        />
        <Textarea
          label="Couple Story Narrative (optional)"
          value={ourStory.storyText}
          onChange={(e) => patchStory({ storyText: e.target.value })}
        />

        <input
          ref={storyFileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            await onUploadImage(file, 'our_story_photo', (url) => {
              const newItem: OurStoryPhotoItem = {
                id: `story-${Date.now().toString(36)}`,
                imageUrl: url,
                caption: '',
                milestoneDate: '',
                description: '',
              };
              patchStory({ items: [...items, newItem] });
            });
          }}
        />
        <button
          type="button"
          onClick={() => storyFileRef.current?.click()}
          disabled={Boolean(uploadingField)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-maroon-800 px-3 py-2 font-semibold text-white hover:bg-maroon-900 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploadingField === 'our_story_photo' ? 'Uploading Photo...' : 'Upload Story Photo'}
        </button>

        <div className="space-y-2 pt-1">
          {items.map((item, idx) => (
            <div key={item.id} className="space-y-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src={item.imageUrl}
                    alt={item.caption || `Story ${idx + 1}`}
                    className="h-10 w-10 rounded-lg border object-cover"
                  />
                  <span className="font-semibold text-maroon-900">Photo {idx + 1}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePhoto(idx, -1)}
                    className="rounded p-1 hover:bg-white disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => movePhoto(idx, 1)}
                    className="rounded p-1 hover:bg-white disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => patchStory({ items: items.filter((x) => x.id !== item.id) })}
                    className="rounded p-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <Input
                label="Caption"
                placeholder="e.g., When We First Met"
                value={item.caption}
                onChange={(e) => updatePhoto(item.id, { caption: e.target.value })}
              />
              <Input
                label="Date / Milestone (optional)"
                placeholder="e.g., Udaipur · Dec 2024"
                value={item.milestoneDate || ''}
                onChange={(e) => updatePhoto(item.id, { milestoneDate: e.target.value })}
              />
              <Input
                label="Description (optional)"
                value={item.description || ''}
                onChange={(e) => updatePhoto(item.id, { description: e.target.value })}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (studioView === 'reception') {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-ivory-200 pb-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
              Section Inspector
            </p>
            <h3 className="font-serif text-lg font-semibold text-maroon-900">
              Grand Reception Card
            </h3>
          </div>
          <label className="flex items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={reception.enabled}
              onChange={(e) => patchReception({ enabled: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Visible
          </label>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold text-ink-600">Reception Colour Theme</p>
          <div className="grid grid-cols-2 gap-1.5">
            {RECEPTION_THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => patchReception({ theme: opt.id as ReceptionThemeId })}
                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-[11px] ${
                  reception.theme === opt.id
                    ? 'border-maroon-800 bg-maroon-50 font-semibold'
                    : 'border-ivory-200 bg-white hover:bg-ivory-50'
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-stone-300"
                  style={{ backgroundColor: opt.swatch }}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {reception.theme === 'custom' && (
          <label className="flex items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50 px-3 py-2">
            <span className="font-medium">Custom Card Colour</span>
            <input
              type="color"
              value={reception.customBgColor || '#0A483A'}
              onChange={(e) => patchReception({ customBgColor: e.target.value })}
              className="h-7 w-10 cursor-pointer rounded border"
            />
          </label>
        )}

        <div>
          <label className="block text-[11px] text-ink-600">Border Style</label>
          <select
            value={reception.borderStyle}
            onChange={(e) =>
              patchReception({
                borderStyle: e.target.value as typeof reception.borderStyle,
              })
            }
            className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="double-gold">Classic Gold Border</option>
            <option value="mughal-filigree">Mughal Filigree Dashed</option>
            <option value="floral-crest">Pearl Dotted Crest</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-1.5 rounded-lg border border-ivory-200 p-2 font-medium">
            <input
              type="checkbox"
              checked={reception.showCornerRoses}
              onChange={(e) => patchReception({ showCornerRoses: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Corner White Roses
          </label>
          <label className="flex items-center gap-1.5 rounded-lg border border-ivory-200 p-2 font-medium">
            <input
              type="checkbox"
              checked={reception.showGoldSparkles}
              onChange={(e) => patchReception({ showGoldSparkles: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Gold Sparkles
          </label>
        </div>

        <Input
          label="Reception Heading"
          value={reception.heading}
          onChange={(e) => patchReception({ heading: e.target.value })}
        />
        <Input
          label="Subheading"
          value={reception.subheading}
          onChange={(e) => patchReception({ subheading: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Date Override (blank = sync)"
            value={reception.dateOverride}
            onChange={(e) => patchReception({ dateOverride: e.target.value })}
          />
          <Input
            label="Time Override (blank = sync)"
            value={reception.timeOverride}
            onChange={(e) => patchReception({ timeOverride: e.target.value })}
          />
        </div>
        <Input
          label="Venue Override (blank = sync)"
          value={reception.venueOverride}
          onChange={(e) => patchReception({ venueOverride: e.target.value })}
        />
        <Input
          label="Address Override (blank = sync)"
          value={reception.addressOverride}
          onChange={(e) => patchReception({ addressOverride: e.target.value })}
        />
        <Textarea
          label="Reception Invitation Message"
          value={reception.message}
          onChange={(e) => patchReception({ message: e.target.value })}
        />
      </div>
    );
  }

  if (studioView === 'location') {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-ivory-200 pb-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
              Section Inspector
            </p>
            <h3 className="font-serif text-lg font-semibold text-maroon-900">
              Location Map Card
            </h3>
          </div>
          <label className="flex items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={location.enabled}
              onChange={(e) => patchLocation({ enabled: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Visible
          </label>
        </div>

        <div>
          <label className="block text-[11px] text-ink-600">Map Card Theme</label>
          <select
            value={location.mapTheme}
            onChange={(e) =>
              patchLocation({ mapTheme: e.target.value as LocationMapThemeId })
            }
            className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {MAP_THEME_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Section Heading"
          value={location.heading}
          onChange={(e) => patchLocation({ heading: e.target.value })}
        />
        <Input
          label="Route Origin Label"
          value={location.routeOriginLabel}
          onChange={(e) => patchLocation({ routeOriginLabel: e.target.value })}
        />
        <Input
          label={`Venue Name (default: ${eventCtx.primaryVenueName || 'Event Venue'})`}
          value={location.venueNameOverride}
          onChange={(e) => patchLocation({ venueNameOverride: e.target.value })}
        />
        <Input
          label="Address Override (blank = sync from event)"
          value={location.addressOverride}
          onChange={(e) => patchLocation({ addressOverride: e.target.value })}
        />
        <Input
          label="City Override (blank = sync from event)"
          value={location.cityOverride}
          onChange={(e) => patchLocation({ cityOverride: e.target.value })}
        />
        <Input
          label="Google Maps URL Override (blank = sync)"
          value={location.directionsUrlOverride}
          onChange={(e) => patchLocation({ directionsUrlOverride: e.target.value })}
        />
        <Textarea
          label="Landmark / Valet Note (optional)"
          value={location.landmarkNote}
          onChange={(e) => patchLocation({ landmarkNote: e.target.value })}
        />

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-1.5 rounded-lg border border-ivory-200 p-2 font-medium">
            <input
              type="checkbox"
              checked={location.showLanternPin}
              onChange={(e) => patchLocation({ showLanternPin: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Lantern Pin Glow
          </label>
          <label className="flex items-center gap-1.5 rounded-lg border border-ivory-200 p-2 font-medium">
            <input
              type="checkbox"
              checked={location.showCopyButton}
              onChange={(e) => patchLocation({ showCopyButton: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Copy Address Button
          </label>
        </div>
      </div>
    );
  }

  if (studioView === 'rsvp') {
    return (
      <div className="space-y-3 text-xs">
        <div className="border-b border-ivory-200 pb-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
            RSVP &amp; Celebration Theme
          </p>
          <h3 className="font-serif text-lg font-semibold text-maroon-900">
            RSVP &amp; Celebration Plan
          </h3>
        </div>

        <p className="rounded-lg bg-ivory-50 px-2.5 py-2 text-[11px] text-ink-600">
          Matches the global wedding theme and backdrop automatically. Attendee counts, travel &amp; hospitality questions remain controlled in Event Settings.
        </p>

        <div>
          <label className="block text-[11px] font-medium text-ink-600">Card Surface Style</label>
          <select
            value={rsvpVisual.surfaceStyle}
            onChange={(e) =>
              patchRsvp({
                surfaceStyle: e.target.value as typeof rsvpVisual.surfaceStyle,
              })
            }
            className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="match-invitation">Match Global Invitation Palette</option>
            <option value="parchment-gold">Antique Parchment &amp; Gold</option>
            <option value="ivory-royal">Ivory Marble &amp; Royal Gold</option>
            <option value="blush-rose">Soft Blush Rose &amp; Ivory</option>
          </select>
        </div>

        <Input
          label="Eyebrow Blessing Line"
          value={rsvpVisual.eyebrow}
          onChange={(e) => patchRsvp({ eyebrow: e.target.value })}
        />
        <Input
          label="RSVP Card Heading"
          value={rsvpVisual.heading}
          onChange={(e) => patchRsvp({ heading: e.target.value })}
        />
        <Textarea
          label="Subheading Message"
          value={rsvpVisual.subheading}
          onChange={(e) => patchRsvp({ subheading: e.target.value })}
        />
        <Input
          label="Celebration Summary Heading"
          value={rsvpVisual.celebrationPlanHeading}
          onChange={(e) => patchRsvp({ celebrationPlanHeading: e.target.value })}
        />

        <label className="flex items-center gap-2 rounded-lg border border-ivory-200 p-2 font-medium">
          <input
            type="checkbox"
            checked={rsvpVisual.showOrnamentalBorder}
            onChange={(e) => patchRsvp({ showOrnamentalBorder: e.target.checked })}
            className="h-3.5 w-3.5 accent-maroon-800"
          />
          Show Mughal Corner Filigree &amp; Double Border
        </label>
      </div>
    );
  }

  if (studioView === 'closing') {
    const closingBlock = cardConfig.blocks.find((b) => b.type === 'family-closing');
    const welcomingBlock = cardConfig.blocks.find((b) => b.type === 'welcoming-members');
    const groomFam = String(closingBlock?.data?.groomFamilyLabel || '');
    const brideFam = String(closingBlock?.data?.brideFamilyLabel || '');
    const welcomingMembersText = Array.isArray(welcomingBlock?.data?.members)
      ? (welcomingBlock.data.members as string[]).join('\n')
      : '';
    const patchFamilies = (patch: { groomFamilyLabel?: string; brideFamilyLabel?: string }) => {
      if (!closingBlock) return;
      onChangeCard({
        ...cardConfig,
        blocks: cardConfig.blocks.map((b) =>
          b.id === closingBlock.id ? { ...b, data: { ...b.data, ...patch } } : b,
        ),
      });
    };
    const patchWelcomingMembers = (rawText: string) => {
      if (!welcomingBlock) return;
      onChangeCard({
        ...cardConfig,
        blocks: cardConfig.blocks.map((b) =>
          b.id === welcomingBlock.id
            ? {
                ...b,
                data: {
                  ...b.data,
                  members: rawText.split(/\r?\n/),
                  layoutStyle: 'vertical',
                },
              }
            : b,
        ),
      });
    };

    return (
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-ivory-200 pb-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
              Section Inspector
            </p>
            <h3 className="font-serif text-lg font-semibold text-maroon-900">
              Wedding Closing Farewell
            </h3>
          </div>
          <label className="flex items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={closing.enabled}
              onChange={(e) => patchClosing({ enabled: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Visible
          </label>
        </div>

        <Input
          label="Farewell Headline"
          value={closing.headline}
          onChange={(e) => patchClosing({ headline: e.target.value })}
        />
        <Textarea
          label="Closing Blessing Note"
          value={closing.blessingNote}
          onChange={(e) => patchClosing({ blessingNote: e.target.value })}
        />

        {closingBlock && (
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Groom Family Name"
              value={groomFam}
              onChange={(e) => patchFamilies({ groomFamilyLabel: e.target.value })}
            />
            <Input
              label="Bride Family Name"
              value={brideFam}
              onChange={(e) => patchFamilies({ brideFamilyLabel: e.target.value })}
            />
          </div>
        )}

        {welcomingBlock && (
          <div className="space-y-1">
            <Textarea
              label="Looking Forward to Welcoming You (One Name per Line)"
              rows={5}
              placeholder={"Shyam Sundar Sarswat\nYogesh Sarswat\nVikash Sarswat\nAvinash Sarswat"}
              value={welcomingMembersText}
              onChange={(e) => patchWelcomingMembers(e.target.value)}
            />
            <p className="text-[11px] leading-relaxed text-ink-600">
              Each line displays centred one below another on the closing card. Venue location and contact details appear automatically below the names when set in Event Settings.
            </p>
          </div>
        )}

        <div className="space-y-1.5 rounded-xl border border-ivory-200 p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">
            Visual Ornamentation
          </p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={closing.showGaneshEmblem}
              onChange={(e) => patchClosing({ showGaneshEmblem: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Show Ganesh Ji Blessing Emblem
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={closing.showLanterns}
              onChange={(e) => patchClosing({ showLanterns: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Show Glowing Brass Lanterns
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={closing.showFlorals}
              onChange={(e) => patchClosing({ showFlorals: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Show Gentle Swaying Florals
          </label>
        </div>
      </div>
    );
  }

  // studioView === 'backdrop'
  return (
    <div className="space-y-3 text-xs">
      <div className="border-b border-ivory-200 pb-2">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
          Global Atmosphere
        </p>
        <h3 className="font-serif text-lg font-semibold text-maroon-900">
          Unified Invitation Backdrop
        </h3>
      </div>

      {!heroConfig || !onChangeHero ? (
        <p className="text-ink-600">
          Open Hero Studio to customize global invitation atmosphere.
        </p>
      ) : (
        <>
          <div>
            <label className="block text-[11px] font-medium text-ink-600">
              Environment Theme
            </label>
            <select
              value={heroConfig.continuousBackdropStyle || 'match-theme'}
              onChange={(e) =>
                onChangeHero({
                  ...heroConfig,
                  continuousBackdropStyle: e.target.value as ContinuousBackdropStyle,
                })
              }
              className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-2 text-xs"
            >
              {CONTINUOUS_BACKDROP_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <label className="block">
            Backdrop Richness ({heroConfig.backdropOpacity ?? 68}%)
            <input
              type="range"
              min={25}
              max={95}
              value={heroConfig.backdropOpacity ?? 68}
              onChange={(e) =>
                onChangeHero({ ...heroConfig, backdropOpacity: Number(e.target.value) })
              }
              className="mt-1 w-full accent-maroon-800"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              Vertical Position ({heroConfig.backdropPosY ?? 35}%)
              <input
                type="range"
                min={0}
                max={100}
                value={heroConfig.backdropPosY ?? 35}
                onChange={(e) =>
                  onChangeHero({ ...heroConfig, backdropPosY: Number(e.target.value) })
                }
                className="mt-1 w-full accent-maroon-800"
              />
            </label>
            <label className="block">
              Zoom ({heroConfig.backdropScale ?? 107}%)
              <input
                type="range"
                min={100}
                max={130}
                value={heroConfig.backdropScale ?? 107}
                onChange={(e) =>
                  onChangeHero({ ...heroConfig, backdropScale: Number(e.target.value) })
                }
                className="mt-1 w-full accent-maroon-800"
              />
            </label>
          </div>

          <div className="space-y-1.5 rounded-xl border border-ivory-200 p-2.5">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={heroConfig.backdropShowArches ?? true}
                onChange={(e) =>
                  onChangeHero({ ...heroConfig, backdropShowArches: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-maroon-800"
              />
              Show Architectural Arches &amp; Columns
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={heroConfig.backdropShowFlorals ?? true}
                onChange={(e) =>
                  onChangeHero({ ...heroConfig, backdropShowFlorals: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-maroon-800"
              />
              Show Foreground Florals &amp; Drifting Petals
            </label>
          </div>

          <input
            ref={backdropFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              await onUploadImage(file, 'hero_continuous_backdrop', (url) =>
                onChangeHero({
                  ...heroConfig,
                  continuousBackdropStyle: 'custom',
                  customBackdropUrl: url,
                }),
              );
            }}
          />
          <button
            type="button"
            onClick={() => backdropFileRef.current?.click()}
            disabled={Boolean(uploadingField)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 font-medium text-maroon-900 hover:bg-ivory-100"
          >
            <Plus className="h-3.5 w-3.5" />
            {uploadingField === 'hero_continuous_backdrop'
              ? 'Uploading...'
              : 'Upload Custom Global Backdrop'}
          </button>
        </>
      )}
    </div>
  );
}
