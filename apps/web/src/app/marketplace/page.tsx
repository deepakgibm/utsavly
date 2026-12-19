'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { PROVIDER_SERVICE_CATEGORIES } from '@utsavly/shared';
import { CheckCircle2, MapPin, Search, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { Badge, Button, Card, Input } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

export interface PublicMarketplaceProvider {
  id: string;
  businessName: string;
  slug: string;
  primaryCity: string;
  serviceCities: string[];
  categories: string[];
  tagline?: string | null;
  description?: string | null;
  yearsExperience?: number | null;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  isAvailable: boolean;
  availabilityNote?: string | null;
  minBudgetInr?: number | null;
  maxBudgetInr?: number | null;
  currency: string;
  verificationStatus: string;
  isVerified: boolean;
  isSponsored: boolean;
  sponsoredLabel?: string | null;
  services: Array<{
    id: string;
    category: string;
    title: string;
    startingPriceInr?: number | null;
    pricingUnit: string;
  }>;
}

export default function MarketplaceDiscoveryPage() {
  const v2Flags = useV2FeatureFlags();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [page, setPage] = useState(1);

  const queryParams = new URLSearchParams();
  if (q.trim()) queryParams.set('q', q.trim());
  if (category) queryParams.set('category', category);
  if (city.trim()) queryParams.set('city', city.trim());
  if (budgetMax.trim()) queryParams.set('budgetMax', budgetMax.trim());
  if (verifiedOnly) queryParams.set('verifiedOnly', 'true');
  queryParams.set('page', String(page));
  queryParams.set('limit', '12');

  const { data, isLoading } = useQuery({
    queryKey: ['public-marketplace', queryParams.toString(), v2Flags['v2.marketplace']],
    queryFn: () =>
      apiFetch<{
        items: PublicMarketplaceProvider[];
        meta: { page: number; total: number; totalPages: number };
      }>(`/public/marketplace/providers?${queryParams.toString()}`, { skipAuth: true }),
    enabled: v2Flags['v2.marketplace'],
  });

  return (
    <div className="hu-platform min-h-screen bg-canvas-100 text-charcoal-900">
      <SiteHeader />

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {!v2Flags['v2.marketplace'] ? (
          <Card className="mx-auto max-w-xl p-8 text-center">
            <Store className="mx-auto h-10 w-10 text-plum-800" />
            <h1 className="mt-3 font-serif text-3xl font-bold text-plum-900">
              Service Provider Marketplace
            </h1>
            <p className="mt-2 text-sm text-charcoal-700">
              Our curated celebration vendor directory is launching soon. Existing manual event
              vendor tracking remains available in your Host Dashboard.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/dashboard/vendors">
                <Button>Go to Event Vendors</Button>
              </Link>
              <Link href="/pricing">
                <Button variant="outline">View Plans</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-champagne-700">
                  Hamara Utsav Service Directory
                </p>
                <h1 className="mt-1 font-serif text-3xl font-bold text-plum-950 sm:text-4xl">
                  Discover Celebration Vendors &amp; Specialists
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-charcoal-700">
                  Search vetted catering, decor, photography, entertainment, and hospitality
                  partners across India. Trust verification is independently audited via admin KYC.
                </p>
              </div>
              <Link href="/dashboard/provider">
                <Button variant="outline">
                  <Sparkles className="h-4 w-4" /> List Your Business
                </Button>
              </Link>
            </div>

            <Card className="p-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <Input
                    label="Search Keyword"
                    placeholder="e.g., floral decor, wedding photography, Jaipur..."
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-700">Category</label>
                  <select
                    aria-label="Category"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setPage(1);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                  >
                    <option value="">All Categories</option>
                    {PROVIDER_SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  label="City / Service Area"
                  placeholder="e.g., Udaipur"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setPage(1);
                  }}
                />
                <Input
                  label="Max Min-Budget (₹)"
                  type="number"
                  placeholder="e.g., 250000"
                  value={budgetMax}
                  onChange={(e) => {
                    setBudgetMax(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-ink-700">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => {
                      setVerifiedOnly(e.target.checked);
                      setPage(1);
                    }}
                  />
                  Show Admin KYC-Verified providers only
                </label>
                {data && (
                  <p className="text-xs text-ink-500">
                    Showing {data.items.length} of {data.meta.total} published providers
                  </p>
                )}
              </div>
            </Card>

            {isLoading ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <Card key={n} className="h-56 animate-pulse bg-ivory-200/60" />
                ))}
              </div>
            ) : !data || data.items.length === 0 ? (
              <Card className="p-10 text-center">
                <Search className="mx-auto h-8 w-8 text-ink-400" />
                <p className="mt-2 font-serif text-xl font-semibold text-maroon-900">
                  No providers match those filters yet
                </p>
                <p className="mt-1 text-xs text-ink-500">
                  Try broadening your city or clearing the budget cap.
                </p>
              </Card>
            ) : (
              <>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {data.items.map((p) => (
                    <Card
                      key={p.id}
                      data-testid={`provider-card-${p.slug}`}
                      className="flex flex-col justify-between p-5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {p.isSponsored && (
                            <Badge variant="gold" data-testid="sponsored-badge">
                              {p.sponsoredLabel || 'Sponsored'}
                            </Badge>
                          )}
                          {p.isVerified && (
                            <Badge variant="success" data-testid="verified-badge">
                              <ShieldCheck className="mr-1 inline h-3 w-3" /> Verified
                            </Badge>
                          )}
                          {p.availabilityNote && (
                            <Badge variant={p.isAvailable ? 'default' : 'warning'}>
                              {p.availabilityNote}
                            </Badge>
                          )}
                        </div>

                        <h2 className="mt-3 font-serif text-xl font-bold text-maroon-900">
                          {p.businessName}
                        </h2>
                        {p.tagline && <p className="mt-1 text-xs text-ink-600">{p.tagline}</p>}

                        <p className="mt-2 flex items-center gap-1 text-xs text-ink-500">
                          <MapPin className="h-3.5 w-3.5 text-maroon-700" />
                          {p.primaryCity}
                          {p.serviceCities.length > 1
                            ? ` (+${p.serviceCities.length - 1} cities)`
                            : ''}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {p.categories.slice(0, 3).map((cat) => (
                            <span
                              key={cat}
                              className="rounded-lg border border-ivory-200 bg-ivory-50 px-2 py-0.5 text-[11px] font-medium text-maroon-900"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-ivory-200 pt-3">
                        <div className="text-xs">
                          {p.minBudgetInr !== null && p.minBudgetInr !== undefined ? (
                            <span className="font-semibold text-maroon-900">
                              From ₹{p.minBudgetInr.toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-ink-500">Custom quote</span>
                          )}
                        </div>
                        <Link href={`/marketplace/${p.slug}`}>
                          <Button size="sm">View Profile</Button>
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>

                {data.meta.totalPages > 1 && (
                  <div className="flex justify-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((x) => Math.max(1, x - 1))}
                    >
                      Previous
                    </Button>
                    <span className="self-center text-xs text-ink-600">
                      Page {data.meta.page} of {data.meta.totalPages}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page >= data.meta.totalPages}
                      onClick={() => setPage((x) => x + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
