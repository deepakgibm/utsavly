'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

export default function SuperAdminAuditLogsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.listAuditLogs({
        page,
        limit: 30,
        search: search.trim() || undefined,
        action: action.trim() || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, action]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SuperAdminShell
      title="Activity & Audit Logs"
      subtitle={`${total} security, moderation, and platform change logs.`}
      breadcrumbs={[{ label: 'Activity & Audit Logs' }]}
    >
      <div className="mb-4 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search action, entity type, or entity ID..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <input
          value={action}
          onChange={(e) => {
            setPage(1);
            setAction(e.target.value);
          }}
          placeholder="Filter action (e.g., SUPER_ADMIN)"
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target / Event</th>
                <th className="px-4 py-3">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Loading audit logs...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No audit log entries match filters.
                  </td>
                </tr>
              ) : (
                items.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] font-semibold text-slate-900">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      {log.actor ? (
                        <Link
                          href={`/super-admin/users/${log.actor.id}`}
                          className="text-indigo-600 hover:underline"
                        >
                          {log.actor.fullName}
                        </Link>
                      ) : (
                        <span className="text-slate-400">System / Guest</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700">{log.entityType}</div>
                      {log.event && (
                        <Link
                          href={`/super-admin/events/${log.event.id}`}
                          className="text-[11px] text-indigo-600 hover:underline"
                        >
                          {log.event.title}
                        </Link>
                      )}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 font-mono text-[10px] text-slate-500">
                      {JSON.stringify(log.metadata || {})}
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
