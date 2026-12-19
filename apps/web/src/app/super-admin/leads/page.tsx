'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  LEAD_CONVERSION_LABELS,
  LEAD_CONVERSION_VALUES,
  LEAD_CUSTOMER_LABELS,
  LEAD_CUSTOMER_TYPE_VALUES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_VALUES,
  LEAD_TYPE_LABELS,
  LEAD_TYPE_VALUES,
} from '@utsavly/shared';
import { Download, MessageSquarePlus, Search } from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

export default function SuperAdminLeadsPage() {
  const [data, setData] = useState<{
    items: Array<any>;
    total: number;
    assignees: Array<{ id: string; fullName: string; email: string }>;
    summary: {
      total: number;
      newCount: number;
      qualifiedCount: number;
      wonCount: number;
      convertedCount: number;
    };
  } | null>(null);

  const [q, setQ] = useState('');
  const [leadType, setLeadType] = useState('');
  const [customerType, setCustomerType] = useState('');
  const [leadStatus, setLeadStatus] = useState('');
  const [conversionStatus, setConversionStatus] = useState('');
  const [assignedToUserId, setAssignedToUserId] = useState('');

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.listLeads({
        q: q || undefined,
        leadType: leadType || undefined,
        customerType: customerType || undefined,
        leadStatus: leadStatus || undefined,
        conversionStatus: conversionStatus || undefined,
        assignedToUserId: assignedToUserId || undefined,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [q, leadType, customerType, leadStatus, conversionStatus, assignedToUserId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedLead = data?.items.find((i) => i.id === selectedLeadId) || null;

  const handleUpdate = async (
    id: string,
    payload: {
      leadStatus?: string;
      conversionStatus?: string;
      assignedToUserId?: string | null;
      followUpAt?: string | null;
    },
  ) => {
    setSaving(true);
    try {
      await superAdminApi.updateLead(id, payload);
      setFeedback('Lead record updated.');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    setSaving(true);
    try {
      await superAdminApi.addLeadNote(selectedLead.id, noteInput.trim());
      setNoteInput('');
      setFeedback('Follow-up note saved.');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (leadType) params.set('leadType', leadType);
    if (customerType) params.set('customerType', customerType);
    if (leadStatus) params.set('leadStatus', leadStatus);
    if (conversionStatus) params.set('conversionStatus', conversionStatus);
    if (assignedToUserId) params.set('assignedToUserId', assignedToUserId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    await superAdminApi.downloadCsv(`/super-admin/leads/export${qs}`, 'hamara-utsav-leads.csv');
  };

  return (
    <SuperAdminShell
      title="Lead Management"
      subtitle="Track enquiries, demo requests, custom invitation quotes, planner partnerships, UTM attribution, follow-ups, and host conversion."
      breadcrumbs={[{ label: 'Lead Management' }]}
      actions={
        <button
          type="button"
          onClick={() => void handleExportCsv()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" /> Export Leads CSV
        </button>
      }
    >
      {feedback && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800"
        >
          {feedback}
        </div>
      )}

      {/* KPI Strip */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium uppercase text-slate-500">Total Leads</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{data?.summary.total ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium uppercase text-slate-500">New Enquiries</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{data?.summary.newCount ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium uppercase text-slate-500">Qualified</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">
            {data?.summary.qualifiedCount ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium uppercase text-slate-500">Won</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{data?.summary.wonCount ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium uppercase text-slate-500">Converted Accounts</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {data?.summary.convertedCount ?? '—'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            aria-label="Search leads"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, email, campaign..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-2.5"
          />
        </div>

        <select
          aria-label="Filter by lead type"
          value={leadType}
          onChange={(e) => setLeadType(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-2"
        >
          <option value="">All Lead Types</option>
          {LEAD_TYPE_VALUES.map((v) => (
            <option key={v} value={v}>
              {LEAD_TYPE_LABELS[v]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by customer type"
          value={customerType}
          onChange={(e) => setCustomerType(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-2"
        >
          <option value="">All Customer Types</option>
          {LEAD_CUSTOMER_TYPE_VALUES.map((v) => (
            <option key={v} value={v}>
              {LEAD_CUSTOMER_LABELS[v]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by lead status"
          value={leadStatus}
          onChange={(e) => setLeadStatus(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-2"
        >
          <option value="">All Lead Statuses</option>
          {LEAD_STATUS_VALUES.map((v) => (
            <option key={v} value={v}>
              {LEAD_STATUS_LABELS[v]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by conversion status"
          value={conversionStatus}
          onChange={(e) => setConversionStatus(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-2"
        >
          <option value="">All Conversions</option>
          {LEAD_CONVERSION_VALUES.map((v) => (
            <option key={v} value={v}>
              {LEAD_CONVERSION_LABELS[v]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by assignee"
          value={assignedToUserId}
          onChange={(e) => setAssignedToUserId(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-2"
        >
          <option value="">All Assignees</option>
          <option value="UNASSIGNED">Unassigned</option>
          {(data?.assignees || []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.fullName}
            </option>
          ))}
        </select>
      </div>

      {/* Table + Selected Lead Drawer */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          className={`overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm ${
            selectedLead ? 'lg:col-span-7' : 'lg:col-span-12'
          }`}
        >
          {loading && !data ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading leads...</div>
          ) : !data?.items.length ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No leads match the selected filters.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Type / Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Conversion</th>
                  <th className="px-4 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((lead) => {
                  const active = lead.id === selectedLeadId;
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLeadId(lead.id)}
                      className={`cursor-pointer hover:bg-slate-50 ${active ? 'bg-indigo-50/70' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{lead.fullName}</div>
                        <div className="text-slate-500">{lead.email}</div>
                        {lead.companyName && (
                          <div className="text-[11px] text-slate-500">{lead.companyName}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                          {LEAD_TYPE_LABELS[lead.leadType as keyof typeof LEAD_TYPE_LABELS] ||
                            lead.leadType}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {LEAD_CUSTOMER_LABELS[
                            lead.customerType as keyof typeof LEAD_CUSTOMER_LABELS
                          ] || lead.customerType}
                          {lead.utmCampaign ? ` • ${lead.utmCampaign}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                          {LEAD_STATUS_LABELS[lead.leadStatus as keyof typeof LEAD_STATUS_LABELS] ||
                            lead.leadStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                          {LEAD_CONVERSION_LABELS[
                            lead.conversionStatus as keyof typeof LEAD_CONVERSION_LABELS
                          ] || lead.conversionStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(lead.lastSubmittedAt || lead.createdAt).toLocaleDateString(
                          'en-IN',
                        )}
                        {lead.duplicateCount > 1 && (
                          <span className="ml-1 text-[10px] font-semibold text-indigo-700">
                            ({lead.duplicateCount}x)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {selectedLead && (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm lg:col-span-5">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selectedLead.fullName}</h2>
                <p className="text-slate-600">{selectedLead.email}</p>
                {selectedLead.phone && <p className="text-slate-600">{selectedLead.phone}</p>}
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Lead Status</label>
                <select
                  aria-label="Update lead status"
                  disabled={saving}
                  value={selectedLead.leadStatus}
                  onChange={(e) => void handleUpdate(selectedLead.id, { leadStatus: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                >
                  {LEAD_STATUS_VALUES.map((v) => (
                    <option key={v} value={v}>
                      {LEAD_STATUS_LABELS[v]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Conversion Status</label>
                <select
                  aria-label="Update conversion status"
                  disabled={saving}
                  value={selectedLead.conversionStatus}
                  onChange={(e) =>
                    void handleUpdate(selectedLead.id, { conversionStatus: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                >
                  {LEAD_CONVERSION_VALUES.map((v) => (
                    <option key={v} value={v}>
                      {LEAD_CONVERSION_LABELS[v]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Assigned Team Member</label>
                <select
                  aria-label="Assign team member"
                  disabled={saving}
                  value={selectedLead.assignedToUserId || ''}
                  onChange={(e) =>
                    void handleUpdate(selectedLead.id, {
                      assignedToUserId: e.target.value || null,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                >
                  <option value="">Unassigned</option>
                  {(data?.assignees || []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Follow-up Date</label>
                <input
                  type="date"
                  aria-label="Follow-up date"
                  disabled={saving}
                  value={
                    selectedLead.followUpAt
                      ? new Date(selectedLead.followUpAt).toISOString().slice(0, 10)
                      : ''
                  }
                  onChange={(e) =>
                    void handleUpdate(selectedLead.id, { followUpAt: e.target.value || null })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                />
              </div>
            </div>

            <div className="space-y-1 rounded-lg bg-slate-50 p-3">
              <p className="font-semibold text-slate-800">Message &amp; Attribution</p>
              <p className="whitespace-pre-wrap text-slate-700">{selectedLead.message}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                <span>Source: {selectedLead.leadSource}</span>
                {selectedLead.sourcePath && <span>Path: {selectedLead.sourcePath}</span>}
                {selectedLead.utmSource && <span>UTM Source: {selectedLead.utmSource}</span>}
                {selectedLead.utmCampaign && <span>Campaign: {selectedLead.utmCampaign}</span>}
                <span>Marketing Opt-In: {selectedLead.marketingConsent ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 font-semibold text-slate-800">Conversation Notes</p>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  aria-label="Add conversation note"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Log call or WhatsApp follow-up note..."
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
                <button
                  type="submit"
                  disabled={saving || noteInput.trim().length < 2}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                {(selectedLead.notes || []).map((n: any) => (
                  <li key={n.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {n.author?.fullName || 'Admin'}
                      </span>
                      <span>{new Date(n.createdAt).toLocaleString('en-IN')}</span>
                    </div>
                    <p className="mt-1 text-slate-800">{n.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </SuperAdminShell>
  );
}
