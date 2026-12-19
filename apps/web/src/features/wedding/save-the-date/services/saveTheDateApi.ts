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
  templateCount: number;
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

  listTemplates: () =>
    apiFetch<SaveTheDateTemplateItem[]>('/save-the-date/templates', { skipAuth: true }),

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
