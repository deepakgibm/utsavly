'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { EventTypeSlug } from '@utsavly/shared';
import { ArrowLeft, CheckCircle2, MapPin, Send, ShieldCheck } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { PublicMarketplaceProvider } from '../page';

export default function ProviderPublicDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { user } = useAuth();
  const [eventId, setEventId] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventCity, setEventCity] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [guestEstimate, setGuestEstimate] = useState('');
  const [budgetMaxInr, setBudgetMaxInr] = useState('');
  const [requirements, setRequirements] = useState('');
  const [shareContactConsent, setShareContactConsent] = useState(false);
  const [contactPhone, setContactPhone] = useState('');
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: provider, isLoading, error } = useQuery({
    queryKey: ['public-provider-detail', slug],
    queryFn: () =>
      apiFetch<PublicMarketplaceProvider>(`/public/marketplace/providers/${slug}`, {
        skipAuth: true,
      }),
  });

  const { data: myEvents = [] } = useQuery({
    queryKey: ['my-events-enquiry', user?.id],
    queryFn: () => apiFetch<Array<{ id: string; title: string; city?: string }>>('/events'),
    enabled: Boolean(user),
  });

  const enquiryMutation = useMutation({
    mutationFn: () =>
      apiFetch('/marketplace/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          providerId: provider!.id,
          eventId: eventId || undefined,
          eventTitle: eventTitle.trim(),
          eventType: EventTypeSlug.WEDDING,
          eventDate: eventDate ? new Date(`${eventDate}T12:00:00`).toISOString() : undefined,
          eventCity: eventCity.trim(),
          guestEstimate: guestEstimate ? Number(guestEstimate) : undefined,
          budgetMaxInr: budgetMaxInr ? Number(budgetMaxInr) : undefined,
          requirements: requirements.trim(),
          shareContactConsent,
          contactPhone: shareContactConsent && contactPhone.trim() ? contactPhone.trim() : undefined,
        }),
      }),
    onSuccess: () => {
      setSentMessage(
        shareContactConsent
          ? 'Enquiry sent with your contact details shared.'
          : 'Enquiry sent. Your contact details remain private until you consent.',
      );
      setErrorMsg(null);
      setRequirements('');
    },
    onError: (err) => setErrorMsg((err as Error).message),
  });

  return (
    <div className="min-h-screen bg-ivory-100">
      <SiteHeader />

      <main id="main-content" className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-maroon-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>

        {isLoading ? (
          <Card className="mt-4 h-64 animate-pulse" />
        ) : error || !provider ? (
          <Card className="mt-4 p-8 text-center">
            <h1 className="font-serif text-2xl font-bold text-maroon-900">Provider Not Found</h1>
            <p className="mt-2 text-sm text-ink-600">
              This profile is unavailable, unpublished, or pending verification.
            </p>
          </Card>
        ) : (
          <div className="mt-4 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card className="p-6">
                <div className="flex flex-wrap items-center gap-2">
                  {provider.isSponsored && (
                    <Badge variant="gold">{provider.sponsoredLabel || 'Sponsored'}</Badge>
                  )}
                  {provider.isVerified && (
                    <Badge variant="success">
                      <ShieldCheck className="mr-1 inline h-3.5 w-3.5" /> Admin Verified
                    </Badge>
                  )}
                  {provider.availabilityNote && (
                    <Badge variant={provider.isAvailable ? 'default' : 'warning'}>
                      {provider.availabilityNote}
                    </Badge>
                  )}
                </div>

                <h1 className="mt-3 font-serif text-3xl font-bold text-maroon-900">
                  {provider.businessName}
                </h1>
                {provider.tagline && <p className="mt-1 text-sm text-ink-600">{provider.tagline}</p>}

                <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-maroon-700" />
                    Serving: {provider.serviceCities.join(', ') || provider.primaryCity}
                  </span>
                  {provider.yearsExperience !== null && provider.yearsExperience !== undefined && (
                    <span>• {provider.yearsExperience}+ years experience</span>
                  )}
                </div>

                {provider.description && (
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-700">
                    {provider.description}
                  </p>
                )}
              </Card>

              <Card className="p-6">
                <h2 className="font-serif text-xl font-semibold text-maroon-900">
                  Service Packages &amp; Indicative Pricing
                </h2>
                {provider.services.length === 0 ? (
                  <p className="mt-3 text-xs text-ink-500">
                    Submit an enquiry for custom package quotations.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {provider.services.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-4"
                      >
                        <div>
                          <Badge variant="gold">{s.category}</Badge>
                          <p className="mt-1 font-semibold text-maroon-900">{s.title}</p>
                        </div>
                        <div className="text-right text-sm font-semibold text-maroon-900">
                          {s.startingPriceInr !== null && s.startingPriceInr !== undefined
                            ? `From ₹${s.startingPriceInr.toLocaleString('en-IN')}`
                            : 'Custom Quote'}
                          <span className="block text-[11px] font-normal text-ink-500">
                            {s.pricingUnit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div>
              <Card className="p-5">
                <h2 className="font-serif text-xl font-semibold text-maroon-900">
                  Request Quote / Enquiry
                </h2>
                {!user ? (
                  <div className="mt-3 space-y-3 text-sm text-ink-600">
                    <p>Sign in to send an enquiry and compare quotes in your Host Dashboard.</p>
                    <Link href="/login">
                      <Button className="w-full">Sign In to Enquire</Button>
                    </Link>
                  </div>
                ) : (
                  <form
                    className="mt-3 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      enquiryMutation.mutate();
                    }}
                  >
                    {sentMessage && (
                      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p>{sentMessage}</p>
                          <Link
                            href="/dashboard/marketplace"
                            className="mt-1 inline-block font-semibold underline"
                          >
                            View My Enquiries →
                          </Link>
                        </div>
                      </div>
                    )}
                    {errorMsg && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                        {errorMsg}
                      </div>
                    )}

                    {myEvents.length > 0 && (
                      <div>
                        <label className="mb-1 block text-xs font-medium text-ink-700">
                          Associate with Event (optional)
                        </label>
                        <select
                          value={eventId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setEventId(id);
                            const found = myEvents.find((ev) => ev.id === id);
                            if (found) {
                              if (!eventTitle) setEventTitle(found.title);
                              if (!eventCity && found.city) setEventCity(found.city);
                            }
                          }}
                          className="min-h-[38px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-xs"
                        >
                          <option value="">General Celebration Enquiry</option>
                          {myEvents.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <Input
                      label="Celebration / Event Title"
                      required
                      placeholder="e.g., Aarav & Meera Wedding"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                    />
                    <Input
                      label="Event City"
                      required
                      placeholder="e.g., Jaipur"
                      value={eventCity}
                      onChange={(e) => setEventCity(e.target.value)}
                    />
                    <Input
                      label="Target Date"
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Guests"
                        type="number"
                        placeholder="250"
                        value={guestEstimate}
                        onChange={(e) => setGuestEstimate(e.target.value)}
                      />
                      <Input
                        label="Budget Cap (₹)"
                        type="number"
                        placeholder="200000"
                        value={budgetMaxInr}
                        onChange={(e) => setBudgetMaxInr(e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Requirements"
                      required
                      placeholder="Share scope, ceremony timing, or style notes..."
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                    />

                    <label className="flex items-start gap-2 rounded-xl border border-ivory-200 bg-ivory-50 p-3 text-xs text-ink-700">
                      <input
                        type="checkbox"
                        checked={shareContactConsent}
                        onChange={(e) => setShareContactConsent(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I explicitly consent to share my contact details (email &amp; optional phone)
                        with this vendor.
                      </span>
                    </label>

                    {shareContactConsent && (
                      <Input
                        label="Phone for Vendor Follow-up (optional)"
                        placeholder="+91 98..."
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                      />
                    )}

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={enquiryMutation.isPending}
                    >
                      <Send className="h-4 w-4" /> Send Enquiry
                    </Button>
                  </form>
                )}
              </Card>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
