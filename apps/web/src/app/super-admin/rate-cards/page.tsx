'use client';

import React, { useEffect, useState } from 'react';
import { BudgetServiceTier, CALCULATOR_CATALOG_ITEMS, FinancialScope, RateUnitType } from '@utsavly/shared';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { apiFetch } from '@/lib/api';

interface RateCardRow {
  id: string;
  country: string;
  state: string | null;
  city: string | null;
  currency: string;
  category: string;
  itemKey: string;
  label: string;
  serviceTier: BudgetServiceTier;
  scopeType: FinancialScope;
  unitType: RateUnitType;
  minRate: number;
  typicalRate: number;
  maxRate: number;
  sourceLabel: string;
  isActive: boolean;
}

export default function SuperAdminRateCardsPage() {
  const [rows, setRows] = useState<RateCardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create form state
  const [city, setCity] = useState('Pune');
  const [stateName, setStateName] = useState('Maharashtra');
  const [itemKey, setItemKey] = useState(CALCULATOR_CATALOG_ITEMS[0].itemKey);
  const [serviceTier, setServiceTier] = useState<BudgetServiceTier>(BudgetServiceTier.STANDARD);
  const [minRate, setMinRate] = useState('80000');
  const [typicalRate, setTypicalRate] = useState('140000');
  const [maxRate, setMaxRate] = useState('220000');
  const [sourceLabel, setSourceLabel] = useState('Super Admin Curated Benchmark');

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (cityFilter.trim()) qs.set('city', cityFilter.trim());
      if (tierFilter) qs.set('tier', tierFilter);
      const data = await apiFetch<RateCardRow[]>(`/super-admin/rate-cards?${qs.toString()}`);
      setRows(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityFilter, tierFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const spec =
      CALCULATOR_CATALOG_ITEMS.find((i) => i.itemKey === itemKey) || CALCULATOR_CATALOG_ITEMS[0];
    try {
      await apiFetch('/super-admin/rate-cards', {
        method: 'POST',
        body: JSON.stringify({
          country: 'IN',
          state: stateName.trim() || null,
          city: city.trim() || null,
          currency: 'INR',
          category: spec.category,
          itemKey: spec.itemKey,
          label: spec.label,
          serviceTier,
          scopeType: spec.scopeType,
          unitType: spec.unitType,
          minRate: Number(minRate),
          typicalRate: Number(typicalRate),
          maxRate: Number(maxRate),
          sourceLabel: sourceLabel.trim(),
          isActive: true,
        }),
      });
      setMessage(`Rate card added for ${city || 'National Benchmark'} (${spec.label}).`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create rate card');
    }
  };

  return (
    <SuperAdminShell
      title="Rate Cards CMS"
      subtitle="Manage benchmark min/typical/max city and tier rates powering the Budget Calculator."
      breadcrumbs={[{ label: 'Rate Cards CMS' }]}
    >
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="mb-6 space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm"
      >
        <h2 className="text-sm font-semibold text-slate-900">Add Benchmark Rate Card</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            placeholder="State (e.g. Maharashtra)"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          />
          <input
            placeholder="City (leave empty for fallback)"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          />
          <select
            value={itemKey}
            onChange={(e) => setItemKey(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          >
            {CALCULATOR_CATALOG_ITEMS.map((c) => (
              <option key={c.itemKey} value={c.itemKey}>
                {c.category} — {c.label}
              </option>
            ))}
          </select>
          <select
            value={serviceTier}
            onChange={(e) => setServiceTier(e.target.value as BudgetServiceTier)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          >
            {Object.values(BudgetServiceTier).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            placeholder="Min Rate"
            value={minRate}
            onChange={(e) => setMinRate(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          />
          <input
            type="number"
            min="0"
            placeholder="Typical Rate"
            value={typicalRate}
            onChange={(e) => setTypicalRate(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          />
          <input
            type="number"
            min="0"
            placeholder="Max Rate"
            value={maxRate}
            onChange={(e) => setMaxRate(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          />
          <input
            placeholder="Source Label"
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
            className="rounded border border-slate-200 px-2.5 py-1.5"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Add Rate Card
        </button>
      </form>

      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        <input
          placeholder="Filter by city..."
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded border border-slate-200 bg-white px-3 py-1.5"
        />
        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="rounded border border-slate-200 bg-white px-3 py-1.5"
        >
          <option value="">All Tiers</option>
          {Object.values(BudgetServiceTier).map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
        <table className="w-full text-left">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Location</th>
              <th className="px-3 py-2">Tier</th>
              <th className="px-3 py-2">Item / Unit</th>
              <th className="px-3 py-2">Min / Typical / Max</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                  Loading rate cards...
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {r.city ? `${r.city}, ${r.state || r.country}` : `National (${r.country})`}
                  </td>
                  <td className="px-3 py-2">{r.serviceTier}</td>
                  <td className="px-3 py-2">
                    <div className="font-semibold text-slate-900">{r.label}</div>
                    <div className="text-[11px] text-slate-500">
                      {r.category} • {r.unitType} • {r.sourceLabel}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {r.currency} {r.minRate.toLocaleString('en-IN')} /{' '}
                    <strong>{r.typicalRate.toLocaleString('en-IN')}</strong> /{' '}
                    {r.maxRate.toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/super-admin/rate-cards/${r.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isActive: !r.isActive }),
                        });
                        await load();
                      }}
                      className={`rounded px-2 py-0.5 font-medium ${
                        r.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </SuperAdminShell>
  );
}
