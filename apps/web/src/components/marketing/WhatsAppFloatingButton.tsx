'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import {
  captureUtmParamsFromUrl,
  getAnalyticsConsent,
  setAnalyticsConsent,
  trackConversionEvent,
} from '@/lib/analytics';
import { apiFetch } from '@/lib/api';

interface PublicMarketingConfig {
  whatsappEnabled: boolean;
  whatsappNumber: string | null;
  whatsappDefaultMessage: string;
}

function getContextualMessage(pathname: string, defaultMessage: string): string {
  if (pathname.startsWith('/partners')) {
    return 'Hello Hamara Utsav team! I am a wedding planner / partner interested in collaborating.';
  }
  if (pathname.startsWith('/preview')) {
    return 'Hello Hamara Utsav team! I just tried the personalized wedding invitation preview and have a question.';
  }
  if (pathname.startsWith('/templates')) {
    return 'Hello Hamara Utsav team! I would love help customizing an invitation design.';
  }
  if (pathname.startsWith('/pricing')) {
    return 'Hello Hamara Utsav team! I have a question about plans and guest allowances.';
  }
  if (pathname.startsWith('/solutions/')) {
    return 'Hello Hamara Utsav team! I would like a guided walkthrough of your event & RSVP platform.';
  }
  return defaultMessage;
}

export function PublicConversionChrome() {
  const pathname = usePathname() || '/';
  const [config, setConfig] = useState<PublicMarketingConfig | null>(null);
  const [consent, setConsent] = useState<'unset' | 'granted' | 'denied'>('granted');

  useEffect(() => {
    captureUtmParamsFromUrl();
    setConsent(getAnalyticsConsent());
    trackConversionEvent('page_view');
  }, [pathname]);

  useEffect(() => {
    apiFetch<PublicMarketingConfig>('/public/marketing-config', { skipAuth: true })
      .then((res) => setConfig(res))
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const showWhatsApp = Boolean(config?.whatsappEnabled && config?.whatsappNumber);
  const cleanNumber = (config?.whatsappNumber || '').replace(/[^\d]/g, '');
  const prefilled = encodeURIComponent(
    getContextualMessage(
      pathname,
      config?.whatsappDefaultMessage ||
        'Hello Hamara Utsav team! I would like help planning my celebration.',
    ),
  );

  return (
    <>
      {showWhatsApp && cleanNumber && (
        <a
          href={`https://wa.me/${cleanNumber}?text=${prefilled}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Hamara Utsav on WhatsApp"
          data-testid="floating-whatsapp-cta"
          onClick={() => trackConversionEvent('whatsapp_click', { context_path: pathname })}
          className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-emerald-700 px-4 text-sm font-semibold text-white shadow-soft transition-transform hover:scale-105 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900"
        >
          <MessageCircle className="h-5 w-5 shrink-0" />
          <span className="hidden sm:inline">WhatsApp Us</span>
        </a>
      )}

      {consent === 'unset' && (
        <aside
          aria-label="Analytics consent notice"
          className="fixed bottom-4 left-4 right-20 z-30 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-canvas-300 bg-white/95 px-4 py-3 text-xs text-charcoal-700 shadow-soft backdrop-blur sm:left-6 sm:right-auto"
        >
          <p className="max-w-sm leading-relaxed">
            We use privacy-safe analytics to improve navigation and demo experiences. No guest PII
            is ever shared.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAnalyticsConsent('denied');
                setConsent('denied');
              }}
              className="min-h-[34px] rounded-lg border border-canvas-300 px-3 font-medium text-charcoal-700 hover:bg-canvas-200"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => {
                setAnalyticsConsent('granted');
                setConsent('granted');
                trackConversionEvent('page_view');
              }}
              className="min-h-[34px] rounded-lg bg-plum-800 px-3 font-semibold text-white hover:bg-plum-900"
            >
              Accept
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
