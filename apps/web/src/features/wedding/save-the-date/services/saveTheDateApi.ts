'use client';

import type { SaveTheDateCustomizationConfig } from '@utsavly/shared';
import { apiFetch } from '@/lib/api';
import type {
  SaveTheDateFormData,
  SaveTheDateRecord,
  SaveTheDateTemplateItem,
} from '../types';

export interface SaveTheDateFeatureStatus {
  enabled: boolean;
  catalogV2Enabled?: boolean;
  templateCount: number;
  canvaRuntimeRequired?: boolean;
}

export interface SaveTheDateCatalogueQuery {
  search?: string;
  category?: string;
  style?: string;
  color?: string;
  collection?: string;
  sort?: 'featured' | 'popular' | 'recent' | 'name';
  limit?: number;
  offset?: number;
}

export interface SaveTheDateCatalogueResponse {
  items: SaveTheDateTemplateItem[];
  total: number;
  catalogV2Enabled: boolean;
  canvaRuntimeRequired: boolean;
  categories: string[];
  styles: string[];
  colors: string[];
  collections: string[];
}

function buildQueryString(query?: SaveTheDateCatalogueQuery): string {
  if (!query) return '';
  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.category && query.category !== 'All') params.set('category', query.category);
  if (query.style && query.style !== 'All') params.set('style', query.style);
  if (query.color && query.color !== 'All') params.set('color', query.color);
  if (query.collection && query.collection !== 'All') params.set('collection', query.collection);
  if (query.sort) params.set('sort', query.sort);
  if (query.limit) params.set('limit', String(query.limit));
  if (query.offset) params.set('offset', String(query.offset));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export interface SaveTheDateUpsertPayload extends Partial<SaveTheDateFormData> {
  selectedTemplateId?: string;
  selectedTemplateSlug?: string;
  customizationConfig?: SaveTheDateCustomizationConfig;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  slug?: string;
}

function cleanPayload(input: SaveTheDateUpsertPayload): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    if (k === 'weddingDate' && v === '') continue;
    if (k === 'eventId' && (v === '' || v === null)) {
      out[k] = undefined;
      continue;
    }
    if (typeof v === 'string' && v.trim() === '' && k !== 'groomName' && k !== 'brideName') {
      continue;
    }
    out[k] = v;
  }
  return out;
}

export const saveTheDateApi = {
  getStatus: () =>
    apiFetch<SaveTheDateFeatureStatus>('/save-the-date/status', { skipAuth: true }),

  listTemplates: (query?: SaveTheDateCatalogueQuery) =>
    apiFetch<SaveTheDateTemplateItem[]>(`/save-the-date/templates${buildQueryString(query)}`, {
      skipAuth: true,
    }),

  browseCatalogue: (query?: SaveTheDateCatalogueQuery) =>
    apiFetch<SaveTheDateCatalogueResponse>(`/save-the-date/catalogue${buildQueryString(query)}`, {
      skipAuth: true,
    }),

  list: () => apiFetch<SaveTheDateRecord[]>('/save-the-date'),

  getById: (id: string) => apiFetch<SaveTheDateRecord>(`/save-the-date/${encodeURIComponent(id)}`),

  create: (payload: SaveTheDateUpsertPayload) =>
    apiFetch<SaveTheDateRecord>('/save-the-date', {
      method: 'POST',
      body: JSON.stringify(cleanPayload(payload)),
    }),

  update: (id: string, payload: SaveTheDateUpsertPayload) =>
    apiFetch<SaveTheDateRecord>(`/save-the-date/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(cleanPayload(payload)),
    }),

  publish: (id: string, slug?: string) =>
    apiFetch<SaveTheDateRecord>(`/save-the-date/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
      body: JSON.stringify(slug ? { slug } : {}),
    }),

  unpublish: (id: string) =>
    apiFetch<SaveTheDateRecord>(`/save-the-date/${encodeURIComponent(id)}/unpublish`, {
      method: 'POST',
    }),

  remove: (id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/save-the-date/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  uploadMedia: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<{ id: string; publicUrl: string; fileName: string; mimeType: string }>(
      '/save-the-date/upload',
      {
        method: 'POST',
        body: formData,
        isFormData: true,
      },
    );
  },
};
