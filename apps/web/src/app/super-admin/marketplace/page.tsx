'use client';

import React, { useEffect, useState } from 'react';
import { Download, ShieldAlert, ShieldCheck, Store } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { Badge, Button, Card } from '@/components/ui';
import { getStoredTokens } from '@/lib/api';
import { superAdminApi } from '@/lib/super-admin-api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

interface AdminProviderRow {
  id: string;
  businessName: string;
  slug: string;
  primaryCity: string;
  categories: string[];
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
  verificationNotes?: string | null;
  isPublished: boolean;
  isSponsored: boolean;
  listingTier: string;
  owner: { id: string; fullName: string; email: string };
  verificationDocs: Array<{ id: string; title: string; docType: string; fileName: string }>;
  _count: { enquiries: number; services: number };
}

export default function SuperAdminMarketplacePage() {
  const [providers, setProviders] = useState<AdminProviderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const { accessToken } = getStoredTokens();
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await fetch(`${API_URL}/super-admin/marketplace/providers${qs}`, {
        headers: { Authorization: `Bearer ${accessToken || ''}` },
      });
      if (!res.ok) throw new Error('Failed to load marketplace providers');
      setProviders(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter]);

  const moderate = async (
    providerId: string,
    payload: {
      verificationStatus?: string;
      isPublished?: boolean;
      isSponsored?: boolean;
      verificationNotes?: string;
    },
  ) => {
    try {
      const { accessToken } = getStoredTokens();
      const res = await fetch(`${API_URL}/super-admin/marketplace/providers/${providerId}/moderate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken || ''}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Moderation failed');
      }
      setMessage('Provider moderation state updated.');
      setError(null);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const downloadKycDoc = async (providerId: string, doc: { id: string; fileName: string }) => {
    const { accessToken } = getStoredTokens();
    const res = await fetch(
      `${API_URL}/super-admin/marketplace/providers/${providerId}/documents/${doc.id}/download`,
      { headers: { Authorization: `Bearer ${accessToken || ''}` } },
    );
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <SuperAdminShell
      title="Marketplace KYC & Provider Moderation"
      subtitle="Audit private KYC verification documents independently from Sponsored placement, and moderate public provider visibility."
      breadcrumbs={[{ label: 'Marketplace KYC' }]}
    >
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-900">
          {error}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Store className="h-4 w-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5"
          >
            <option value="">All Verification States</option>
            <option value="PENDING">PENDING</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>
        <Button size="sm" variant="outline" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-xs text-slate-400">Loading providers...</Card>
      ) : providers.length === 0 ? (
        <Card className="p-8 text-center text-xs text-slate-400">
          No service providers registered yet.
        </Card>
      ) : (
        <div className="space-y-4">
          {providers.map((p) => (
            <Card key={p.id} className="p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{p.businessName}</h2>
                    <Badge
                      variant={
                        p.verificationStatus === 'VERIFIED'
                          ? 'success'
                          : p.verificationStatus === 'SUSPENDED' || p.verificationStatus === 'REJECTED'
                            ? 'danger'
                            : 'gold'
                      }
                    >
                      {p.verificationStatus}
                    </Badge>
                    <Badge variant={p.isPublished ? 'success' : 'warning'}>
                      {p.isPublished ? 'Published' : 'Unpublished'}
                    </Badge>
                    {p.isSponsored && <Badge variant="gold">Sponsored</Badge>}
                  </div>
                  <p className="mt-1 text-slate-600">
                    Owner: {p.owner.fullName} ({p.owner.email}) • {p.primaryCity} •{' '}
                    {p.categories.join(', ')}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {p._count.services} packages • {p._count.enquiries} enquiries •{' '}
                    {p.verificationDocs.length} private KYC doc(s)
                  </p>

                  {p.verificationDocs.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {p.verificationDocs.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => void downloadKycDoc(p.id, d)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-100"
                        >
                          <Download className="h-3 w-3" /> {d.title} ({d.docType})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      void moderate(p.id, {
                        verificationStatus: 'VERIFIED',
                        isPublished: true,
                      })
                    }
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Verify &amp; Publish
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void moderate(p.id, { isPublished: !p.isPublished })}
                  >
                    {p.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void moderate(p.id, { isSponsored: !p.isSponsored })}
                  >
                    {p.isSponsored ? 'Remove Sponsored' : 'Mark Sponsored'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void moderate(p.id, {
                        verificationStatus: 'SUSPENDED',
                      })
                    }
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-red-600" /> Suspend
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </SuperAdminShell>
  );
}
