'use client';

import { apiFetch } from '@/lib/api';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { Button, Input, Textarea } from '@/components/ui';

export function ContactFormClient() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
          Contact Us
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
          We’d love to hear from your family
        </h1>
        <p className="mt-3 text-sm text-ink-700">
          Questions about multi-function events, custom themes, or planner collaboration? Send us a note below.
        </p>

        <div className="mt-8 rounded-2xl border border-ivory-300 bg-white p-6 shadow-card sm:p-8">
          {submitted ? (
            <div role="status" className="flex flex-col items-center py-8 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-700" />
              <h2 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
                Message received
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-700">
                Thank you for reaching out to Hamara Utsav. Our celebration support team will respond shortly.
              </p>
              <Button className="mt-6" variant="outline" onClick={() => setSubmitted(false)}>
                Send another inquiry
              </Button>
            </div>
          ) : (
            <form
              className="space-y-5"
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitError(null);
                const fd = new FormData(e.currentTarget);
                const fullName = String(fd.get('name') || '').trim();
                const email = String(fd.get('email') || '').trim();
                const eventType = String(fd.get('eventType') || '').trim();
                const message = String(fd.get('message') || '').trim();
                setSubmitting(true);
                try {
                  await apiFetch('/public/contact', {
                    method: 'POST',
                    skipAuth: true,
                    body: JSON.stringify({
                      fullName,
                      email,
                      eventType: eventType || undefined,
                      message,
                    }),
                  });
                  setSubmitted(true);
                } catch (err) {
                  setSubmitError(
                    err instanceof Error ? err.message : 'Unable to send message right now.',
                  );
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              <Input label="Full name" name="name" autoComplete="name" required />
              <Input label="Email address" name="email" type="email" autoComplete="email" required />
              <Input label="Celebration type" name="eventType" placeholder="Wedding, Anniversary, Corporate Gala..." />
              <Textarea label="How can we help?" name="message" required minLength={5} />
              {submitError && (
                <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
                  {submitError}
                </div>
              )}
              <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
                {submitting ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
