'use client';

export type ConversionEventName =
  | 'page_view'
  | 'cta_click'
  | 'gallery_engagement'
  | 'demo_interaction'
  | 'personalized_preview_created'
  | 'lead_form_submitted'
  | 'whatsapp_click'
  | 'registration_completed'
  | 'customer_conversion';

export interface UtmAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  referrerPath?: string;
}

const UTM_STORAGE_KEY = 'hu_utm_attribution_v1';
const CONSENT_STORAGE_KEY = 'hu_analytics_consent_v1';

export type AnalyticsConsentState = 'unset' | 'granted' | 'denied';

export function getAnalyticsConsent(): AnalyticsConsentState {
  if (typeof window === 'undefined') return 'unset';
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'granted' || val === 'denied') return val;
  } catch {
    // ignore storage errors
  }
  return 'unset';
}

export function setAnalyticsConsent(state: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
  } catch {
    // ignore storage errors
  }
}

export function captureUtmParamsFromUrl(): UtmAttribution {
  if (typeof window === 'undefined') return {};
  try {
    const existingRaw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    const existing: UtmAttribution = existingRaw ? JSON.parse(existingRaw) : {};
    const params = new URLSearchParams(window.location.search);

    const next: UtmAttribution = {
      utmSource: params.get('utm_source')?.trim() || existing.utmSource,
      utmMedium: params.get('utm_medium')?.trim() || existing.utmMedium,
      utmCampaign: params.get('utm_campaign')?.trim() || existing.utmCampaign,
      utmContent: params.get('utm_content')?.trim() || existing.utmContent,
      utmTerm: params.get('utm_term')?.trim() || existing.utmTerm,
      referrerPath: existing.referrerPath || window.location.pathname,
    };

    window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return {};
  }
}

export function getStoredUtmParams(): UtmAttribution {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UtmAttribution) : {};
  } catch {
    return {};
  }
}

/**
 * Pushes sanitized non-PII marketing & conversion telemetry into window.dataLayer.
 * Never attaches guest names, emails, phones, or invitation tokens.
 */
export function trackConversionEvent(
  event: ConversionEventName,
  metadata: Record<string, string | number | boolean | undefined> = {},
): void {
  if (typeof window === 'undefined') return;
  if (getAnalyticsConsent() === 'denied') return;

  const utm = getStoredUtmParams();
  const safePayload: Record<string, unknown> = {
    event,
    page_path: window.location.pathname,
    ...(utm.utmSource ? { utm_source: utm.utmSource } : {}),
    ...(utm.utmMedium ? { utm_medium: utm.utmMedium } : {}),
    ...(utm.utmCampaign ? { utm_campaign: utm.utmCampaign } : {}),
    ...metadata,
  };

  const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push(safePayload);
}
