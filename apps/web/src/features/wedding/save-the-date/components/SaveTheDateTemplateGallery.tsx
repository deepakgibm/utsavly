'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  filterAndSortSaveTheDateTemplates,
  SAVE_THE_DATE_CATEGORIES,
  SAVE_THE_DATE_TEMPLATES,
  type SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import { Check, Crown, Monitor, PlusCircle, Search, Smartphone } from 'lucide-react';
import type { SaveTheDateFormData, SaveTheDateTemplateItem } from '../types';
import { SaveTheDateRenderer } from './SaveTheDateRenderer';

const RECENT_TEMPLATES_KEY = 'hu_std_recent_templates_v1';

interface SaveTheDateTemplateGalleryProps {
  templates?: SaveTheDateTemplateItem[];
  selectedSlug: SaveTheDateTemplateSlug | string;
  onSelect: (template: {
    id: string;
    slug: SaveTheDateTemplateSlug;
    templateName: string;
    templateConfig: SaveTheDateTemplateItem['templateConfig'];
    isPremium?: boolean;
  }) => void;
  formData?: Partial<SaveTheDateFormData>;
  compact?: boolean;
  allowPremiumTemplates?: boolean;
}

export function SaveTheDateTemplateGallery({
  templates,
  selectedSlug,
  onSelect,
  formData,
  compact = false,
  allowPremiumTemplates = true,
}: SaveTheDateTemplateGalleryProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewAspect, setPreviewAspect] = useState<'portrait' | 'landscape'>('portrait');
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_TEMPLATES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentSlugs(parsed.slice(0, 4));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const recordRecentSelection = (slug: string) => {
    const next = [slug, ...recentSlugs.filter((s) => s !== slug)].slice(0, 4);
    setRecentSlugs(next);
    try {
      window.localStorage.setItem(RECENT_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const sourceList = useMemo(() => {
    if (templates && templates.length > 0) return templates;
    return SAVE_THE_DATE_TEMPLATES.map((tpl) => ({
      id: tpl.id,
      slug: tpl.slug,
      templateName: tpl.templateName,
      templateCategory: tpl.templateCategory,
      designStyle: tpl.designStyle,
      primaryColour: tpl.primaryColour,
      isPremium: Boolean(tpl.isPremium),
      isFeatured: tpl.isFeatured,
      isPopular: tpl.isPopular,
      isTrending: tpl.isTrending,
      description: tpl.description,
      thumbnailUrl: null,
      tags: tpl.tags,
      accentSwatch: tpl.accentSwatch,
      backgroundSwatch: tpl.backgroundSwatch,
      sortOrder: tpl.sortOrder,
      sampleData: tpl.sampleData,
      templateConfig: tpl.templateConfig,
    }));
  }, [templates]);

  const categories = useMemo(
    () => ['All', ...SAVE_THE_DATE_CATEGORIES],
    [],
  );

  const filtered = useMemo(() => {
    return filterAndSortSaveTheDateTemplates(sourceList, {
      category: categoryFilter,
      search: searchQuery,
      sort: 'featured',
    });
  }, [sourceList, categoryFilter, searchQuery]);

  const recentTemplates = useMemo(
    () =>
      recentSlugs
        .map((s) => sourceList.find((t) => t.slug === s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [recentSlugs, sourceList],
  );

  const blankTemplate = useMemo(
    () => sourceList.find((t) => t.slug === 'blank-custom-canvas'),
    [sourceList],
  );

  const handleChoose = (tpl: (typeof sourceList)[number]) => {
    recordRecentSelection(tpl.slug);
    onSelect(tpl);
  };

  const previewScale = compact ? 0.36 : previewAspect === 'landscape' ? 0.36 : 0.48;

  return (
    <div className="space-y-4">
      {/* Search + Aspect Ratio / Blank Canvas controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search royal, minimalist, caricature, floral..."
            aria-label="Search Save the Date templates"
            className="w-full rounded-xl border border-ivory-300 bg-white py-2 pl-8 pr-3 text-xs text-ink-900 placeholder:text-ink-400 focus:border-maroon-700 focus:outline-none"
          />
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-ivory-300 bg-ivory-50 p-0.5">
              <button
                type="button"
                onClick={() => setPreviewAspect('portrait')}
                aria-pressed={previewAspect === 'portrait'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                  previewAspect === 'portrait'
                    ? 'bg-maroon-800 text-white'
                    : 'text-ink-700 hover:text-maroon-900'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Portrait
              </button>
              <button
                type="button"
                onClick={() => setPreviewAspect('landscape')}
                aria-pressed={previewAspect === 'landscape'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                  previewAspect === 'landscape'
                    ? 'bg-maroon-800 text-white'
                    : 'text-ink-700 hover:text-maroon-900'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" /> Landscape
              </button>
            </div>

            {blankTemplate && (
              <button
                type="button"
                onClick={() => handleChoose(blankTemplate)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-maroon-400 bg-white px-3 py-1.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
              >
                <PlusCircle className="h-3.5 w-3.5" /> Blank Canvas
              </button>
            )}
          </div>
        )}
      </div>

      {/* 14 Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Template categories">
        {categories.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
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

      {!compact && recentTemplates.length > 0 && categoryFilter === 'All' && !searchQuery && (
        <div className="rounded-xl border border-ivory-300 bg-ivory-50/70 p-2.5">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-600">
            Recently Used Templates
          </p>
          <div className="flex flex-wrap gap-2">
            {recentTemplates.map((rt) => (
              <button
                key={`recent-${rt.slug}`}
                type="button"
                onClick={() => handleChoose(rt)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  selectedSlug === rt.slug
                    ? 'border-maroon-800 bg-maroon-800 text-white'
                    : 'border-ivory-300 bg-white text-ink-800 hover:border-gold-500'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: rt.accentSwatch }}
                />
                {rt.templateName}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className={
          compact
            ? 'grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3'
            : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        }
      >
        {filtered.map((tpl) => {
          const isSelected = selectedSlug === tpl.slug;
          const renderData = {
            groomName: formData?.groomName?.trim() || tpl.sampleData.groomName,
            brideName: formData?.brideName?.trim() || tpl.sampleData.brideName,
            hostSide: formData?.hostSide,
            coupleNameOrder: formData?.coupleNameOrder,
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
          };

          const thumbConfig = {
            ...tpl.templateConfig,
            layout: {
              ...tpl.templateConfig.layout,
              orientation: previewAspect === 'landscape' ? ('landscape' as const) : ('portrait' as const),
            },
          };

          return (
            <button
              key={tpl.slug}
              type="button"
              onClick={() => handleChoose(tpl)}
              aria-pressed={isSelected}
              data-testid={`std-template-${tpl.slug}`}
              className={`group flex flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition-all ${
                isSelected
                  ? 'border-maroon-800 ring-2 ring-maroon-800/20 shadow-md'
                  : 'border-ivory-300 hover:border-gold-500 hover:shadow-soft'
              }`}
            >
              <div className="relative flex items-center justify-center bg-ivory-100/70 p-3">
                <div className="overflow-hidden rounded-lg shadow-md transition-transform duration-300 group-hover:scale-[1.02]">
                  <SaveTheDateRenderer
                    data={renderData}
                    config={thumbConfig}
                    scale={previewScale}
                    interactiveAudio={false}
                  />
                </div>
                <span
                  className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-2xs ${
                    tpl.isPremium
                      ? 'bg-gold-500 text-maroon-950'
                      : 'bg-white/95 text-emerald-800'
                  }`}
                >
                  {tpl.isPremium && <Crown className="h-2.5 w-2.5" />}
                  {tpl.isPremium ? (allowPremiumTemplates ? 'Premium' : 'Premium Plan') : 'Free'}
                </span>
                {isSelected && (
                  <span className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-maroon-800 text-white shadow">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              <div className={compact ? 'p-2.5' : 'p-3.5'}>
                <div className="flex items-center justify-between gap-2">
                  <p className={`font-serif font-semibold text-maroon-900 ${compact ? 'text-sm' : 'text-lg'}`}>
                    {tpl.templateName}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="h-3 w-3 rounded-full border border-black/10"
                      style={{ backgroundColor: tpl.backgroundSwatch }}
                      title="Background color"
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-black/10"
                      style={{ backgroundColor: tpl.accentSwatch }}
                      title="Accent color"
                    />
                  </div>
                </div>
                {!compact && (
                  <>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-gold-700">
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
            </button>
          );
        })}
      </div>
    </div>
  );
}
