'use client';

import { apiFetch, getStoredTokens } from './api';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface SuperAdminDashboardData {
  range: {
    preset: string;
    startDate: string | null;
    endDate: string;
  };
  kpis: {
    users: {
      total: number;
      active: number;
      suspended: number;
      deleted: number;
      newRegistrations: number;
    };
    events: {
      total: number;
      published: number;
      draft: number;
      archived: number;
      upcoming: number;
      completed: number;
      newInRange: number;
    };
    invitations: {
      totalInvitationsIssued: number;
      totalInvitedHouseholds: number;
      totalInvitedIndividuals: number;
      sent: number;
      opened: number;
      responded: number;
      deliveryLogs: number;
    };
    rsvps: {
      totalResponses: number;
      accepted: number;
      declined: number;
      maybe: number;
      pending: number;
      expectedAttendees: number;
      adultAttendees: number;
      childAttendees: number;
    };
    logistics: {
      travelSubmissions: number;
      accommodationRequested: number;
      pickupRequested: number;
      dropRequested: number;
    };
  };
  charts: {
    userRegistrations: Array<{ date: string; count: number }>;
    eventCreations: Array<{ date: string; count: number }>;
    rsvpResponses: Array<{ date: string; count: number }>;
    eventCategories: Array<{ category: string; count: number }>;
  };
  recentUsers: Array<{
    id: string;
    fullName: string;
    email: string;
    authProvider: string;
    accountStatus: string;
    role: string;
    planTier: string;
    createdAt: string;
    _count: { ownedEvents: number };
  }>;
  topEvents: Array<{
    id: string;
    title: string;
    slug: string;
    eventType: string;
    status: string;
    mainEventDate: string | null;
    startDate: string;
    owner: { id: string; fullName: string; email: string };
    _count: { households: number; rsvps: number };
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
    actor: { id: string; fullName: string; email: string } | null;
    event: { id: string; title: string } | null;
  }>;
}

export interface SuperAdminUserRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  profileImage?: string | null;
  firebaseUid?: string | null;
  authProvider: string;
  accountStatus: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  planTier: 'FREE' | 'PREMIUM' | 'PROFESSIONAL';
  subscriptionPlanCode?: string;
  subscriptionStatus?: string;
  isSuspended: boolean;
  suspensionReason?: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  deletedAt: string | null;
  _count: { ownedEvents: number };
}

export interface SuperAdminEventRow {
  id: string;
  title: string;
  subtitle?: string | null;
  slug: string;
  eventType: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'MODERATED';
  honoreePrimaryName?: string | null;
  honoreeSecondaryName?: string | null;
  hostNames?: string | null;
  mainEventDate: string | null;
  startDate: string;
  endDate?: string | null;
  city: string | null;
  primaryVenueName: string | null;
  directionsUrl?: string | null;
  rsvpEnabled?: boolean;
  createdAt: string;
  deletedAt?: string | null;
  owner: { id: string; fullName: string; email: string; isSuspended?: boolean };
  invitationDesign?: {
    id: string;
    isPublished: boolean;
    theme?: { name: string; slug: string } | null;
  } | null;
  _count: { households: number; functions: number; rsvps: number };
}

export interface SuperAdminSearchResult {
  users: Array<{ id: string; fullName: string; email: string; role: string; accountStatus: string }>;
  events: Array<{ id: string; title: string; slug: string; eventType: string; status: string }>;
  guests: Array<{ id: string; householdName: string; eventId: string; event: { title: string } }>;
}

export const superAdminApi = {
  search: (q: string) =>
    apiFetch<SuperAdminSearchResult>(`/super-admin/search?q=${encodeURIComponent(q)}`),

  getDashboard: (params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    return apiFetch<SuperAdminDashboardData>(`/super-admin/dashboard?${qs.toString()}`);
  },

  listUsers: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<SuperAdminUserRow>>(`/super-admin/users?${qs.toString()}`);
  },

  createUser: (payload: {
    email: string;
    fullName: string;
    phone?: string;
    authMode?: 'LOCAL' | 'GOOGLE';
    planTier?: string;
    role?: 'USER' | 'ADMIN';
    sendSetupEmail?: boolean;
  }) =>
    apiFetch<{ user: SuperAdminUserRow; setupLink: string }>('/super-admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getUserDetails: (userId: string) => apiFetch<any>(`/super-admin/users/${userId}`),

  updateUser: (userId: string, payload: Record<string, unknown>) =>
    apiFetch<SuperAdminUserRow>(`/super-admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  suspendUser: (userId: string, payload: { suspend: boolean; reason?: string; unpublishEvents?: boolean }) =>
    apiFetch<any>(`/super-admin/users/${userId}/suspend`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getUserDeleteImpact: (userId: string) =>
    apiFetch<{
      user: { id: string; fullName: string; email: string; firebaseUid: string | null };
      ownedEventsCount: number;
      householdsCount: number;
      rsvpsCount: number;
      deliveriesCount: number;
      hasFirebaseAccount: boolean;
    }>(`/super-admin/users/${userId}/impact`),

  deleteUser: (
    userId: string,
    payload: { archiveOwnedEvents?: boolean; deleteFirebaseAccount?: boolean; reason?: string },
  ) =>
    apiFetch<{ deleted: boolean }>(`/super-admin/users/${userId}`, {
      method: 'DELETE',
      body: JSON.stringify(payload),
    }),

  restoreUser: (userId: string) =>
    apiFetch<any>(`/super-admin/users/${userId}/restore`, { method: 'POST' }),

  listEvents: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<SuperAdminEventRow>>(`/super-admin/events?${qs.toString()}`);
  },

  createEvent: (payload: Record<string, unknown>) =>
    apiFetch<SuperAdminEventRow>('/super-admin/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getEventDetails: (eventId: string) => apiFetch<any>(`/super-admin/events/${eventId}`),

  updateEvent: (eventId: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  setEventStatus: (eventId: string, status: string, reason?: string) =>
    apiFetch<any>(`/super-admin/events/${eventId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, reason }),
    }),

  deleteEvent: (eventId: string) =>
    apiFetch<any>(`/super-admin/events/${eventId}`, { method: 'DELETE' }),

  restoreEvent: (eventId: string) =>
    apiFetch<any>(`/super-admin/events/${eventId}/restore`, { method: 'POST' }),

  createFunction: (eventId: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/events/${eventId}/functions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFunction: (eventId: string, functionId: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/events/${eventId}/functions/${functionId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteFunction: (eventId: string, functionId: string) =>
    apiFetch<any>(`/super-admin/events/${eventId}/functions/${functionId}`, { method: 'DELETE' }),

  updateDesign: (eventId: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/events/${eventId}/design`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listInvitations: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<any>>(`/super-admin/invitations?${qs.toString()}`);
  },

  reissueInvitation: (householdId: string) =>
    apiFetch<any>(`/super-admin/invitations/${householdId}/reissue`, { method: 'POST' }),

  revokeInvitation: (householdId: string) =>
    apiFetch<any>(`/super-admin/invitations/${householdId}/revoke`, { method: 'POST' }),

  listGuests: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<any>>(`/super-admin/guests?${qs.toString()}`);
  },

  createGuest: (payload: Record<string, unknown>) =>
    apiFetch<any>('/super-admin/guests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGuest: (householdId: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/guests/${householdId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteGuest: (householdId: string) =>
    apiFetch<any>(`/super-admin/guests/${householdId}`, { method: 'DELETE' }),

  listRsvps: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<any>>(`/super-admin/rsvps?${qs.toString()}`);
  },

  updateRsvp: (householdId: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/rsvps/${householdId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteRsvp: (householdId: string) =>
    apiFetch<any>(`/super-admin/rsvps/${householdId}`, { method: 'DELETE' }),

  listTravelHospitality: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<any>>(`/super-admin/travel-hospitality?${qs.toString()}`);
  },

  listAuditLogs: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiFetch<PaginatedResponse<any>>(`/super-admin/audit-logs?${qs.toString()}`);
  },

  getSettings: () => apiFetch<any>('/super-admin/settings'),

  updateGeneralSettings: (settings: Record<string, unknown>) =>
    apiFetch<any>('/super-admin/settings/general', {
      method: 'PATCH',
      body: JSON.stringify({ settings }),
    }),

  updatePlanConfig: (tier: string, payload: Record<string, unknown>) =>
    apiFetch<any>(`/super-admin/settings/plans/${tier}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  toggleTemplate: (templateId: string, isActive: boolean) =>
    apiFetch<any>(`/super-admin/settings/templates/${templateId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  toggleTheme: (themeId: string, payload: { isActive?: boolean; isPremium?: boolean }) =>
    apiFetch<any>(`/super-admin/settings/themes/${themeId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAbuseReport: (reportId: string, status: string) =>
    apiFetch<any>(`/super-admin/settings/abuse-reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listContactInquiries: (status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiFetch<
      Array<{
        id: string;
        fullName: string;
        email: string;
        eventType: string | null;
        message: string;
        status: string;
        createdAt: string;
      }>
    >(`/super-admin/contact-inquiries${qs}`);
  },

  updateContactInquiry: (inquiryId: string, status: string) =>
    apiFetch<any>(`/super-admin/contact-inquiries/${inquiryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listLeads: (filters: Record<string, string | undefined> = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<{
      items: Array<any>;
      total: number;
      assignees: Array<{ id: string; fullName: string; email: string }>;
      summary: {
        total: number;
        newCount: number;
        qualifiedCount: number;
        wonCount: number;
        convertedCount: number;
      };
    }>(`/super-admin/leads${qs}`);
  },

  updateLead: (
    leadId: string,
    payload: {
      leadStatus?: string;
      conversionStatus?: string;
      assignedToUserId?: string | null;
      followUpAt?: string | null;
    },
  ) =>
    apiFetch<any>(`/super-admin/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  addLeadNote: (leadId: string, body: string) =>
    apiFetch<any>(`/super-admin/leads/${leadId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  downloadCsv: async (path: string, filename: string) => {
    const base =
      process.env.NEXT_PUBLIC_API_URL &&
      (typeof window === 'undefined' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        !process.env.NEXT_PUBLIC_API_URL.includes('localhost'))
        ? process.env.NEXT_PUBLIC_API_URL
        : '/api/v1';
    const { accessToken } = getStoredTokens();
    const res = await fetch(`${base}${path}`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export CSV');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
