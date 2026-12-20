'use client';

import type {
  CoupleNameOrder,
  InvitationHostSide,
  SaveTheDateCustomizationConfig,
  SaveTheDateRsvpStatus,
} from '@utsavly/shared';
import { apiFetch, getStoredTokens } from '@/lib/api';
import type {
  PublicSaveTheDatePayload,
  SaveTheDateAnalyticsPayload,
  SaveTheDateFormData,
  SaveTheDateRecord,
  SaveTheDateShareHouseholdsPayload,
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
  isAutosave?: boolean;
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

  getPublic: (slug: string, opts?: { token?: string; guestSlug?: string }) => {
    const qs = new URLSearchParams();
    if (opts?.token) qs.set('t', opts.token);
    if (opts?.guestSlug) qs.set('invite', opts.guestSlug);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<PublicSaveTheDatePayload>(
      `/save-the-date/public/${encodeURIComponent(slug)}${suffix}`,
      { skipAuth: true },
    );
  },

  trackPublicMetric: (slug: string, kind: 'view' | 'share') =>
    apiFetch<{ tracked: boolean; kind: string }>(
      `/save-the-date/public/${encodeURIComponent(slug)}/track`,
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ kind }),
      },
    ),

  submitPublicRsvp: (
    slug: string,
    payload: {
      token?: string;
      guestSlug?: string;
      respondentName?: string;
      respondentPhone?: string;
      respondentEmail?: string;
      responseStatus: SaveTheDateRsvpStatus;
      adultsCount?: number;
      childrenCount?: number;
      expectedArrivalDate?: string;
      guestMessage?: string;
      customAnswers?: Array<{ questionId: string; answer: string }>;
    },
  ) =>
    apiFetch<{
      id: string;
      rsvpStage: 'SAVE_THE_DATE';
      matchedStatus: string;
      responseStatus: SaveTheDateRsvpStatus;
      adultsCount: number;
      childrenCount: number;
      confirmationMessage: string;
      respondedAt: string;
    }>(`/save-the-date/public/${encodeURIComponent(slug)}/rsvp`, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    }),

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

  duplicate: (
    id: string,
    payload?: {
      hostSide?: InvitationHostSide;
      coupleNameOrder?: CoupleNameOrder;
      variantLabel?: string;
    },
  ) =>
    apiFetch<SaveTheDateRecord>(`/save-the-date/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),

  getAnalytics: (
    id: string,
    filters?: { familySide?: string; guestGroup?: string; responseStatus?: string; search?: string },
  ) => {
    const qs = new URLSearchParams();
    if (filters?.familySide) qs.set('familySide', filters.familySide);
    if (filters?.guestGroup) qs.set('guestGroup', filters.guestGroup);
    if (filters?.responseStatus) qs.set('responseStatus', filters.responseStatus);
    if (filters?.search) qs.set('search', filters.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<SaveTheDateAnalyticsPayload>(
      `/save-the-date/${encodeURIComponent(id)}/analytics${suffix}`,
    );
  },

  getShareHouseholds: (id: string) =>
    apiFetch<SaveTheDateShareHouseholdsPayload>(
      `/save-the-date/${encodeURIComponent(id)}/share-households`,
    ),

  matchRsvp: (
    id: string,
    rsvpId: string,
    action: 'MERGED' | 'DISMISSED',
    householdId?: string,
  ) =>
    apiFetch(`/save-the-date/${encodeURIComponent(id)}/rsvps/${encodeURIComponent(rsvpId)}/match`, {
      method: 'POST',
      body: JSON.stringify({ action, ...(householdId ? { householdId } : {}) }),
    }),

  downloadAnalyticsCsv: async (
    id: string,
    filters?: { familySide?: string; guestGroup?: string; responseStatus?: string; search?: string },
  ) => {
    const qs = new URLSearchParams();
    if (filters?.familySide) qs.set('familySide', filters.familySide);
    if (filters?.guestGroup) qs.set('guestGroup', filters.guestGroup);
    if (filters?.responseStatus) qs.set('responseStatus', filters.responseStatus);
    if (filters?.search) qs.set('search', filters.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const base = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
    const { accessToken } = getStoredTokens();
    const res = await fetch(`${base}/save-the-date/${encodeURIComponent(id)}/analytics/export${suffix}`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });
    if (!res.ok) throw new Error('Unable to export CSV');
    return res.text();
  },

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
