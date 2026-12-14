'use client';

import React, { useRef, useState } from 'react';
import {
  applyHinduTemplatePreservingContent,
  CardBackdropPattern,
  CardBorderFrameStyle,
  CardCornerMotif,
  CardDecorativeSticker,
  CardFunctionMeta,
  CardWidthPreset,
  CinematicHeroConfig,
  createCustomCardBlock,
  CustomBlockData,
  DateMuhuratBlockData,
  DecorativeStickerElementKey,
  EnvelopeDesignConfig,
  FamilyClosingBlockData,
  FamilyLineageBlockData,
  FestivitiesBlockData,
  formatEventDate,
  getDefaultCinematicHeroConfig,
  getDefaultEnvelopeDesignConfig,
  GodBlessingsBlockData,
  HINDU_COLOR_PALETTES,
  HINDU_WEDDING_TEMPLATES,
  HinduTemplateId,
  HinduWeddingBlock,
  HinduWeddingCardConfig,
  InvitationMessageBlockData,
  RsvpInfoBlockData,
  SacredDeityKey,
  VenueLocationBlockData,
  WeddingLanguageMode,
  WelcomingMembersBlockData,
  CouplePersonBlockData,
} from '@utsavly/shared';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CardEventLiveContext,
  HinduWeddingCardCanvas,
} from '@/components/wedding/HinduWeddingCardCanvas';
import { DEITY_OPTIONS } from '@/components/wedding/HinduMotifs';
import { GuestRsvpFlow } from '@/components/guest/GuestRsvpFlow';
import { GrandReceptionCard } from '@/components/wedding/GrandReceptionCard';
import { InvitationContinuousBackdrop } from '@/components/wedding/InvitationContinuousBackdrop';
import { LocationMapCard } from '@/components/wedding/LocationMapCard';
import { OurStoryCarousel3D } from '@/components/wedding/OurStoryCarousel3D';
import { WeddingClosingSection } from '@/components/wedding/WeddingClosingSection';
import {
  InvitationSectionsStudioPanel,
  StudioSectionView,
} from './InvitationSectionsStudioPanel';
import { Input, Textarea } from '@/components/ui';

const FONT_OPTIONS = [
  'Cormorant Garamond',
  'Cinzel',
  'Playfair Display',
  'Plus Jakarta Sans',
  'Inter',
  'Noto Serif Devanagari',
  'Noto Sans Devanagari',
];

const STICKER_LIBRARY: Array<{ key: DecorativeStickerElementKey; label: string }> = [
  { key: 'ganesha', label: 'Ganesh Ji' },
  { key: 'kalash', label: 'Kalash' },
  { key: 'swastik', label: 'Swastik' },
  { key: 'om', label: 'Sacred Om' },
  { key: 'lotus', label: 'Lotus' },
  { key: 'marigold', label: 'Marigold' },
  { key: 'jasmine', label: 'Jasmine' },
  { key: 'peacock', label: 'Peacock' },
  { key: 'mandala', label: 'Mandala' },
  { key: 'diya', label: 'Diya' },
];

const FRAME_OPTIONS: Array<{ id: CardBorderFrameStyle; label: string }> = [
  { id: 'temple-arch', label: 'Temple Arch' },
  { id: 'mughal-jharokha', label: 'Mughal / Rajasthani Arch' },
  { id: 'antique-double-gold', label: 'Antique Double Gold' },
  { id: 'floral-garland', label: 'Floral Garland' },
  { id: 'south-temple-gopuram', label: 'South Indian Gopuram' },
  { id: 'minimal-hairline', label: 'Minimalist Hairline' },
];

const BACKDROP_OPTIONS: Array<{ id: CardBackdropPattern; label: string }> = [
  { id: 'marble', label: 'Carrara Marble' },
  { id: 'silk', label: 'Banarasi Silk Weave' },
  { id: 'handmade-paper', label: 'Handmade Paper' },
  { id: 'sandstone', label: 'Rajasthani Sandstone' },
  { id: 'mandala', label: 'Mandala Watermark' },
  { id: 'floral-jaali', label: 'Mughal Floral Jaali' },
  { id: 'none', label: 'Solid Clean' },
];

export function HinduCardDesignerStudio({
  cardConfig,
  onChange,
  eventCtx,
  onUploadImage,
  onJumpToRsvpPreview,
  heroConfig,
  onChangeHeroConfig,
  envelopeConfig,
  familyNamesFallback,
  galleryImageUrls = [],
}: {
  cardConfig: HinduWeddingCardConfig;
  onChange: (next: HinduWeddingCardConfig) => void;
  eventCtx: CardEventLiveContext;
  onUploadImage: (file: File, purpose: string) => Promise<string>;
  onJumpToRsvpPreview?: () => void;
  heroConfig?: CinematicHeroConfig;
  onChangeHeroConfig?: (next: CinematicHeroConfig) => void;
  envelopeConfig?: EnvelopeDesignConfig;
  familyNamesFallback?: string | null;
  galleryImageUrls?: string[];
}) {
  const [leftTab, setLeftTab] = useState<'blocks' | 'templates' | 'elements' | 'sections'>('blocks');
  const [studioView, setStudioView] = useState<StudioSectionView>('cards');
  const [activePage, setActivePage] = useState<number>(1);
  const [selectedBlockId, setSelectedBlockId] = useState<string>(
    cardConfig.blocks[0]?.id || 'god-blessings',
  );
  const [selectedStickerId, setSelectedStickerId] = useState<string>('');
  const [canvasViewport, setCanvasViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [newMemberName, setNewMemberName] = useState('');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const stickerUploadRef = useRef<HTMLInputElement>(null);

  const selectedBlock = cardConfig.blocks.find((b) => b.id === selectedBlockId) || null;
  const selectedSticker =
    cardConfig.decorativeStickers.find((s) => s.id === selectedStickerId) || null;

  const updateBlock = (
    blockId: string,
    updater: (block: HinduWeddingBlock) => HinduWeddingBlock,
  ) => {
    onChange({
      ...cardConfig,
      blocks: cardConfig.blocks.map((b) => (b.id === blockId ? updater(b) : b)),
    });
  };

  const updateBlockData = (blockId: string, patch: Record<string, unknown>) => {
    updateBlock(blockId, (b) => ({
      ...b,
      data: { ...b.data, ...patch },
    }));
  };

  const updateBlockStyle = (
    blockId: string,
    patch: Partial<HinduWeddingBlock['style']>,
  ) => {
    updateBlock(blockId, (b) => ({
      ...b,
      style: { ...b.style, ...patch },
    }));
  };

  const updateBlockLayout = (
    blockId: string,
    patch: Partial<HinduWeddingBlock['layout']>,
  ) => {
    updateBlock(blockId, (b) => ({
      ...b,
      layout: { ...b.layout, ...patch },
    }));
  };

  const moveBlockOrder = (blockId: string, dir: -1 | 1) => {
    const sorted = [...cardConfig.blocks].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const next = [...sorted];
    const tmp = next[idx];
    next[idx] = next[swapIdx];
    next[swapIdx] = tmp;
    onChange({
      ...cardConfig,
      blocks: next.map((b, i) => ({ ...b, order: i + 1 })),
    });
  };

  const addCustomBlock = (type: 'custom-text' | 'custom-divider' | 'custom-image') => {
    const nextOrder = cardConfig.blocks.length + 1;
    const created = createCustomCardBlock(
      type,
      activePage,
      nextOrder,
      cardConfig.palette,
      HINDU_WEDDING_TEMPLATES[0].headingFont,
      HINDU_WEDDING_TEMPLATES[0].bodyFont,
    );
    onChange({
      ...cardConfig,
      blocks: [...cardConfig.blocks, created],
    });
    setSelectedBlockId(created.id);
    setSelectedStickerId('');
  };

  const addSticker = (elementKey: DecorativeStickerElementKey, imageUrl?: string) => {
    const sticker: CardDecorativeSticker = {
      id: `stk-${Date.now().toString(36)}`,
      elementKey,
      ...(imageUrl ? { imageUrl } : {}),
      page: activePage,
      xPercent: 42,
      yPercent: 18,
      sizePx: 46,
      opacity: 0.88,
      rotationDeg: 0,
      color: cardConfig.palette.accent,
    };
    onChange({
      ...cardConfig,
      decorativeStickers: [...cardConfig.decorativeStickers, sticker],
    });
    setSelectedStickerId(sticker.id);
  };

  const uploadBlockImage = async (
    file: File,
    purpose: string,
    onDone: (url: string) => void,
  ) => {
    setUploadingField(purpose);
    try {
      const url = await onUploadImage(file, purpose);
      onDone(url);
    } finally {
      setUploadingField(null);
    }
  };

  const handleUploadStickerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadBlockImage(file, 'card_sticker', (url) => {
      addSticker('uploaded', url);
    });
  };

  const sortedBlocks = [...cardConfig.blocks].sort((a, b) => a.order - b.order);
  const resolvedHero = heroConfig || getDefaultCinematicHeroConfig();
  const resolvedEnvelope = envelopeConfig || getDefaultEnvelopeDesignConfig();
  const receptionFn =
    (eventCtx.functions || []).find((f) => /reception|gala|dinner/i.test(f.title)) || null;
  const godBlock = cardConfig.blocks.find((b) => b.type === 'god-blessings');
  const closingBlock = cardConfig.blocks.find((b) => b.type === 'family-closing');
  const welcomingBlock = cardConfig.blocks.find((b) => b.type === 'welcoming-members');
  const closingBlockData = closingBlock?.data as unknown as FamilyClosingBlockData | undefined;
  const welcomingBlockData = welcomingBlock?.data as unknown as WelcomingMembersBlockData | undefined;
  const patrikaDeityKey =
    ((typeof godBlock?.data?.deity === 'string' && godBlock.data.deity) ||
      'ganesha') as SacredDeityKey;
  const patrikaDeityUrl =
    typeof godBlock?.data?.customImageUrl === 'string' ? godBlock.data.customImageUrl : '';

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* LEFT PANEL: Content & Elements */}
      <div className="flex flex-col rounded-2xl border border-ivory-300 bg-white p-3.5 shadow-xs lg:col-span-3">
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-ivory-200 bg-ivory-50 p-1 text-[10px] font-semibold">
          <button
            type="button"
            onClick={() => setLeftTab('blocks')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
              leftTab === 'blocks' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-white'
            }`}
          >
            <Layers className="h-3 w-3" /> Blocks
          </button>
          <button
            type="button"
            onClick={() => setLeftTab('templates')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
              leftTab === 'templates' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-white'
            }`}
          >
            <LayoutTemplate className="h-3 w-3" /> Themes
          </button>
          <button
            type="button"
            onClick={() => setLeftTab('elements')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
              leftTab === 'elements' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-white'
            }`}
          >
            <Sparkles className="h-3 w-3" /> Decor
          </button>
          <button
            type="button"
            onClick={() => setLeftTab('sections')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
              leftTab === 'sections' ? 'bg-maroon-800 text-white' : 'text-ink-700 hover:bg-white'
            }`}
          >
            <Palette className="h-3 w-3" /> Sections
          </button>
        </div>

        {leftTab === 'blocks' && (
          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-0.5" style={{ maxHeight: '760px' }}>
            <div className="rounded-xl border border-ivory-200 bg-ivory-50/80 p-2.5">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                Add New Block to Page {activePage}
              </p>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => addCustomBlock('custom-text')}
                  className="flex items-center justify-center gap-1 rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-[11px] font-medium text-maroon-900 hover:bg-ivory-50"
                >
                  <Plus className="h-3 w-3" /> Text
                </button>
                <button
                  type="button"
                  onClick={() => addCustomBlock('custom-divider')}
                  className="flex items-center justify-center gap-1 rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-[11px] font-medium text-maroon-900 hover:bg-ivory-50"
                >
                  <Plus className="h-3 w-3" /> Divider
                </button>
                <button
                  type="button"
                  onClick={() => addCustomBlock('custom-image')}
                  className="flex items-center justify-center gap-1 rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-[11px] font-medium text-maroon-900 hover:bg-ivory-50"
                >
                  <ImageIcon className="h-3 w-3" /> Photo
                </button>
              </div>
            </div>

            {sortedBlocks.map((block, index) => {
              const isSelected = selectedBlockId === block.id && !selectedStickerId;
              const isCustom = block.type.startsWith('custom-');
              return (
                <div
                  key={block.id}
                  onClick={() => {
                    setStudioView('cards');
                    setSelectedBlockId(block.id);
                    setSelectedStickerId('');
                    setActivePage(block.page);
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-xs transition ${
                    isSelected
                      ? 'border-maroon-800 bg-maroon-50 shadow-2xs'
                      : 'border-ivory-200 bg-white hover:bg-ivory-50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-gold-100 px-1.5 py-0.5 text-[9px] font-semibold text-gold-900">
                        P{block.page}
                      </span>
                      <span
                        className={`truncate font-medium ${
                          block.visible ? 'text-maroon-900' : 'text-ink-400 line-through'
                        }`}
                      >
                        {block.label}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`Move ${block.label} up`}
                      disabled={index === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveBlockOrder(block.id, -1);
                      }}
                      className="rounded p-1 text-ink-500 hover:bg-ivory-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${block.label} down`}
                      disabled={index === sortedBlocks.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveBlockOrder(block.id, 1);
                      }}
                      className="rounded p-1 text-ink-500 hover:bg-ivory-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${block.visible ? 'Hide' : 'Show'} ${block.label}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateBlock(block.id, (b) => ({ ...b, visible: !b.visible }));
                      }}
                      className="rounded p-1 text-ink-600 hover:bg-ivory-100"
                    >
                      {block.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        aria-label={`Delete ${block.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onChange({
                            ...cardConfig,
                            blocks: cardConfig.blocks.filter((b) => b.id !== block.id),
                          });
                        }}
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {leftTab === 'templates' && (
          <div className="mt-3 space-y-2 overflow-y-auto pr-0.5" style={{ maxHeight: '760px' }}>
            <p className="rounded-lg bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-900">
              Switching templates preserves all names, lineages, custom blocks, and wording.
            </p>
            {HINDU_WEDDING_TEMPLATES.map((tpl) => {
              const active = cardConfig.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    onChange(
                      applyHinduTemplatePreservingContent(
                        cardConfig,
                        tpl.id as HinduTemplateId,
                      ),
                    )
                  }
                  className={`w-full rounded-xl border p-2.5 text-left transition ${
                    active ? 'ring-2 ring-maroon-800' : 'hover:bg-ivory-50'
                  }`}
                  style={{
                    backgroundColor: tpl.palette.background,
                    borderColor: tpl.palette.border,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-semibold" style={{ color: tpl.palette.primary }}>
                      {tpl.name}
                    </span>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-ink-700">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-ink-700">{tpl.subtitle}</p>
                </button>
              );
            })}
          </div>
        )}

        {leftTab === 'elements' && (
          <div className="mt-3 space-y-4 overflow-y-auto pr-0.5 text-xs" style={{ maxHeight: '760px' }}>
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                <Palette className="h-3.5 w-3.5" /> Cultural Palettes
              </p>
              <div className="space-y-1.5">
                {HINDU_COLOR_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => onChange({ ...cardConfig, palette: { ...pal } })}
                    className={`flex w-full items-center gap-2 rounded-xl border p-2 text-left ${
                      cardConfig.palette.id === pal.id
                        ? 'border-maroon-800 bg-maroon-50/50'
                        : 'border-ivory-200 hover:bg-ivory-50'
                    }`}
                  >
                    <span className="flex shrink-0 -space-x-1">
                      <span className="h-4 w-4 rounded-full border border-white" style={{ backgroundColor: pal.primary }} />
                      <span className="h-4 w-4 rounded-full border border-white" style={{ backgroundColor: pal.accent }} />
                      <span className="h-4 w-4 rounded-full border border-stone-300" style={{ backgroundColor: pal.background }} />
                    </span>
                    <span className="truncate font-medium text-ink-800">{pal.name}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {(['primary', 'accent', 'background', 'text'] as const).map((key) => (
                  <label key={key} className="block text-[10px] capitalize text-ink-600">
                    {key}
                    <input
                      type="color"
                      value={cardConfig.palette[key]}
                      onChange={(e) =>
                        onChange({
                          ...cardConfig,
                          palette: { ...cardConfig.palette, [key]: e.target.value },
                        })
                      }
                      className="mt-0.5 h-7 w-full cursor-pointer rounded border border-ivory-300"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Card Border Frame
              </label>
              <select
                value={cardConfig.borderFrameStyle}
                onChange={(e) =>
                  onChange({
                    ...cardConfig,
                    borderFrameStyle: e.target.value as CardBorderFrameStyle,
                  })
                }
                className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {FRAME_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Corner Motif
              </label>
              <select
                value={cardConfig.cornerMotif}
                onChange={(e) =>
                  onChange({ ...cardConfig, cornerMotif: e.target.value as CardCornerMotif })
                }
                className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="lotus">Lotus Corners</option>
                <option value="marigold">Marigold Corners</option>
                <option value="peacock">Peacock Corners</option>
                <option value="kalash">Kalash Corners</option>
                <option value="mandala">Mandala Corners</option>
                <option value="none">None</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Backdrop Texture Pattern
              </label>
              <select
                value={cardConfig.backdropPattern}
                onChange={(e) =>
                  onChange({
                    ...cardConfig,
                    backdropPattern: e.target.value as CardBackdropPattern,
                  })
                }
                className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {BACKDROP_OPTIONS.map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Add Decorative Symbols (Page {activePage})
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {STICKER_LIBRARY.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => addSticker(item.key)}
                    className="rounded-lg border border-ivory-300 bg-ivory-50/70 px-2 py-1.5 text-left text-[11px] font-medium text-maroon-900 hover:bg-gold-50"
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
              <input
                ref={stickerUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleUploadStickerFile}
              />
              <button
                type="button"
                onClick={() => stickerUploadRef.current?.click()}
                disabled={Boolean(uploadingField)}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-maroon-300 px-3 py-2 text-xs font-medium text-maroon-900 hover:bg-maroon-50/40"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingField === 'card_sticker'
                  ? 'Uploading...'
                  : 'Upload Custom Motif / Image'}
              </button>
            </div>
          </div>
        )}

        {leftTab === 'sections' && (
          <div className="mt-3 space-y-2 overflow-y-auto pr-0.5 text-xs" style={{ maxHeight: '760px' }}>
            <p className="rounded-lg bg-ivory-50 px-2.5 py-2 text-[11px] text-ink-600">
              Configure invitation chapters and preview them live in the centre canvas.
            </p>
            <button
              type="button"
              onClick={() => {
                setStudioView('cards');
                setActivePage(2);
                setSelectedBlockId('festivities');
                setSelectedStickerId('');
              }}
              className="flex w-full items-center justify-between rounded-xl border border-ivory-200 bg-white px-3 py-2.5 text-left hover:bg-ivory-50"
            >
              <div>
                <p className="font-semibold text-maroon-900">Festivities 3D Carousel</p>
                <p className="text-[10px] text-ink-500">Order, arch themes, illustrations &amp; attire swatches</p>
              </div>
              <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-900">
                P2
              </span>
            </button>
            {(
              [
                {
                  id: 'our-story' as const,
                  title: 'Our Story (3D Photos)',
                  desc: 'Golden Mughal arch photo carousel & milestones',
                },
                {
                  id: 'reception' as const,
                  title: 'Grand Reception Card',
                  desc: 'Emerald / Royal theme, white roses & sparkles',
                },
                {
                  id: 'location' as const,
                  title: 'Location Illustrated Map',
                  desc: 'Arabesque route, lantern pin, Directions & Copy',
                },
                {
                  id: 'rsvp' as const,
                  title: 'RSVP & Celebration Plan',
                  desc: 'Unified parchment & gold RSVP form and summary styling',
                },
                {
                  id: 'closing' as const,
                  title: 'Wedding Farewell Closing',
                  desc: 'Ganesh blessing, lanterns & family welcome',
                },
                {
                  id: 'backdrop' as const,
                  title: 'Global Invitation Backdrop',
                  desc: 'Unified palace / floral atmosphere across all sections',
                },
              ] as const
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setStudioView(sec.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                  studioView === sec.id
                    ? 'border-maroon-800 bg-maroon-50 shadow-2xs'
                    : 'border-ivory-200 bg-white hover:bg-ivory-50'
                }`}
              >
                <div>
                  <p className="font-semibold text-maroon-900">{sec.title}</p>
                  <p className="text-[10px] text-ink-500">{sec.desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CENTER PANEL: Live Invitation Card Canvas */}
      <div className="flex flex-col rounded-2xl border border-ivory-300 bg-stone-200/80 p-3.5 shadow-inner lg:col-span-5">
        <div className="mb-2 flex flex-wrap items-center gap-1 border-b border-stone-300/60 pb-2">
          {(
            [
              { id: 'cards', label: 'Patrika & Blocks' },
              { id: 'our-story', label: 'Our Story' },
              { id: 'reception', label: 'Reception' },
              { id: 'location', label: 'Location Map' },
              { id: 'rsvp', label: 'RSVP' },
              { id: 'closing', label: 'Closing' },
              { id: 'backdrop', label: 'Backdrop' },
            ] as Array<{ id: StudioSectionView; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStudioView(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                studioView === tab.id
                  ? 'bg-maroon-800 text-white shadow-2xs'
                  : 'bg-white/80 text-ink-700 hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {/* Page Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {Array.from({ length: cardConfig.pageCount }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => {
                  setStudioView('cards');
                  setActivePage(pageNum);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  studioView === 'cards' && activePage === pageNum
                    ? 'bg-maroon-800 text-white'
                    : 'border border-ivory-300 bg-white text-ink-700'
                }`}
              >
                Page {pageNum}
              </button>
            ))}
            {cardConfig.pageCount < 5 && (
              <button
                type="button"
                onClick={() => {
                  const nextCount = cardConfig.pageCount + 1;
                  onChange({
                    ...cardConfig,
                    pageCount: nextCount,
                    pageTitles: [...cardConfig.pageTitles, `Page ${nextCount}`],
                  });
                  setActivePage(nextCount);
                }}
                className="inline-flex items-center gap-0.5 rounded-lg border border-dashed border-maroon-400 bg-white px-2 py-1 text-[11px] font-medium text-maroon-800 hover:bg-maroon-50"
              >
                <Plus className="h-3 w-3" /> Page
              </button>
            )}
          </div>

          {/* Language & Viewport Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Invitation language"
              value={cardConfig.language}
              onChange={(e) =>
                onChange({ ...cardConfig, language: e.target.value as WeddingLanguageMode })
              }
              className="rounded-lg border border-ivory-300 bg-white px-2 py-1 text-xs font-medium"
            >
              <option value="bilingual">Bilingual (हिन्दी + EN)</option>
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
            <select
              aria-label="Card proportion"
              value={cardConfig.cardWidthPreset}
              onChange={(e) =>
                onChange({ ...cardConfig, cardWidthPreset: e.target.value as CardWidthPreset })
              }
              className="rounded-lg border border-ivory-300 bg-white px-2 py-1 text-xs"
            >
              <option value="classic-5x7">Classic 5×7</option>
              <option value="royal-tall">Royal Tall</option>
              <option value="square-keepsake">Square</option>
            </select>
            <button
              type="button"
              onClick={() =>
                setCanvasViewport((v) => (v === 'desktop' ? 'mobile' : 'desktop'))
              }
              className="rounded-lg border border-ivory-300 bg-white px-2 py-1 text-xs font-medium"
            >
              {canvasViewport === 'mobile' ? '375px Mobile' : 'Card Fit'}
            </button>
          </div>
        </div>

        <div
          className={`mx-auto w-full flex-1 overflow-y-auto py-1 transition-all ${
            canvasViewport === 'mobile' ? 'max-w-[375px]' : ''
          }`}
        >
          {studioView === 'cards' && (
            <HinduWeddingCardCanvas
              cardConfig={cardConfig}
              eventCtx={eventCtx}
              activePage={activePage}
              editable
              selectedBlockId={selectedBlockId}
              selectedStickerId={selectedStickerId}
              onSelectBlock={(id) => {
                setSelectedBlockId(id);
                setSelectedStickerId('');
              }}
              onSelectSticker={(id) => setSelectedStickerId(id)}
              onMoveBlock={(id, xPercent, yPercent) =>
                updateBlockLayout(id, { xPercent, yPercent, freePosition: true })
              }
              onResizeBlockWidth={(id, widthPercent) =>
                updateBlockLayout(id, { widthPercent })
              }
              onMoveSticker={(id, xPercent, yPercent) =>
                onChange({
                  ...cardConfig,
                  decorativeStickers: cardConfig.decorativeStickers.map((s) =>
                    s.id === id ? { ...s, xPercent, yPercent } : s,
                  ),
                })
              }
              onInlineTextSave={(id, field, value) => updateBlockData(id, { [field]: value })}
              onRsvpActionClick={onJumpToRsvpPreview}
            />
          )}

          {studioView === 'our-story' && (
            <OurStoryCarousel3D
              ourStory={cardConfig.ourStorySection}
              fallbackGalleryUrls={galleryImageUrls}
              palette={cardConfig.palette}
              editablePlaceholder
            />
          )}

          {studioView === 'reception' && (
            <GrandReceptionCard
              reception={cardConfig.receptionSection}
              receptionFunction={receptionFn}
              fallbackDate={eventCtx.mainEventDate || eventCtx.startDate}
              fallbackVenueName={eventCtx.primaryVenueName}
              fallbackAddress={eventCtx.venueAddress}
              fallbackCity={eventCtx.city}
              timezone={eventCtx.timezone || 'Asia/Kolkata'}
              palette={cardConfig.palette}
            />
          )}

          {studioView === 'location' && (
            <LocationMapCard
              location={cardConfig.locationSection}
              venueName={eventCtx.primaryVenueName}
              address={eventCtx.venueAddress}
              city={eventCtx.city}
              directionsUrl={eventCtx.directionsUrl}
              directionsLabel={eventCtx.directionsLabel}
              palette={cardConfig.palette}
            />
          )}

          {studioView === 'rsvp' && (
            <GuestRsvpFlow
              eventTitle={eventCtx.title || 'Wedding Celebration'}
              coupleOrHostNames={
                [eventCtx.honoreePrimaryName, eventCtx.honoreeSecondaryName]
                  .filter(Boolean)
                  .join(' & ') ||
                eventCtx.title ||
                'Couple'
              }
              startDate={
                eventCtx.mainEventDate || eventCtx.startDate || '2027-02-18T12:00:00.000Z'
              }
              endDate={
                eventCtx.mainEventDate || eventCtx.startDate || '2027-02-19T12:00:00.000Z'
              }
              primaryVenueName={eventCtx.primaryVenueName}
              city={eventCtx.city}
              canSubmitRsvp
              allowAdultsChildren
              attendeeNamesOptional
              maybeResponseEnabled={false}
              functions={(eventCtx.functions || []).map((f) => ({
                id: f.id,
                title: f.title,
                functionDate: f.functionDate,
                startTime: f.startTime,
                venueName: f.venueName,
              }))}
              rsvp={null}
              isDemoPreview
              onSubmit={async () => {}}
              primaryColor={cardConfig.palette.primary}
              accentColor={cardConfig.palette.accent}
              surfaceColor={cardConfig.palette.surface}
              backgroundColor={cardConfig.palette.background}
              borderColor={cardConfig.palette.border}
              textColor={cardConfig.palette.text}
              rsvpVisualConfig={cardConfig.rsvpSection}
            />
          )}

          {studioView === 'closing' && (
            <WeddingClosingSection
              closing={cardConfig.closingSection}
              palette={cardConfig.palette}
              deityKey={patrikaDeityKey}
              customDeityImageUrl={patrikaDeityUrl}
              groomFamilyLabel={closingBlockData?.groomFamilyLabel}
              brideFamilyLabel={closingBlockData?.brideFamilyLabel}
              familyNamesFallback={familyNamesFallback}
              welcomingHosts={(welcomingBlockData?.members || []).map((m) => m.trim()).filter(Boolean)}
              closingText={closingBlockData?.closingTextEn}
            />
          )}

          {studioView === 'backdrop' && (
            <div
              className="relative min-h-[520px] overflow-x-clip overflow-y-hidden rounded-2xl border shadow-md"
              style={{
                borderColor: cardConfig.palette.border,
                backgroundColor: cardConfig.palette.background,
              }}
            >
              <InvitationContinuousBackdrop
                heroConfig={resolvedHero}
                envelopeConfig={resolvedEnvelope}
                cardPalette={cardConfig.palette}
                compact
              />
              <div className="relative z-10 flex min-h-[520px] flex-col items-center justify-center p-6 text-center">
                <div
                  className="max-w-xs rounded-2xl border p-5 shadow-lg backdrop-blur-sm"
                  style={{
                    borderColor: cardConfig.palette.accent,
                    backgroundColor: `${cardConfig.palette.surface}e8`,
                  }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: cardConfig.palette.accent }}>
                    Live Backdrop Preview
                  </p>
                  <p className="mt-1 font-serif text-xl font-bold" style={{ color: cardConfig.palette.primary }}>
                    {eventCtx.title || 'Wedding Environment'}
                  </p>
                  <p className="mt-1.5 text-xs opacity-80" style={{ color: cardConfig.palette.text }}>
                    This unified palace / floral atmosphere continues behind Hero, Scrolls, Festivities, Story, Reception, Location, and Closing.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Section / Block / Sticker Properties */}
      <div
        className="space-y-4 overflow-y-auto rounded-2xl border border-ivory-300 bg-white p-4 shadow-xs lg:col-span-4"
        style={{ maxHeight: '860px' }}
      >
        {studioView !== 'cards' ? (
          <InvitationSectionsStudioPanel
            studioView={studioView}
            cardConfig={cardConfig}
            onChangeCard={onChange}
            heroConfig={heroConfig}
            onChangeHero={onChangeHeroConfig}
            eventCtx={eventCtx}
            uploadingField={uploadingField}
            onUploadImage={uploadBlockImage}
          />
        ) : selectedSticker ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-2">
              <h3 className="font-serif text-lg font-semibold text-maroon-900">
                Decorative Element
              </h3>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...cardConfig,
                    decorativeStickers: cardConfig.decorativeStickers.filter(
                      (s) => s.id !== selectedSticker.id,
                    ),
                  });
                  setSelectedStickerId('');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                X Position ({selectedSticker.xPercent}%)
                <input
                  type="range"
                  min={0}
                  max={85}
                  value={selectedSticker.xPercent}
                  onChange={(e) =>
                    onChange({
                      ...cardConfig,
                      decorativeStickers: cardConfig.decorativeStickers.map((s) =>
                        s.id === selectedSticker.id
                          ? { ...s, xPercent: Number(e.target.value) }
                          : s,
                      ),
                    })
                  }
                  className="mt-1 w-full accent-maroon-800"
                />
              </label>
              <label className="block">
                Y Position ({selectedSticker.yPercent}%)
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={selectedSticker.yPercent}
                  onChange={(e) =>
                    onChange({
                      ...cardConfig,
                      decorativeStickers: cardConfig.decorativeStickers.map((s) =>
                        s.id === selectedSticker.id
                          ? { ...s, yPercent: Number(e.target.value) }
                          : s,
                      ),
                    })
                  }
                  className="mt-1 w-full accent-maroon-800"
                />
              </label>
              <label className="block">
                Size ({selectedSticker.sizePx}px)
                <input
                  type="range"
                  min={22}
                  max={140}
                  value={selectedSticker.sizePx}
                  onChange={(e) =>
                    onChange({
                      ...cardConfig,
                      decorativeStickers: cardConfig.decorativeStickers.map((s) =>
                        s.id === selectedSticker.id
                          ? { ...s, sizePx: Number(e.target.value) }
                          : s,
                      ),
                    })
                  }
                  className="mt-1 w-full accent-maroon-800"
                />
              </label>
              <label className="block">
                Opacity ({Math.round(selectedSticker.opacity * 100)}%)
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={Math.round(selectedSticker.opacity * 100)}
                  onChange={(e) =>
                    onChange({
                      ...cardConfig,
                      decorativeStickers: cardConfig.decorativeStickers.map((s) =>
                        s.id === selectedSticker.id
                          ? { ...s, opacity: Number(e.target.value) / 100 }
                          : s,
                      ),
                    })
                  }
                  className="mt-1 w-full accent-maroon-800"
                />
              </label>
            </div>
            <label className="block">
              Element Colour
              <input
                type="color"
                value={selectedSticker.color}
                onChange={(e) =>
                  onChange({
                    ...cardConfig,
                    decorativeStickers: cardConfig.decorativeStickers.map((s) =>
                      s.id === selectedSticker.id ? { ...s, color: e.target.value } : s,
                    ),
                  })
                }
                className="mt-1 h-8 w-full cursor-pointer rounded border border-ivory-300"
              />
            </label>
          </div>
        ) : selectedBlock ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">
                  Block Inspector
                </p>
                <h3 className="font-serif text-lg font-semibold text-maroon-900">
                  {selectedBlock.label}
                </h3>
              </div>
              <label className="flex items-center gap-1.5 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={selectedBlock.visible}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, (b) => ({
                      ...b,
                      visible: e.target.checked,
                    }))
                  }
                  className="h-3.5 w-3.5 accent-maroon-800"
                />
                Visible
              </label>
            </div>

            {/* Block-specific content fields */}
            <BlockContentPropertiesForm
              block={selectedBlock}
              eventCtx={eventCtx}
              newMemberName={newMemberName}
              setNewMemberName={setNewMemberName}
              uploadingField={uploadingField}
              onUpdateData={(patch) => updateBlockData(selectedBlock.id, patch)}
              onUploadImage={uploadBlockImage}
            />

            {/* Common Layout & Typography Controls */}
            <div className="space-y-3 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-maroon-900">
                Typography, Layout &amp; Position
              </p>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-ink-600">Font Family</label>
                  <select
                    value={selectedBlock.style.fontFamily}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, { fontFamily: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-ink-600">Card Page</label>
                  <select
                    value={selectedBlock.page}
                    onChange={(e) => {
                      const nextPage = Number(e.target.value);
                      updateBlock(selectedBlock.id, (b) => ({ ...b, page: nextPage }));
                      setActivePage(nextPage);
                    }}
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {Array.from({ length: cardConfig.pageCount }, (_, i) => i + 1).map((p) => (
                      <option key={p} value={p}>
                        Page {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="block text-[11px] text-ink-600">
                  Size ({selectedBlock.style.fontSizePx}px)
                  <input
                    type="range"
                    min={11}
                    max={44}
                    value={selectedBlock.style.fontSizePx}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, {
                        fontSizePx: Number(e.target.value),
                      })
                    }
                    className="mt-2 w-full accent-maroon-800"
                  />
                </label>
                <div>
                  <label className="block text-[11px] text-ink-600">Weight</label>
                  <select
                    value={selectedBlock.style.fontWeight}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, {
                        fontWeight: e.target.value as HinduWeddingBlock['style']['fontWeight'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="400">Regular</option>
                    <option value="500">Medium</option>
                    <option value="600">SemiBold</option>
                    <option value="700">Bold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-ink-600">Align</label>
                  <select
                    value={selectedBlock.style.textAlign}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, {
                        textAlign: e.target.value as 'left' | 'center' | 'right',
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="block text-[11px] text-ink-600">
                  Text Colour
                  <input
                    type="color"
                    value={selectedBlock.style.color}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, { color: e.target.value })
                    }
                    className="mt-1 h-7 w-full cursor-pointer rounded border border-ivory-300"
                  />
                </label>
                <label className="block text-[11px] text-ink-600">
                  Border Colour
                  <input
                    type="color"
                    value={
                      selectedBlock.style.borderColor === 'transparent'
                        ? cardConfig.palette.border
                        : selectedBlock.style.borderColor
                    }
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, { borderColor: e.target.value })
                    }
                    className="mt-1 h-7 w-full cursor-pointer rounded border border-ivory-300"
                  />
                </label>
                <label className="block text-[11px] text-ink-600">
                  Border ({selectedBlock.style.borderWidth}px)
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={selectedBlock.style.borderWidth}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, {
                        borderWidth: Number(e.target.value),
                      })
                    }
                    className="mt-2 w-full accent-maroon-800"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[11px] text-ink-600">
                  Width ({selectedBlock.layout.widthPercent}%)
                  <input
                    type="range"
                    min={40}
                    max={100}
                    step={5}
                    value={selectedBlock.layout.widthPercent}
                    onChange={(e) =>
                      updateBlockLayout(selectedBlock.id, {
                        widthPercent: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-maroon-800"
                  />
                </label>
                <label className="block text-[11px] text-ink-600">
                  Spacing ({selectedBlock.style.paddingPx}px)
                  <input
                    type="range"
                    min={0}
                    max={32}
                    step={2}
                    value={selectedBlock.style.paddingPx}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock.id, {
                        paddingPx: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-maroon-800"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 pt-1 font-medium text-maroon-900">
                <input
                  type="checkbox"
                  checked={selectedBlock.layout.freePosition}
                  onChange={(e) =>
                    updateBlockLayout(selectedBlock.id, {
                      freePosition: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-maroon-800"
                />
                Free Drag Positioning (X/Y on Canvas)
              </label>

              {selectedBlock.layout.freePosition && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] text-ink-600">
                    X ({selectedBlock.layout.xPercent}%)
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={selectedBlock.layout.xPercent}
                      onChange={(e) =>
                        updateBlockLayout(selectedBlock.id, {
                          xPercent: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full accent-maroon-800"
                    />
                  </label>
                  <label className="block text-[11px] text-ink-600">
                    Y ({selectedBlock.layout.yPercent}%)
                    <input
                      type="range"
                      min={0}
                      max={88}
                      value={selectedBlock.layout.yPercent}
                      onChange={(e) =>
                        updateBlockLayout(selectedBlock.id, {
                          yPercent: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full accent-maroon-800"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="py-10 text-center text-xs text-ink-500">
            Click any block on the canvas or Left panel to customize its content and styling.
          </p>
        )}
      </div>
    </div>
  );
}

function BlockContentPropertiesForm({
  block,
  eventCtx,
  newMemberName,
  setNewMemberName,
  uploadingField,
  onUpdateData,
  onUploadImage,
}: {
  block: HinduWeddingBlock;
  eventCtx: CardEventLiveContext;
  newMemberName: string;
  setNewMemberName: (val: string) => void;
  uploadingField: string | null;
  onUpdateData: (patch: Record<string, unknown>) => void;
  onUploadImage: (file: File, purpose: string, onDone: (url: string) => void) => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  switch (block.type) {
    case 'god-blessings': {
      const d = block.data as unknown as GodBlessingsBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-ink-700">Selected Deity / Emblem</label>
            <select
              value={d.deity}
              onChange={(e) => {
                const chosen = DEITY_OPTIONS.find((x) => x.key === e.target.value);
                onUpdateData({
                  deity: e.target.value as SacredDeityKey,
                  ...(chosen && chosen.key !== 'custom' ? { headingHi: chosen.devanagari } : {}),
                });
              }}
              className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs"
            >
              {DEITY_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Hindi / Sanskrit Religious Heading"
            value={d.headingHi || ''}
            onChange={(e) => onUpdateData({ headingHi: e.target.value })}
          />
          <Input
            label="English Heading"
            value={d.headingEn || ''}
            onChange={(e) => onUpdateData({ headingEn: e.target.value })}
          />
          <Textarea
            label="Sanskrit / Hindi Shloka (optional)"
            value={d.shlokaHi || ''}
            onChange={(e) => onUpdateData({ shlokaHi: e.target.value })}
          />
          <Textarea
            label="English Blessing Meaning (optional)"
            value={d.shlokaEn || ''}
            onChange={(e) => onUpdateData({ shlokaEn: e.target.value })}
          />
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                await onUploadImage(f, 'card_deity_artwork', (url) =>
                  onUpdateData({ deity: 'custom', customImageUrl: url }),
                );
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 font-medium text-maroon-900 hover:bg-ivory-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadingField === 'card_deity_artwork'
                ? 'Uploading...'
                : 'Upload Custom Deity Artwork'}
            </button>
          </div>
        </div>
      );
    }

    case 'groom-lineage':
    case 'bride-lineage': {
      const d = block.data as unknown as FamilyLineageBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="Hindi Section Title"
            value={d.headingHi || ''}
            onChange={(e) => onUpdateData({ headingHi: e.target.value })}
          />
          <Input
            label="English Section Title"
            value={d.headingEn || ''}
            onChange={(e) => onUpdateData({ headingEn: e.target.value })}
          />
          <Input
            label="Grandfather's Full Name"
            placeholder="e.g., Shri / Late Shri..."
            value={d.grandfatherName || ''}
            onChange={(e) => onUpdateData({ grandfatherName: e.target.value })}
          />
          <Input
            label="Grandmother's Full Name"
            placeholder="e.g., Smt. ..."
            value={d.grandmotherName || ''}
            onChange={(e) => onUpdateData({ grandmotherName: e.target.value })}
          />
          <Input
            label="Father's Full Name"
            value={d.fatherName || ''}
            onChange={(e) => onUpdateData({ fatherName: e.target.value })}
          />
          <Input
            label="Mother's Full Name"
            value={d.motherName || ''}
            onChange={(e) => onUpdateData({ motherName: e.target.value })}
          />
          <Input
            label="Family Surname (optional)"
            value={d.surname || ''}
            onChange={(e) => onUpdateData({ surname: e.target.value })}
          />
        </div>
      );
    }

    case 'groom-details':
    case 'bride-details': {
      const d = block.data as unknown as CouplePersonBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label={d.role === 'groom' ? "Groom's Full Name" : "Bride's Full Name"}
            value={d.fullName || ''}
            onChange={(e) => onUpdateData({ fullName: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="English Title"
              value={d.honorificEn || ''}
              onChange={(e) => onUpdateData({ honorificEn: e.target.value })}
            />
            <Input
              label="Hindi Title"
              value={d.honorificHi || ''}
              onChange={(e) => onUpdateData({ honorificHi: e.target.value })}
            />
          </div>
          <Input
            label={d.role === 'groom' ? 'Son of (Parents line)' : 'Daughter of (Parents line)'}
            placeholder="e.g., Smt. Sunita & Shri Rajesh Kapoor"
            value={d.parentsLine || ''}
            onChange={(e) => onUpdateData({ parentsLine: e.target.value })}
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                await onUploadImage(f, `card_${d.role}_photo`, (url) =>
                  onUpdateData({ photoUrl: url }),
                );
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 font-medium text-maroon-900"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadingField === `card_${d.role}_photo` ? 'Uploading...' : 'Upload Photo (optional)'}
            </button>
            {d.photoUrl && (
              <button
                type="button"
                onClick={() => onUpdateData({ photoUrl: '' })}
                className="text-red-700 hover:underline"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
      );
    }

    case 'invitation-message': {
      const d = block.data as unknown as InvitationMessageBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="English Heading"
            value={d.headingEn || ''}
            onChange={(e) => onUpdateData({ headingEn: e.target.value })}
          />
          <Textarea
            label="English Invitation Wording"
            value={d.messageEn || ''}
            onChange={(e) => onUpdateData({ messageEn: e.target.value })}
          />
          <Input
            label="Hindi Heading"
            value={d.headingHi || ''}
            onChange={(e) => onUpdateData({ headingHi: e.target.value })}
          />
          <Textarea
            label="Hindi Invitation Wording"
            value={d.messageHi || ''}
            onChange={(e) => onUpdateData({ messageHi: e.target.value })}
          />
        </div>
      );
    }

    case 'date-muhurat': {
      const d = block.data as unknown as DateMuhuratBlockData;
      const syncedDate = formatEventDate(
        eventCtx.mainEventDate || eventCtx.startDate,
        eventCtx.timezone || 'Asia/Kolkata',
      );
      return (
        <div className="space-y-2.5 text-xs">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950">
            <p className="text-[10px] font-semibold uppercase tracking-wider">
              Synced Main Wedding Date
            </p>
            <p className="mt-0.5 font-semibold">{syncedDate || 'Set in Event Settings'}</p>
          </div>
          <Input
            label="Pheras / Vivah Time"
            placeholder={eventCtx.mainWeddingTime || 'e.g., 7:30 PM (Godhuli Vela)'}
            value={d.pherasTime || ''}
            onChange={(e) => onUpdateData({ pherasTime: e.target.value })}
          />
          <Input
            label="Auspicious Muhurat (optional)"
            placeholder="e.g., 8:15 PM – 9:45 PM"
            value={d.muhurat || ''}
            onChange={(e) => onUpdateData({ muhurat: e.target.value })}
          />
          <Input
            label="Hindu Calendar Date / Tithi (optional)"
            placeholder="e.g., Magha Shukla Saptami, Vikram Samvat 2083"
            value={d.tithi || ''}
            onChange={(e) => onUpdateData({ tithi: e.target.value })}
          />
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={d.showDayOfWeek}
              onChange={(e) => onUpdateData({ showDayOfWeek: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Calculate &amp; Show Day of the Week
          </label>
        </div>
      );
    }

    case 'festivities': {
      const d = block.data as unknown as FestivitiesBlockData;
      const hidden = new Set(d.hiddenFunctionIds || []);
      const orderIds = [...(d.functionOrderIds || [])];
      for (const fn of eventCtx.functions) {
        if (!orderIds.includes(fn.id)) orderIds.push(fn.id);
      }
      const fnMap = new Map(eventCtx.functions.map((f) => [f.id, f]));
      const ordered = orderIds.map((id) => fnMap.get(id)).filter((f): f is NonNullable<typeof f> => Boolean(f));

      const moveFn = (fid: string, dir: -1 | 1) => {
        const list = ordered.map((f) => f.id);
        const idx = list.indexOf(fid);
        const nextIdx = idx + dir;
        if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
        const copy = [...list];
        const tmp = copy[idx];
        copy[idx] = copy[nextIdx];
        copy[nextIdx] = tmp;
        onUpdateData({ functionOrderIds: copy });
      };

      const toggleFn = (fid: string) => {
        const next = new Set(hidden);
        if (next.has(fid)) next.delete(fid);
        else next.add(fid);
        onUpdateData({ hiddenFunctionIds: Array.from(next) });
      };

      const setFnMeta = (fid: string, patch: CardFunctionMeta) => {
        onUpdateData({
          functionMeta: {
            ...(d.functionMeta || {}),
            [fid]: { ...(d.functionMeta?.[fid] || {}), ...patch },
          },
        });
      };

      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="English Festivities Title"
            value={d.headingEn || ''}
            onChange={(e) => onUpdateData({ headingEn: e.target.value })}
          />
          <Input
            label="Hindi Festivities Title"
            value={d.headingHi || ''}
            onChange={(e) => onUpdateData({ headingHi: e.target.value })}
          />
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={d.showDressCode}
              onChange={(e) => onUpdateData({ showDressCode: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Show Dress Code &amp; Colour Theme on Card
          </label>
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              Card Visibility &amp; Display Order
            </p>
            {ordered.map((fn, i) => {
              const isHidden = hidden.has(fn.id);
              const meta = d.functionMeta?.[fn.id] || {};
              return (
                <div key={fn.id} className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-medium text-maroon-900">
                      <input
                        type="checkbox"
                        checked={!isHidden}
                        onChange={() => toggleFn(fn.id)}
                        className="h-3.5 w-3.5 accent-maroon-800"
                      />
                      <span className={isHidden ? 'line-through opacity-55' : ''}>{fn.title}</span>
                    </label>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => moveFn(fn.id, -1)}
                        className="rounded p-1 hover:bg-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={i === ordered.length - 1}
                        onClick={() => moveFn(fn.id, 1)}
                        className="rounded p-1 hover:bg-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1 text-[10px] text-ink-600">
                      Accent:
                      <input
                        type="color"
                        value={meta.colorTheme || '#7D1420'}
                        onChange={(e) => setFnMeta(fn.id, { colorTheme: e.target.value })}
                        className="h-5 w-7 cursor-pointer rounded border border-ivory-300"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-[10px] text-ink-600">
                      Swatch:
                      <input
                        type="color"
                        value={meta.dressCodeColorHex || '#EAB308'}
                        onChange={(e) => setFnMeta(fn.id, { dressCodeColorHex: e.target.value })}
                        className="h-5 w-7 cursor-pointer rounded border border-ivory-300"
                      />
                    </label>
                    <select
                      value={meta.illustrationKey || 'diya'}
                      onChange={(e) =>
                        setFnMeta(fn.id, {
                          illustrationKey: e.target.value as CardFunctionMeta['illustrationKey'],
                        })
                      }
                      className="rounded border border-ivory-300 bg-white px-2 py-0.5 text-[10px]"
                    >
                      <option value="diya">Diya</option>
                      <option value="haldi">Haldi</option>
                      <option value="mehendi">Mehendi</option>
                      <option value="sangeet">Sangeet</option>
                      <option value="wedding">Mandap / Vivah</option>
                      <option value="reception">Reception</option>
                      <option value="kalash">Kalash</option>
                    </select>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      placeholder={`Title (${fn.title})`}
                      value={meta.customTitle || ''}
                      onChange={(e) => setFnMeta(fn.id, { customTitle: e.target.value })}
                      className="rounded border border-ivory-300 bg-white px-2 py-1 text-[10px]"
                    />
                    <input
                      type="text"
                      placeholder="Custom Dress Code"
                      value={meta.customDressCode || ''}
                      onChange={(e) => setFnMeta(fn.id, { customDressCode: e.target.value })}
                      className="rounded border border-ivory-300 bg-white px-2 py-1 text-[10px]"
                    />
                    <input
                      type="text"
                      placeholder="Date / Time override"
                      value={meta.customDateLabel || ''}
                      onChange={(e) => setFnMeta(fn.id, { customDateLabel: e.target.value })}
                      className="rounded border border-ivory-300 bg-white px-2 py-1 text-[10px]"
                    />
                    <input
                      type="text"
                      placeholder="Venue override"
                      value={meta.customVenue || ''}
                      onChange={(e) => setFnMeta(fn.id, { customVenue: e.target.value })}
                      className="rounded border border-ivory-300 bg-white px-2 py-1 text-[10px]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'venue-location': {
      const d = block.data as unknown as VenueLocationBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950">
            <p className="text-[10px] font-semibold uppercase tracking-wider">Synced Event Venue</p>
            <p className="mt-0.5 font-semibold">{eventCtx.primaryVenueName || '—'}</p>
            <p className="text-[11px]">
              {[eventCtx.venueAddress, eventCtx.city].filter(Boolean).join(', ') || 'Edit in Event Settings'}
            </p>
          </div>
          <Input
            label="English Venue Heading"
            value={d.headingEn || ''}
            onChange={(e) => onUpdateData({ headingEn: e.target.value })}
          />
          <Textarea
            label="Optional Landmark / Hospitality Note"
            value={d.customVenueNote || ''}
            onChange={(e) => onUpdateData({ customVenueNote: e.target.value })}
          />
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={d.showMapIllustration}
              onChange={(e) => onUpdateData({ showMapIllustration: e.target.checked })}
              className="h-3.5 w-3.5 accent-maroon-800"
            />
            Show Decorative Location Pin / Motif
          </label>
        </div>
      );
    }

    case 'family-closing': {
      const d = block.data as unknown as FamilyClosingBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Textarea
            label="English Closing Message"
            value={d.closingTextEn || ''}
            onChange={(e) => onUpdateData({ closingTextEn: e.target.value })}
          />
          <Textarea
            label="Hindi Closing Message"
            value={d.closingTextHi || ''}
            onChange={(e) => onUpdateData({ closingTextHi: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Groom Family Name"
              placeholder="e.g., Kapoor"
              value={d.groomFamilyLabel || ''}
              onChange={(e) => onUpdateData({ groomFamilyLabel: e.target.value })}
            />
            <Input
              label="Bride Family Name"
              placeholder="e.g., Mehta"
              value={d.brideFamilyLabel || ''}
              onChange={(e) => onUpdateData({ brideFamilyLabel: e.target.value })}
            />
          </div>
        </div>
      );
    }

    case 'welcoming-members': {
      const d = block.data as unknown as WelcomingMembersBlockData;
      const members = d.members || [];
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="English Heading"
            value={d.headingEn || ''}
            onChange={(e) => onUpdateData({ headingEn: e.target.value })}
          />
          <Input
            label="Hindi Heading"
            value={d.headingHi || ''}
            onChange={(e) => onUpdateData({ headingHi: e.target.value })}
          />
          <div>
            <label className="block text-[11px] text-ink-600">Display Format</label>
            <select
              value={d.layoutStyle || 'chips'}
              onChange={(e) => onUpdateData({ layoutStyle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="chips">Pill Badges</option>
              <option value="columns">Two-Column List</option>
              <option value="inline">Inline Flowing</option>
            </select>
          </div>
          <div className="flex gap-1.5">
            <Input
              label="Add Family Member / Elder Name"
              placeholder="e.g., Uncle Ramesh & Aunt Kavita"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                if (!newMemberName.trim()) return;
                onUpdateData({ members: [...members, newMemberName.trim()] });
                setNewMemberName('');
              }}
              className="mt-5 shrink-0 rounded-xl bg-maroon-800 px-3 py-2 font-medium text-white"
            >
              Add
            </button>
          </div>
          {members.length > 0 && (
            <div className="space-y-1">
              {members.map((m, idx) => (
                <div
                  key={`${m}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-ivory-200 bg-ivory-50 px-2.5 py-1"
                >
                  <span>{m}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateData({
                        members: members.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'rsvp-info': {
      const d = block.data as unknown as RsvpInfoBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="Contact Person"
            placeholder="e.g., Vikram Kapoor"
            value={d.contactPerson || ''}
            onChange={(e) => onUpdateData({ contactPerson: e.target.value })}
          />
          <Input
            label="Contact Number"
            placeholder="+91 98..."
            value={d.contactNumber || ''}
            onChange={(e) => onUpdateData({ contactNumber: e.target.value })}
          />
          <Input
            label="Custom External RSVP URL (optional)"
            placeholder="Uses built-in interactive RSVP when blank"
            value={d.rsvpUrl || ''}
            onChange={(e) => onUpdateData({ rsvpUrl: e.target.value })}
          />
          <Textarea
            label="Accommodation Details"
            value={d.accommodationDetails || ''}
            onChange={(e) => onUpdateData({ accommodationDetails: e.target.value })}
          />
          <Textarea
            label="Travel Information"
            value={d.travelInfo || ''}
            onChange={(e) => onUpdateData({ travelInfo: e.target.value })}
          />
          <Textarea
            label="Additional Notes"
            value={d.additionalNotes || ''}
            onChange={(e) => onUpdateData({ additionalNotes: e.target.value })}
          />
        </div>
      );
    }

    case 'custom-image': {
      const d = block.data as unknown as CustomBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="Caption / Title"
            value={d.title || ''}
            onChange={(e) => onUpdateData({ title: e.target.value })}
          />
          <Input
            label="Image URL"
            value={d.imageUrl || ''}
            onChange={(e) => onUpdateData({ imageUrl: e.target.value })}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              await onUploadImage(f, 'card_custom_image', (url) =>
                onUpdateData({ imageUrl: url }),
              );
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 font-medium text-maroon-900"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploadingField === 'card_custom_image' ? 'Uploading...' : 'Upload Image'}
          </button>
        </div>
      );
    }

    case 'custom-divider': {
      const d = block.data as unknown as CustomBlockData;
      return (
        <div className="space-y-2 text-xs">
          <label className="block text-[11px] font-medium text-ink-600">Center Ornament</label>
          <select
            value={d.ornamentId || 'lotus'}
            onChange={(e) => onUpdateData({ ornamentId: e.target.value })}
            className="w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="lotus">Lotus</option>
            <option value="mandala">Mandala</option>
            <option value="kalash">Kalash</option>
            <option value="marigold">Marigold</option>
            <option value="peacock">Peacock</option>
            <option value="none">Line Only</option>
          </select>
        </div>
      );
    }

    default: {
      const d = block.data as unknown as CustomBlockData;
      return (
        <div className="space-y-2.5 text-xs">
          <Input
            label="Heading"
            value={d.title || ''}
            onChange={(e) => onUpdateData({ title: e.target.value })}
          />
          <Textarea
            label="Text Content"
            value={d.body || ''}
            onChange={(e) => onUpdateData({ body: e.target.value })}
          />
        </div>
      );
    }
  }
}
