'use client';

import React, { useMemo, useState } from 'react';
import {
  SAVE_THE_DATE_TEMPLATES,
  type SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import { Check } from 'lucide-react';
import type { SaveTheDateFormData, SaveTheDateTemplateItem } from '../types';
import { SaveTheDateRenderer } from './SaveTheDateRenderer';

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

export function SaveTheDateTemplateGallery({
  templates,
  selectedSlug,
  onSelect,
  formData,
  compact = false,
}: SaveTheDateTemplateGalleryProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const sourceList = useMemo(() => {
    if (templates && templates.length > 0) return templates;
    return SAVE_THE_DATE_TEMPLATES.map((tpl) => ({
      id: tpl.id,
      slug: tpl.slug,
      templateName: tpl.templateName,
      templateCategory: tpl.templateCategory,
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

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(sourceList.map((t) => t.templateCategory)));
    return ['All', ...uniq];
  }, [sourceList]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return sourceList;
    return sourceList.filter((t) => t.templateCategory === categoryFilter);
  }, [sourceList, categoryFilter]);

  const previewScale = compact ? 0.36 : 0.48;

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Template categories">
          {categories.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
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
      )}

      <div
        className={
          compact
            ? 'grid grid-cols-2 gap-3'
            : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        }
      >
        {filtered.map((tpl) => {
          const isSelected = selectedSlug === tpl.slug;
          const renderData = {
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
          };

          // Always preview thumbnails in portrait orientation for clean gallery grid alignment
          const thumbConfig = {
            ...tpl.templateConfig,
            layout: { ...tpl.templateConfig.layout, orientation: 'portrait' as const },
          };

          return (
            <button
              key={tpl.slug}
              type="button"
              onClick={() => onSelect(tpl)}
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
