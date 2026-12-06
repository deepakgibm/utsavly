'use client';

function getApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalHost && configured.includes('localhost')) {
      return '/api/v1';
    }
  }
  return configured;
}

const API_BASE = getApiBase();

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredTokens() {
  if (typeof window === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: window.localStorage.getItem('utsavly_access_token'),
    refreshToken: window.localStorage.getItem('utsavly_refresh_token'),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('utsavly_access_token', accessToken);
  window.localStorage.setItem('utsavly_refresh_token', refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('utsavly_access_token');
  window.localStorage.removeItem('utsavly_refresh_token');
}

async function tryRefreshToken(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearStoredTokens();
      return null;
    }
    const data = await res.json();
    setStoredTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; isFormData?: boolean } = {},
): Promise<T> {
  const { skipAuth, isFormData, ...fetchOpts } = options;
  const headers = new Headers(fetchOpts.headers);

  if (!isFormData && !headers.has('Content-Type') && fetchOpts.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...fetchOpts,
    headers,
  });

  if (res.status === 401 && !skipAuth) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      res = await fetch(`${API_BASE}${path}`, { ...fetchOpts, headers });
    } else if (typeof window !== 'undefined') {
      clearStoredTokens();
      window.dispatchEvent(new CustomEvent('utsavly:auth-expired'));
    }
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      msg = Array.isArray(errData.message)
        ? errData.message.join(', ')
        : errData.message || msg;
    } catch {
      // ignore json parse failure
    }
    throw new ApiError(msg, res.status);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    return (await res.text()) as unknown as T;
  }
  return res.json();
}

export async function serverApiFetch<T>(path: string): Promise<T> {
  const base =
    process.env.API_URL
      ? `${process.env.API_URL.replace(/\/$/, '')}/api/v1`
      : API_BASE;
  const res = await fetch(`${base}${path}`, { cache: 'no-store' });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      msg = errData.message || msg;
    } catch {
      // ignore
    }
    throw new ApiError(msg, res.status);
  }
  return res.json();
}
