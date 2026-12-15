'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Copy, ExternalLink, RefreshCw, Search, ShieldOff } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

export default function SuperAdminInvitationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.listInvitations({
        page,
        limit: 20,
        search: search.trim() || undefined,
        invitationStatus: status || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReissue = async (id: string) => {
    await superAdminApi.reissueInvitation(id);
    setToast('Invitation link reissued and activated.');
    await load();
  };

  const handleRevoke = async (id: string) => {
    await superAdminApi.revokeInvitation(id);
    setToast('Invitation link revoked.');
    await load();
  };

  return (
    <SuperAdminShell
      title="Invitation Management"
      subtitle={`${total} issued personalized invitations across platform events.`}
      breadcrumbs={[{ label: 'Invitation Management' }]}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search invitation ID, household, event, or owner..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-slate-400 focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="">All Invitation Statuses</option>
          <option value="NOT_SENT">NOT SENT</option>
          <option value="SENT">SENT</option>
          <option value="OPENED">OPENED</option>
          <option value="RESPONDED">RESPONDED</option>
        </select>
      </div>

      {toast && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {toast}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Invitation / Household</th>
                <th className="px-4 py-3">Associated Event</th>
                <th className="px-4 py-3">Event Owner</th>
                <th className="px-4 py-3">Status & Opens</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Loading invitations...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No invitations found.
                  </td>
                </tr>
              ) : (
                items.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{inv.householdName}</div>
                      <div className="font-mono text-[10px] text-slate-400">{inv.id}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/events/${inv.event.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {inv.event.title}
                      </Link>
                      <div className="text-[11px] text-slate-400">
                        /{inv.event.slug}/{inv.inviteSlug || ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/users/${inv.event.owner.id}`}
                        className="text-slate-800 hover:underline"
                      >
                        {inv.event.owner.fullName}
                      </Link>
                      <div className="text-[11px] text-slate-400">{inv.event.owner.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          inv.tokenRevokedAt
                            ? 'bg-rose-100 text-rose-700'
                            : inv.invitationStatus === 'RESPONDED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {inv.tokenRevokedAt ? 'REVOKED' : inv.invitationStatus}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {inv.lastOpenedAt
                          ? `Last opened ${new Date(inv.lastOpenedAt).toLocaleDateString()}`
                          : 'Not opened yet'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          title="Copy invite URL"
                          onClick={() => {
                            void navigator.clipboard.writeText(inv.shareUrl);
                            setToast('Invitation URL copied to clipboard.');
                          }}
                          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          href={inv.shareUrl}
                          target="_blank"
                          title="Preview link"
                          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          title="Reissue token"
                          onClick={() => void handleReissue(inv.id)}
                          className="rounded border border-emerald-200 p-1.5 text-emerald-700 hover:bg-emerald-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                        {!inv.tokenRevokedAt && (
                          <button
                            type="button"
                            title="Revoke link"
                            onClick={() => void handleRevoke(inv.id)}
                            className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <ShieldOff className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </SuperAdminShell>
  );
}
