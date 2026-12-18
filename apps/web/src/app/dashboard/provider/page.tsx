'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MARKETPLACE_LISTING_PLANS, PROVIDER_SERVICE_CATEGORIES } from '@utsavly/shared';
import { Briefcase, CheckCircle2, Download, FileText, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch, getStoredTokens } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

interface MyProviderResponse {
  provider: {
    id: string;
    businessName: string;
    slug: string;
    contactName: string;
    contactEmail: string;
    contactPhone?: string | null;
    primaryCity: string;
    serviceCities: string[];
    categories: string[];
    tagline?: string | null;
    description?: string | null;
    yearsExperience?: number | null;
    minBudgetInr?: number | null;
    maxBudgetInr?: number | null;
    isAvailable: boolean;
    availabilityNote?: string | null;
    verificationStatus: string;
    verificationNotes?: string | null;
    isPublished: boolean;
    isSponsored: boolean;
    listingTier: string;
    services: Array<{
      id: string;
      category: string;
      title: string;
      startingPriceInr?: number | null;
      pricingUnit: string;
    }>;
    verificationDocs: Array<{
      id: string;
      title: string;
      docType: string;
      fileName: string;
      sizeBytes: number;
    }>;
  } | null;
}

interface ProviderEnquiryRow {
  id: string;
  eventTitle: string;
  eventCity: string;
  guestEstimate?: number | null;
  budgetMaxInr?: number | null;
  requirements: string;
  shareContactConsent: boolean;
  organizerContactName?: string | null;
  organizerContactEmail?: string | null;
  organizerContactPhone?: string | null;
  status: string;
  quotedAmountInr?: number | null;
  quoteScope?: string | null;
}

export default function ProviderPortalPage() {
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [primaryCity, setPrimaryCity] = useState('');
  const [serviceCitiesText, setServiceCitiesText] = useState('');
  const [categories, setCategories] = useState<string[]>([PROVIDER_SERVICE_CATEGORIES[0]]);
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [minBudgetInr, setMinBudgetInr] = useState('');
  const [availabilityNote, setAvailabilityNote] = useState('');

  const [svcTitle, setSvcTitle] = useState('');
  const [svcCategory, setSvcCategory] = useState<string>(PROVIDER_SERVICE_CATEGORIES[0]);
  const [svcPrice, setSvcPrice] = useState('');

  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('GST');
  const [docFile, setDocFile] = useState<File | null>(null);

  const [quoteEnquiryId, setQuoteEnquiryId] = useState<string | null>(null);
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteScope, setQuoteScope] = useState('');
  const [quoteNote, setQuoteNote] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, refetch } = useQuery({
    queryKey: ['my-provider-profile'],
    queryFn: () => apiFetch<MyProviderResponse>('/marketplace/my/provider'),
  });

  const { data: leads = [], refetch: refetchLeads } = useQuery({
    queryKey: ['my-provider-leads'],
    queryFn: () => apiFetch<ProviderEnquiryRow[]>('/marketplace/provider/enquiries'),
    enabled: Boolean(data?.provider),
  });

  const p = data?.provider || null;

  useEffect(() => {
    if (!p) return;
    setBusinessName(p.businessName);
    setContactName(p.contactName);
    setContactEmail(p.contactEmail);
    setContactPhone(p.contactPhone || '');
    setPrimaryCity(p.primaryCity);
    setServiceCitiesText(p.serviceCities.join(', '));
    setCategories(p.categories);
    setTagline(p.tagline || '');
    setDescription(p.description || '');
    setMinBudgetInr(p.minBudgetInr !== null && p.minBudgetInr !== undefined ? String(p.minBudgetInr) : '');
    setAvailabilityNote(p.availabilityNote || '');
  }, [p?.id]);

  const saveProfileMutation = useMutation({
    mutationFn: () =>
      apiFetch('/marketplace/my/provider', {
        method: 'POST',
        body: JSON.stringify({
          businessName,
          contactName,
          contactEmail,
          contactPhone: contactPhone || undefined,
          primaryCity,
          serviceCities: serviceCitiesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          categories,
          tagline: tagline || undefined,
          description: description || undefined,
          minBudgetInr: minBudgetInr ? Number(minBudgetInr) : null,
          availabilityNote: availabilityNote || undefined,
        }),
      }),
    onSuccess: () => {
      setFeedback('Provider business profile saved.');
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const addServiceMutation = useMutation({
    mutationFn: () =>
      apiFetch('/marketplace/my/provider/services', {
        method: 'POST',
        body: JSON.stringify({
          title: svcTitle,
          category: svcCategory,
          startingPriceInr: svcPrice ? Number(svcPrice) : undefined,
        }),
      }),
    onSuccess: () => {
      setSvcTitle('');
      setSvcPrice('');
      setFeedback('Service package added.');
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const uploadDocMutation = useMutation({
    mutationFn: async () => {
      if (!docFile) throw new Error('Select a PDF or image file first');
      const fd = new FormData();
      fd.append('file', docFile);
      fd.append('docType', docType);
      if (docTitle.trim()) fd.append('title', docTitle.trim());
      return apiFetch('/marketplace/my/provider/documents', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
    },
    onSuccess: () => {
      setDocFile(null);
      setDocTitle('');
      setFeedback('Private verification document uploaded for Admin KYC review.');
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const respondMutation = useMutation({
    mutationFn: (payload: { enquiryId: string; status: string }) =>
      apiFetch(`/marketplace/provider/enquiries/${payload.enquiryId}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: payload.status,
          ...(payload.status === 'QUOTED'
            ? {
                quotedAmountInr: Number(quoteAmount),
                quoteScope: quoteScope || undefined,
                providerResponseNote: quoteNote || undefined,
              }
            : { providerResponseNote: quoteNote || undefined }),
        }),
      }),
    onSuccess: () => {
      setQuoteEnquiryId(null);
      setQuoteAmount('');
      setQuoteScope('');
      setQuoteNote('');
      setFeedback('Enquiry response sent to organizer.');
      setError(null);
      refetchLeads();
    },
    onError: (err) => setError((err as Error).message),
  });

  const toggleCategory = (cat: string) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-maroon-800" />
            <h1 className="font-serif text-3xl font-bold text-maroon-900">
              Service Provider Business Portal
            </h1>
          </div>
          <p className="mt-1 text-sm text-ink-600">
            Manage your marketplace storefront, KYC verification documents, service packages, and
            incoming celebration enquiries.
          </p>
        </div>
        {p && (
          <div className="flex flex-wrap gap-2">
            <Badge variant={p.verificationStatus === 'VERIFIED' ? 'success' : 'gold'}>
              KYC: {p.verificationStatus}
            </Badge>
            <Badge variant={p.isPublished ? 'success' : 'warning'}>
              {p.isPublished ? 'Published Live' : 'Unpublished Draft'}
            </Badge>
            {p.isSponsored && <Badge variant="gold">Sponsored</Badge>}
          </div>
        )}
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      <Card className="p-6">
        <h2 className="font-serif text-xl font-semibold text-maroon-900">
          Business Profile &amp; Service Areas
        </h2>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            saveProfileMutation.mutate();
          }}
        >
          <Input
            label="Business / Studio Name"
            required
            placeholder="e.g., Royal Heritage Caterers"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
          <Input
            label="Contact Person"
            required
            placeholder="e.g., Aarav Malhotra"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
          />
          <Input
            label="Business Email"
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
          />
          <Input
            label="Business Phone"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
          />
          <Input
            label="Primary City"
            required
            placeholder="e.g., Jaipur"
            value={primaryCity}
            onChange={(e) => setPrimaryCity(e.target.value)}
          />
          <Input
            label="Additional Service Cities (comma-separated)"
            placeholder="Udaipur, Jodhpur, Delhi NCR"
            value={serviceCitiesText}
            onChange={(e) => setServiceCitiesText(e.target.value)}
          />
          <Input
            label="Starting Budget (₹)"
            type="number"
            value={minBudgetInr}
            onChange={(e) => setMinBudgetInr(e.target.value)}
          />
          <Input
            label="Availability Note (optional)"
            placeholder="Booking Q1–Q4 2027 dates"
            value={availabilityNote}
            onChange={(e) => setAvailabilityNote(e.target.value)}
          />
          <div className="sm:col-span-2">
            <Input
              label="Tagline"
              placeholder="Bespoke Rajasthani & Contemporary Celebration Experiences"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Textarea
              label="About Your Services"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-xs font-medium text-ink-700">Categories</p>
            <div className="flex flex-wrap gap-2">
              {PROVIDER_SERVICE_CATEGORIES.map((cat) => {
                const selected = categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      selected
                        ? 'border-maroon-800 bg-maroon-800 text-white'
                        : 'border-ivory-300 bg-white text-ink-700'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saveProfileMutation.isPending}>
              {saveProfileMutation.isPending ? 'Saving...' : 'Save Provider Profile'}
            </Button>
          </div>
        </form>
      </Card>

      {p && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="font-serif text-xl font-semibold text-maroon-900">
                Service Packages ({p.services.length})
              </h2>
              <form
                className="mt-3 space-y-2.5 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  addServiceMutation.mutate();
                }}
              >
                <Input
                  label="Package Title"
                  required
                  placeholder="e.g., 250-Guest Royal Vegetarian Banquet"
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-ink-700">Category</label>
                    <select
                      value={svcCategory}
                      onChange={(e) => setSvcCategory(e.target.value)}
                      className="min-h-[38px] w-full rounded-xl border border-ivory-300 bg-white px-2 text-xs"
                    >
                      {PROVIDER_SERVICE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Starting Price (₹)"
                    type="number"
                    value={svcPrice}
                    onChange={(e) => setSvcPrice(e.target.value)}
                  />
                </div>
                <Button size="sm" type="submit" disabled={addServiceMutation.isPending}>
                  <Plus className="h-3.5 w-3.5" /> Add Service Package
                </Button>
              </form>

              <div className="mt-3 space-y-2">
                {p.services.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-ivory-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-maroon-900">{s.title}</p>
                      <p className="text-ink-500">
                        {s.category} •{' '}
                        {s.startingPriceInr ? `₹${s.startingPriceInr.toLocaleString('en-IN')}` : 'Custom'}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await apiFetch(`/marketplace/my/provider/services/${s.id}`, {
                          method: 'DELETE',
                        });
                        refetch();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-maroon-900">
                <ShieldCheck className="h-5 w-5 text-maroon-700" /> Private KYC Verification Docs
              </h2>
              <p className="mt-1 text-xs text-ink-500">
                Documents are stored privately for Admin verification only and never published.
              </p>
              <div className="mt-3 space-y-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3">
                <Input
                  label="Document Title"
                  placeholder="e.g., GST Certificate"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="min-h-[38px] rounded-xl border border-ivory-300 bg-white px-2 text-xs"
                  >
                    <option value="GST">GST Registration</option>
                    <option value="PAN">Business PAN</option>
                    <option value="ID">Identity Proof</option>
                    <option value="OTHER">Other Certificate</option>
                  </select>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  disabled={!docFile || uploadDocMutation.isPending}
                  onClick={() => uploadDocMutation.mutate()}
                >
                  <Upload className="h-3.5 w-3.5" /> Upload KYC Document
                </Button>
              </div>

              <div className="mt-3 space-y-2">
                {p.verificationDocs.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl border border-ivory-200 bg-white px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-maroon-700" />
                      <span>
                        {d.title} ({d.docType})
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const { accessToken } = getStoredTokens();
                        const res = await fetch(
                          `${API_URL}/marketplace/my/provider/documents/${d.id}/download`,
                          { headers: { Authorization: `Bearer ${accessToken || ''}` } },
                        );
                        if (!res.ok) return;
                        const blob = await res.blob();
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = d.fileName;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="font-serif text-xl font-semibold text-maroon-900">
              Incoming Organizer Leads ({leads.length})
            </h2>
            {leads.length === 0 ? (
              <p className="mt-2 text-xs text-ink-500">No enquiries received yet.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {leads.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl border border-ivory-200 bg-ivory-50/60 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-maroon-900">
                            {l.eventTitle} ({l.eventCity})
                          </span>
                          <Badge variant={l.status === 'SELECTED' ? 'success' : 'gold'}>
                            {l.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-ink-700">{l.requirements}</p>
                        <p className="mt-1 text-ink-500">
                          {l.shareContactConsent ? (
                            <>
                              Organizer Contact: <strong>{l.organizerContactName}</strong> (
                              {l.organizerContactEmail}
                              {l.organizerContactPhone ? ` • ${l.organizerContactPhone}` : ''})
                            </>
                          ) : (
                            'Organizer contact details withheld (consent not granted).'
                          )}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setQuoteEnquiryId(l.id);
                            setQuoteAmount(l.quotedAmountInr ? String(l.quotedAmountInr) : '');
                            setQuoteScope(l.quoteScope || '');
                          }}
                        >
                          Send Formal Quote
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            respondMutation.mutate({ enquiryId: l.id, status: 'DECLINED' })
                          }
                        >
                          Decline
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {quoteEnquiryId && (
              <div className="mt-4 space-y-2 rounded-xl border border-maroon-700 bg-white p-4">
                <h3 className="font-semibold text-maroon-900">Issue Quotation (INR)</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    label="Quoted Amount (₹)"
                    type="number"
                    required
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                  />
                  <Input
                    label="Quote Scope Summary"
                    placeholder="Includes setup, floral arches, and staffing"
                    value={quoteScope}
                    onChange={(e) => setQuoteScope(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={!quoteAmount || respondMutation.isPending}
                    onClick={() =>
                      respondMutation.mutate({ enquiryId: quoteEnquiryId, status: 'QUOTED' })
                    }
                  >
                    Submit Quote
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setQuoteEnquiryId(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-serif text-xl font-semibold text-maroon-900">
              Provider Listing Tiers (Catalog Proposals)
            </h2>
            <p className="mt-1 text-xs text-ink-500">
              Note: Admin KYC verification is strictly earned through verification checks and never
              sold. Commercial Featured/Pro tiers remain inactive proposals pending pricing approval.
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {MARKETPLACE_LISTING_PLANS.map((tier) => (
                <div
                  key={tier.tier}
                  className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4 text-xs"
                >
                  <p className="font-semibold text-maroon-900">{tier.displayName}</p>
                  <p className="mt-0.5 text-[11px] text-gold-700">{tier.monthlyProposalDisplay}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-ink-600">
                    {tier.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
