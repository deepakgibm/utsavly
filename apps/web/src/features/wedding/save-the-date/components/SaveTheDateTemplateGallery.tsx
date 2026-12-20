'use client';

import React, { useMemo, useState } from 'react';
import {
  filterAndSortSaveTheDateTemplates,
  SAVE_THE_DATE_CATEGORIES,
  SAVE_THE_DATE_COLLECTIONS,
  SAVE_THE_DATE_COLOR_FAMILIES,
  SAVE_THE_DATE_COLOR_SWATCHES,
  SAVE_THE_DATE_DESIGN_STYLES,
  SAVE_THE_DATE_TEMPLATES,
  type SaveTheDateSortOption,
  type SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import {
  Check,
  Eye,
  Flame,
  Palette,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { SaveTheDateFormData, SaveTheDateTemplateItem } from '../types';
import { SaveTheDateRenderer } from './SaveTheDateRenderer';
import { SaveTheDateTemplatePreviewModal } from './SaveTheDateTemplatePreviewModal';

interface SaveTheDateTemplateGalleryProps {
  templates?: SaveTheDateTemplateItem[];
  selectedSlug: SaveTheDateTemplateSlug | string;
  onSelect: (template: {
    id: string;
    slug: SaveTheDateTemplateSlug;
    templateName: string;
    templateConfig: SaveTheDateTemplateItem['templateConfig'];
  }) => void;
  formData?: Partial<SaveTheDateFormData>;
  compact?: boolean;
}

const PAGE_SIZE = 12;

export function SaveTheDateTemplateGallery({
  templates,
  selectedSlug,
  onSelect,
  formData,
  compact = false,
}: SaveTheDateTemplateGalleryProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [collectionFilter, setCollectionFilter] = useState<string>('All');
  const [styleFilter, setStyleFilter] = useState<string>('All');
  const [colorFilter, setColorFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SaveTheDateSortOption>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [previewTemplate, setPreviewTemplate] = useState<SaveTheDateTemplateItem | null>(null);

  const sourceList = useMemo<SaveTheDateTemplateItem[]>(() => {
    if (templates && templates.length > 0) return templates;
    return SAVE_THE_DATE_TEMPLATES.map((tpl) => ({
      id: tpl.id,
      slug: tpl.slug,
      templateName: tpl.templateName,
      templateCategory: tpl.templateCategory,
      designStyle: tpl.designStyle,
      primaryColour: tpl.primaryColour,
      description: tpl.description,
      thumbnailUrl: tpl.previewImageUrl ?? null,
      previewImageUrl: tpl.previewImageUrl ?? null,
      assetReferences: tpl.assetReferences,
      tags: tpl.tags,
      accentSwatch: tpl.accentSwatch,
      backgroundSwatch: tpl.backgroundSwatch,
      sortOrder: tpl.sortOrder,
      popularityScore: tpl.popularityScore,
      isFeatured: tpl.isFeatured,
      isPopular: tpl.isPopular,
      isTrending: tpl.isTrending,
      addedAt: tpl.addedAt,
      sampleData: tpl.sampleData,
      templateConfig: tpl.templateConfig,
    }));
  }, [templates]);

  const categories = useMemo(() => {
    const present = new Set(sourceList.map((t) => t.templateCategory));
    const ordered = SAVE_THE_DATE_CATEGORIES.filter((c) => present.has(c));
    const extras = Array.from(present).filter(
      (c) => !SAVE_THE_DATE_CATEGORIES.includes(c as (typeof SAVE_THE_DATE_CATEGORIES)[number]),
    );
    return ['All', ...ordered, ...extras];
  }, [sourceList]);

  const filtered = useMemo(() => {
    return filterAndSortSaveTheDateTemplates(sourceList, {
      search,
      category: categoryFilter,
      collection: collectionFilter,
      style: styleFilter,
      color: colorFilter,
      sort: sortBy,
    });
  }, [sourceList, search, categoryFilter, collectionFilter, styleFilter, colorFilter, sortBy]);

  const displayed = compact ? filtered : filtered.slice(0, visibleCount);
  const hasMore = !compact && displayed.length < filtered.length;

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'All' ||
    collectionFilter !== 'All' ||
    styleFilter !== 'All' ||
    colorFilter !== 'All';

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setCollectionFilter('All');
    setStyleFilter('All');
    setColorFilter('All');
    setSortBy('featured');
    setVisibleCount(PAGE_SIZE);
  };

  const buildRenderData = (tpl: SaveTheDateTemplateItem) => ({
    groomName: formData?.groomName?.trim() || tpl.sampleData.groomName,
    brideName: formData?.brideName?.trim() || tpl.sampleData.brideName,
    introMessage: formData?.introMessage?.trim() || tpl.sampleData.introMessage,
    weddingDate: formData?.weddingDate || tpl.sampleData.weddingDate,
    weddingTime: formData?.weddingTime?.trim() || tpl.sampleData.weddingTime,
    showTime: formData?.showTime ?? true,
    venueName: formData?.venueName?.trim() || tpl.sampleData.venueName,
    venueAddress: formData?.venueAddress?.trim() || tpl.sampleData.venueAddress,
    city: formData?.city?.trim() || tpl.sampleData.city,
    state: formData?.state?.trim() || tpl.sampleData.state,
    pinCode: formData?.pinCode?.trim() || '',
    message: formData?.message?.trim() || tpl.sampleData.message,
    familyNames: formData?.familyNames?.trim() || tpl.sampleData.familyNames,
    contactDetails: formData?.contactDetails?.trim() || '',
  });

  const previewScale = compact ? 0.34 : 0.46;

  return (
    <div className="space-y-4">
      {/* Search + Sort Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder={
              compact
                ? 'Search templates...'
                : 'Search 60+ designs (e.g., Mughal, Newspaper, Passport, Minimal)...'
            }
            aria-label="Search Save the Date templates"
            data-testid="std-catalog-search"
            className="h-10 w-full rounded-xl border border-ivory-300 bg-white pl-9 pr-3 text-xs text-ink-900 placeholder:text-ink-400 focus:border-maroon-700 focus:outline-none focus:ring-2 focus:ring-maroon-700/15"
          />
        </div>

        {!compact && (
          <>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SaveTheDateSortOption)}
              aria-label="Sort templates"
              data-testid="std-catalog-sort"
              className="h-10 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-medium text-ink-800 focus:border-maroon-700 focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="popular">Sort: Most Popular</option>
              <option value="recent">Sort: Recently Added</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                showFilters || styleFilter !== 'All' || colorFilter !== 'All'
                  ? 'border-maroon-800 bg-maroon-50 text-maroon-900'
                  : 'border-ivory-300 bg-white text-ink-700 hover:border-gold-500'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {(styleFilter !== 'All' || colorFilter !== 'All') && (
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-maroon-800 text-[10px] text-white">
                  {Number(styleFilter !== 'All') + Number(colorFilter !== 'All')}
                </span>
              )}
            </button>
          </>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-maroon-800 hover:bg-maroon-50"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Expandable Color & Style Filter Panel */}
      {!compact && showFilters && (
        <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-600">
              <Palette className="h-3.5 w-3.5" /> Color
            </span>
            <button
              type="button"
              onClick={() => {
                setColorFilter('All');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                colorFilter === 'All'
                  ? 'border-maroon-800 bg-maroon-800 text-white'
                  : 'border-ivory-300 bg-white text-ink-700'
              }`}
            >
              All Colors
            </button>
            {SAVE_THE_DATE_COLOR_FAMILIES.map((cf) => {
              const active = colorFilter === cf;
              return (
                <button
                  key={cf}
                  type="button"
                  onClick={() => {
                    setColorFilter(active ? 'All' : cf);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-300 bg-white text-ink-700 hover:border-gold-500'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: SAVE_THE_DATE_COLOR_SWATCHES[cf] }}
                    aria-hidden="true"
                  />
                  {cf}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-600">
              Style
            </span>
            <button
              type="button"
              onClick={() => {
                setStyleFilter('All');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                styleFilter === 'All'
                  ? 'border-maroon-800 bg-maroon-800 text-white'
                  : 'border-ivory-300 bg-white text-ink-700'
              }`}
            >
              All Styles
            </button>
            {SAVE_THE_DATE_DESIGN_STYLES.map((st) => {
              const active = styleFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStyleFilter(active ? 'All' : st);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-300 bg-white text-ink-700 hover:border-gold-500'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Curated Collections Shelf */}
      {!compact && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Curated collections">
          {['All', ...SAVE_THE_DATE_COLLECTIONS].map((col) => {
            const active = collectionFilter === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => {
                  setCollectionFilter(col);
                  setCategoryFilter('All');
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-gold-600 bg-gold-100 text-maroon-900 shadow-sm'
                    : 'border-ivory-300 bg-ivory-50 text-ink-600 hover:border-gold-400 hover:text-maroon-900'
                }`}
              >
                {col === 'All' ? 'All Collections' : col}
              </button>
            );
          })}
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Template categories">
        {categories.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setCategoryFilter(cat);
                setCollectionFilter('All');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-maroon-800 text-white shadow-sm'
                  : 'border border-ivory-300 bg-white text-ink-700 hover:border-gold-500 hover:text-maroon-900'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      {!compact && (
        <p className="text-xs text-ink-500" data-testid="std-catalog-count">
          Showing <strong className="text-maroon-900">{displayed.length}</strong> of{' '}
          <strong className="text-maroon-900">{filtered.length}</strong> designs
          {collectionFilter !== 'All' ? ` in ${collectionFilter}` : ''}
          {categoryFilter !== 'All' ? ` · ${categoryFilter}` : ''}
        </p>
      )}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ivory-300 bg-ivory-50 p-10 text-center">
          <p className="font-serif text-xl font-semibold text-maroon-900">
            No matching templates found
          </p>
          <p className="mt-1 text-xs text-ink-600">
            Try clearing one of your filters or searching with a different keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-maroon-800 px-4 py-2 text-xs font-semibold text-white hover:bg-maroon-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div
          className={
            compact
              ? 'grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4'
              : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }
        >
          {displayed.map((tpl) => {
            const isSelected = selectedSlug === tpl.slug;
            const renderData = buildRenderData(tpl);
            const thumbConfig = {
              ...tpl.templateConfig,
              layout: { ...tpl.templateConfig.layout, orientation: 'portrait' as const },
            };

            return (
              <div
                key={tpl.slug}
                data-testid={`std-template-${tpl.slug}`}
                className={`group flex flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition-all ${
                  compact ? '' : 'std-catalog-card-defer'
                } ${
                  isSelected
                    ? 'border-maroon-800 ring-2 ring-maroon-800/20 shadow-md'
                    : 'border-ivory-300 hover:border-gold-500 hover:shadow-soft'
                }`}
              >
                {/* Live Preview Surface */}
                <button
                  type="button"
                  onClick={() => onSelect(tpl)}
                  aria-pressed={isSelected}
                  className="relative flex w-full items-center justify-center bg-ivory-100/75 p-3 focus:outline-none"
                >
                  <div className="overflow-hidden rounded-lg shadow-md transition-transform duration-300 group-hover:scale-[1.03]">
                    <SaveTheDateRenderer
                      data={renderData}
                      config={thumbConfig}
                      scale={previewScale}
                      interactiveAudio={false}
                    />
                  </div>

                  {/* Subtle Status Badges */}
                  {!compact && (tpl.isFeatured || tpl.isTrending) && (
                    <span
                      className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm ${
                        tpl.isTrending
                          ? 'bg-maroon-800 text-white'
                          : 'bg-gold-100 text-maroon-900 ring-1 ring-gold-300'
                      }`}
                    >
                      {tpl.isTrending ? (
                        <>
                          <Flame className="h-2.5 w-2.5" /> Trending
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-2.5 w-2.5" /> Featured
                        </>
                      )}
                    </span>
                  )}

                  {isSelected && (
                    <span className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-maroon-800 text-white shadow">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>

                {/* Card Details & Actions */}
                <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-2.5' : 'p-3.5'}`}>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className={`font-serif font-semibold leading-snug text-maroon-900 ${compact ? 'text-sm' : 'text-[17px]'}`}>
                        {tpl.templateName}
                      </p>
                      <div className="mt-1 flex shrink-0 items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: tpl.backgroundSwatch }}
                          title="Background color"
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: tpl.accentSwatch }}
                          title="Accent color"
                        />
                      </div>
                    </div>

                    {!compact && (
                      <>
                        <p className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-gold-700">
                          {tpl.templateCategory}
                        </p>
                        {tpl.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-600">
                            {tpl.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {!compact && (
                    <div className="mt-3.5 flex items-center gap-2 border-t border-ivory-200 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setPreviewTemplate(tpl)}
                        data-testid={`std-preview-btn-${tpl.slug}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-ivory-300 bg-white px-2.5 text-[11px] font-semibold text-ink-800 transition hover:border-maroon-700 hover:text-maroon-900"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelect(tpl)}
                        className={`inline-flex h-8 flex-1 items-center justify-center rounded-lg px-2.5 text-[11px] font-semibold transition ${
                          isSelected
                            ? 'bg-emerald-700 text-white'
                            : 'bg-maroon-800 text-white hover:bg-maroon-700'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Customize'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Progressive Load More Button */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            data-testid="std-load-more"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-maroon-800 bg-white px-6 text-xs font-semibold text-maroon-900 shadow-sm transition hover:bg-maroon-50"
          >
            Load More Designs ({filtered.length - displayed.length} remaining)
          </button>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      <SaveTheDateTemplatePreviewModal
        template={previewTemplate}
        renderData={previewTemplate ? buildRenderData(previewTemplate) : {}}
        onClose={() => setPreviewTemplate(null)}
        onCustomize={(tpl) => onSelect(tpl)}
      />
    </div>
  );
}
