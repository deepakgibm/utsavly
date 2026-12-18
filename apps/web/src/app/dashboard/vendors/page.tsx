'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EXTENDED_TASK_CATEGORIES } from '@utsavly/shared';
import {
  Building2,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  Store,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export interface EventVendorItem {
  id: string;
  eventId: string;
  eventFunctionId?: string | null;
  marketplaceProviderId?: string | null;
  vendorName: string;
  category: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  status: 'SHORTLISTED' | 'QUOTED' | 'CONFIRMED' | 'DECLINED' | 'CANCELLED';
  quotedAmount?: number | null;
  agreedAmount?: number | null;
  currency: string;
  contractNotes?: string | null;
  eventFunction?: { id: string; title: string } | null;
  functionLinks?: Array<{ eventFunctionId: string; eventFunction: { id: string; title: string } }>;
}

const VENDOR_STATUS_META: Record<
  EventVendorItem['status'],
  { label: string; variant: 'default' | 'gold' | 'success' | 'danger' | 'maroon' }
> = {
  SHORTLISTED: { label: 'Shortlisted', variant: 'default' },
  QUOTED: { label: 'Quoted', variant: 'gold' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  DECLINED: { label: 'Declined', variant: 'danger' },
  CANCELLED: { label: 'Cancelled', variant: 'maroon' },
};

export default function EventVendorsPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [vendorName, setVendorName] = useState('');
  const [category, setCategory] = useState<string>(EXTENDED_TASK_CATEGORIES[1] || 'Catering');
  const [eventFunctionId, setEventFunctionId] = useState('');
  const [functionIds, setFunctionIds] = useState<string[]>([]);
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<EventVendorItem['status']>('SHORTLISTED');
  const [quotedAmount, setQuotedAmount] = useState('');
  const [agreedAmount, setAgreedAmount] = useState('');
  const [contractNotes, setContractNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: vendorsRes, refetch } = useQuery({
    queryKey: ['event-vendors', activeEventId],
    queryFn: () =>
      apiFetch<{
        items: EventVendorItem[];
        summary?: { total: number; confirmed: number; shortlisted: number; quoted: number };
      }>(`/events/${activeEventId}/vendors`),
    enabled: Boolean(activeEventId),
  });
  const allVendors = vendorsRes?.items || [];
  const vendors = statusFilter
    ? allVendors.filter((v) => v.status === statusFilter)
    : allVendors;

  const { data: functions = [] } = useQuery({
    queryKey: ['functions', activeEventId],
    queryFn: () => apiFetch<Array<{ id: string; title: string }>>(`/events/${activeEventId}/functions`),
    enabled: Boolean(activeEventId),
  });

  const openCreate = () => {
    setEditingId(null);
    setVendorName('');
    setCategory(EXTENDED_TASK_CATEGORIES[1] || 'Catering');
    setEventFunctionId('');
    setFunctionIds([]);
    setContactPerson('');
    setPhone('');
    setEmail('');
    setCity(activeEvent?.city || '');
    setStatus('SHORTLISTED');
    setQuotedAmount('');
    setAgreedAmount('');
    setContractNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (v: EventVendorItem) => {
    setEditingId(v.id);
    setVendorName(v.vendorName);
    setCategory(v.category);
    setEventFunctionId(v.eventFunctionId || '');
    const linked = (v.functionLinks || []).map((l) => l.eventFunctionId);
    setFunctionIds(linked.length > 0 ? linked : v.eventFunctionId ? [v.eventFunctionId] : []);
    setContactPerson(v.contactPerson || '');
    setPhone(v.phone || '');
    setEmail(v.email || '');
    setCity(v.city || '');
    setStatus(v.status);
    setQuotedAmount(v.quotedAmount !== null && v.quotedAmount !== undefined ? String(v.quotedAmount) : '');
    setAgreedAmount(v.agreedAmount !== null && v.agreedAmount !== undefined ? String(v.agreedAmount) : '');
    setContractNotes(v.contractNotes || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEventId) return;
    setFormError(null);
    setSaving(true);
    try {
      const parsedQuoted = quotedAmount.trim() ? Number(quotedAmount) : null;
      const parsedAgreed = agreedAmount.trim() ? Number(agreedAmount) : null;
      const payload = {
        vendorName: vendorName.trim(),
        category: category.trim(),
        eventFunctionId: functionIds.length === 1 ? functionIds[0] : eventFunctionId || null,
        functionIds,
        contactPerson: contactPerson.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        city: city.trim() || null,
        status,
        quotedAmount: parsedQuoted,
        agreedAmount: parsedAgreed,
        currency: 'INR',
        contractNotes: contractNotes.trim() || null,
      };
      if (editingId) {
        await apiFetch(`/events/${activeEventId}/vendors/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/events/${activeEventId}/vendors`, {
          method: 'POST',
          body: JSON.stringify({
            ...payload,
            eventFunctionId: payload.eventFunctionId || undefined,
            contactPerson: payload.contactPerson || undefined,
            phone: payload.phone || undefined,
            email: payload.email || undefined,
            city: payload.city || undefined,
            quotedAmount: payload.quotedAmount ?? undefined,
            agreedAmount: payload.agreedAmount ?? undefined,
            contractNotes: payload.contractNotes || undefined,
          }),
        });
      }
      setModalOpen(false);
      await refetch();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save vendor');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (vendorId: string) => {
    if (!activeEventId || !window.confirm('Remove this vendor from your private roster?')) return;
    await apiFetch(`/events/${activeEventId}/vendors/${vendorId}`, { method: 'DELETE' });
    await refetch();
  };

  const totalAgreed = allVendors
    .filter((v) => v.status !== 'CANCELLED' && v.status !== 'DECLINED')
    .reduce((acc, v) => acc + (v.agreedAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">
            Private Event Vendors
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Track caterers, decorators, photographers, venues, and DJs directly for{' '}
            {activeEvent?.title || 'your celebration'} — no vendor login required, and strictly
            private from guests.
          </p>
        </div>
        <Button size="sm" onClick={openCreate} disabled={!activeEventId}>
          <Plus className="h-4 w-4" /> Add Manual Vendor
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Total Vendors</p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">{allVendors.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
            Confirmed Vendors
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-emerald-700">
            {allVendors.filter((v) => v.status === 'CONFIRMED').length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
            Agreed Commitments
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            INR {totalAgreed.toLocaleString('en-IN')}
          </p>
        </Card>
      </div>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <label htmlFor="vendor-status-filter" className="text-xs font-semibold uppercase text-ink-600">
          Filter by Status
        </label>
        <select
          id="vendor-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          {Object.entries(VENDOR_STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
      </Card>

      {vendors.length === 0 ? (
        <Card className="p-10 text-center">
          <Store className="mx-auto mb-3 h-10 w-10 text-gold-600" />
          <p className="font-serif text-2xl text-maroon-900">No private vendors added yet</p>
          <p className="mt-1 text-sm text-ink-600">
            Add your caterer, decorator, photographer, pandit/officiant, or venue manager so tasks
            and function readiness link straight to them.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {vendors.map((v) => {
            const st = VENDOR_STATUS_META[v.status] || VENDOR_STATUS_META.SHORTLISTED;
            return (
              <Card key={v.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                        {v.vendorName}
                      </h2>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-gold-800">
                      <Building2 className="h-3.5 w-3.5" /> {v.category}
                      {v.functionLinks && v.functionLinks.length > 0
                        ? ` • ${v.functionLinks.map((l) => l.eventFunction.title).join(', ')}`
                        : v.eventFunction
                          ? ` • ${v.eventFunction.title}`
                          : ' • Event-wide'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${v.vendorName}`}
                      onClick={() => openEdit(v)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-maroon-800 hover:bg-ivory-200"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${v.vendorName}`}
                      onClick={() => handleDelete(v.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-ink-700">
                  {v.contactPerson && (
                    <p className="flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-maroon-700" /> {v.contactPerson}
                    </p>
                  )}
                  {v.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-maroon-700" /> {v.phone}
                    </p>
                  )}
                  {v.email && (
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-maroon-700" /> {v.email}
                    </p>
                  )}
                  {v.city && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-maroon-700" /> {v.city}
                    </p>
                  )}
                </div>

                {(v.quotedAmount !== null || v.agreedAmount !== null) && (
                  <div className="mt-3 flex flex-wrap gap-4 border-t border-ivory-200 pt-2 text-xs">
                    {v.quotedAmount !== null && v.quotedAmount !== undefined && (
                      <span>
                        Quoted: <strong>{v.currency} {v.quotedAmount.toLocaleString('en-IN')}</strong>
                      </span>
                    )}
                    {v.agreedAmount !== null && v.agreedAmount !== undefined && (
                      <span>
                        Agreed: <strong>{v.currency} {v.agreedAmount.toLocaleString('en-IN')}</strong>
                      </span>
                    )}
                  </div>
                )}

                {v.contractNotes && (
                  <p className="mt-2 text-xs italic text-ink-500">{v.contractNotes}</p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Event Vendor' : 'Add Manual Event Vendor'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Vendor / business name"
            required
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            placeholder="e.g. Royal Marigold Decorators"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="vendor-cat" className="text-sm font-medium">
                Category
              </label>
              <select
                id="vendor-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                {EXTENDED_TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">
                Assigned Functions (shared across selected without duplicate expenses)
              </span>
              <div className="flex flex-wrap gap-2 rounded-xl border border-ivory-300 bg-white p-2.5">
                {functions.length === 0 ? (
                  <span className="text-xs text-ink-500">All / Event-wide</span>
                ) : (
                  functions.map((f) => {
                    const checked = functionIds.includes(f.id);
                    return (
                      <label
                        key={f.id}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ivory-200 px-2 py-1 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setFunctionIds((prev) =>
                              e.target.checked
                                ? [...prev, f.id]
                                : prev.filter((id) => id !== f.id),
                            );
                          }}
                          className="h-3.5 w-3.5 accent-maroon-800"
                        />
                        {f.title}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
            <Input
              label="Contact person"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
            />
            <Input label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
            <Input
              label="Quoted amount (INR)"
              type="number"
              min="0"
              step="0.01"
              value={quotedAmount}
              onChange={(e) => setQuotedAmount(e.target.value)}
            />
            <Input
              label="Agreed amount (INR)"
              type="number"
              min="0"
              step="0.01"
              value={agreedAmount}
              onChange={(e) => setAgreedAmount(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="vendor-status" className="text-sm font-medium">
              Status
            </label>
            <select
              id="vendor-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EventVendorItem['status'])}
              className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
            >
              {Object.entries(VENDOR_STATUS_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <Textarea
            label="Contract / payment notes (optional)"
            value={contractNotes}
            onChange={(e) => setContractNotes(e.target.value)}
          />

          {formError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Vendor' : 'Create Vendor'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
