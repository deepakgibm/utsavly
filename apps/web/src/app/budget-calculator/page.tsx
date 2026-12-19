'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  BudgetServiceTier,
  CalculatedBudgetResult,
  CalculatorFunctionInput,
  CalculatorLineOverrideInput,
} from '@utsavly/shared';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { Badge, Button, Card, Input } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useV2FeatureFlags } from '@/lib/v2-flags';

const BUDGET_DRAFT_STORAGE_KEY = 'hamara_utsav_budget_draft_v2';

export default function PublicBudgetCalculatorPage() {
  const router = useRouter();
  const { user } = useAuth();
  const v2Flags = useV2FeatureFlags();

  const [country, setCountry] = useState('IN');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [currency, setCurrency] = useState('INR');
  const [serviceTier, setServiceTier] = useState<BudgetServiceTier>(BudgetServiceTier.STANDARD);
  const [daysCount, setDaysCount] = useState(2);
  const [guestCount, setGuestCount] = useState(180);
  const [roomsCount, setRoomsCount] = useState(15);
  const [nightsCount, setNightsCount] = useState(2);
  const [contingencyPercent, setContingencyPercent] = useState(10);
  const [taxPercent, setTaxPercent] = useState(18);
  const [functions, setFunctions] = useState<CalculatorFunctionInput[]>([
    { title: 'Haldi / Mehendi', guestCount: 120, venueEnabled: true, mealsEnabled: true, decorEnabled: true, entertainmentEnabled: false },
    { title: 'Sangeet Evening', guestCount: 180, venueEnabled: true, mealsEnabled: true, decorEnabled: true, entertainmentEnabled: true },
    { title: 'Wedding & Reception', guestCount: 250, venueEnabled: true, mealsEnabled: true, decorEnabled: true, entertainmentEnabled: true },
  ]);
  const [overrides, setOverrides] = useState<CalculatorLineOverrideInput[]>([]);
  const [result, setResult] = useState<CalculatedBudgetResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  const [scenarioName, setScenarioName] = useState('Primary Wedding Estimate');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const { data: catalog } = useQuery({
    queryKey: ['public-budget-catalog'],
    queryFn: () =>
      apiFetch<{ availableCities: string[]; availableCurrencies: string[]; serviceTiers: string[] }>(
        '/public/budget/catalog',
        { skipAuth: true },
      ),
    enabled: Boolean(v2Flags['v2.budgetCalculator']),
    retry: false,
  });

  const { data: myEvents = [] } = useQuery({
    queryKey: ['calculator-host-events', user?.id],
    queryFn: () => apiFetch<Array<{ id: string; title: string }>>('/events'),
    enabled: Boolean(user) && Boolean(v2Flags['v2.budgetCalculator']),
  });

  useEffect(() => {
    if (myEvents.length > 0 && !selectedEventId) {
      setSelectedEventId(myEvents[0].id);
    }
  }, [myEvents, selectedEventId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = window.sessionStorage.getItem(BUDGET_DRAFT_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed.city !== undefined) setCity(parsed.city);
      if (parsed.currency) setCurrency(parsed.currency);
      if (parsed.serviceTier) setServiceTier(parsed.serviceTier);
      if (typeof parsed.daysCount === 'number') setDaysCount(parsed.daysCount);
      if (typeof parsed.guestCount === 'number') setGuestCount(parsed.guestCount);
      if (Array.isArray(parsed.functions) && parsed.functions.length > 0) setFunctions(parsed.functions);
      if (Array.isArray(parsed.overrides)) setOverrides(parsed.overrides);
    } catch {
      // ignore corrupted draft
    }
  }, []);

  const runCalculation = async (nextOverrides = overrides) => {
    setCalculating(true);
    setCalcError(null);
    try {
      const res = await apiFetch<CalculatedBudgetResult>('/public/budget/estimate', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          country,
          state: stateName || null,
          city: city || null,
          currency,
          serviceTier,
          daysCount,
          guestCount,
          roomsCount,
          nightsCount,
          contingencyPercent,
          taxPercent,
          functions,
          overrides: nextOverrides,
        }),
      });
      setResult(res);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Unable to compute budget estimate');
    } finally {
      setCalculating(false);
    }
  };

  useEffect(() => {
    if (v2Flags['v2.budgetCalculator']) {
      void runCalculation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v2Flags['v2.budgetCalculator']]);

  const handleOverrideRate = (
    itemKey: string,
    functionTitle: string | null | undefined,
    rateStr: string,
  ) => {
    const val = rateStr.trim() === '' ? null : Math.max(0, Number(rateStr));
    setOverrides((prev) => {
      const filtered = prev.filter(
        (o) => !(o.itemKey === itemKey && (o.functionTitle || null) === (functionTitle || null)),
      );
      if (val === null) return filtered;
      return [...filtered, { itemKey, functionTitle: functionTitle || null, customUnitRate: val }];
    });
  };

  const handleSaveToEvent = async () => {
    setSaveMessage(null);
    const payload = {
      scenarioName: scenarioName.trim() || 'Primary Budget Plan',
      country,
      state: stateName || null,
      city: city || null,
      currency,
      serviceTier,
      daysCount,
      guestCount,
      roomsCount,
      nightsCount,
      contingencyPercent,
      taxPercent,
      functions,
      overrides,
      isPrimary: true,
    };

    if (!user) {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(BUDGET_DRAFT_STORAGE_KEY, JSON.stringify(payload));
      }
      router.push('/login?next=/budget-calculator');
      return;
    }

    if (!selectedEventId) {
      router.push('/dashboard/events/new');
      return;
    }

    setSaving(true);
    try {
      await apiFetch(`/events/${selectedEventId}/budget/save`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(BUDGET_DRAFT_STORAGE_KEY);
      }
      setSaveMessage('Scenario snapshot saved to your event!');
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Unable to save estimate');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="hu-platform min-h-screen bg-canvas-100 text-charcoal-900">
      <SiteHeader />

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="plum">Interactive Budget Studio</Badge>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-plum-950">
              Celebration Budget Calculator
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-ink-700">
              Plan multi-function celebration costs with benchmark ranges, custom local quotes, and
              zero double-counting on shared event services.
            </p>
          </div>
          {user && (
            <Link
              href="/dashboard/budget"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-ivory-300 bg-white px-4 text-sm font-semibold text-maroon-900 hover:bg-ivory-100"
            >
              Open Event Budget &amp; Ledger <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {!v2Flags['v2.budgetCalculator'] ? (
          <Card className="p-10 text-center">
            <Calculator className="mx-auto mb-3 h-10 w-10 text-gold-600" />
            <h2 className="font-serif text-2xl text-maroon-900">
              Budget Calculator is currently disabled by platform settings
            </h2>
            <p className="mt-2 text-sm text-ink-600">
              Platform administrators can enable <code>v2.budgetCalculator</code> in Super Admin
              Platform Settings when ready.
            </p>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <Card className="space-y-4 p-5">
                <h2 className="font-serif text-xl font-semibold text-maroon-900">
                  1. Celebration Location &amp; Scale
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Country code"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                  <Input
                    label="State (optional)"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="e.g. Maharashtra"
                  />
                  <Input
                    label="City"
                    list="budget-city-list"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai, Jaipur, Udaipur..."
                  />
                  <datalist id="budget-city-list">
                    {(catalog?.availableCities || ['Mumbai', 'Jaipur', 'Udaipur']).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="calc-tier" className="text-sm font-medium">
                      Service Tier
                    </label>
                    <select
                      id="calc-tier"
                      value={serviceTier}
                      onChange={(e) => setServiceTier(e.target.value as BudgetServiceTier)}
                      className="min-h-[46px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                    >
                      <option value={BudgetServiceTier.BUDGET}>Budget</option>
                      <option value={BudgetServiceTier.STANDARD}>Standard</option>
                      <option value={BudgetServiceTier.PREMIUM}>Premium</option>
                      <option value={BudgetServiceTier.LUXURY}>Luxury</option>
                    </select>
                  </div>
                  <Input
                    label="Currency"
                    value={currency}
                    maxLength={3}
                    onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  />
                  <Input
                    label="Days count"
                    type="number"
                    min={1}
                    max={60}
                    value={daysCount}
                    onChange={(e) => setDaysCount(Math.max(1, Number(e.target.value) || 1))}
                  />
                  <Input
                    label="Overall expected guests"
                    type="number"
                    min={0}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Math.max(0, Number(e.target.value) || 0))}
                  />
                  <Input
                    label="Rooms block"
                    type="number"
                    min={0}
                    value={roomsCount}
                    onChange={(e) => setRoomsCount(Math.max(0, Number(e.target.value) || 0))}
                  />
                  <Input
                    label="Nights"
                    type="number"
                    min={0}
                    value={nightsCount}
                    onChange={(e) => setNightsCount(Math.max(0, Number(e.target.value) || 0))}
                  />
                  <Input
                    label="Contingency %"
                    type="number"
                    min={0}
                    max={50}
                    value={contingencyPercent}
                    onChange={(e) => setContingencyPercent(Math.max(0, Number(e.target.value) || 0))}
                  />
                  <Input
                    label="Optional Tax %"
                    type="number"
                    min={0}
                    max={40}
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              </Card>

              <Card className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold text-maroon-900">
                    2. Functions &amp; Ceremonies
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setFunctions((prev) => [
                        ...prev,
                        { title: `Function ${prev.length + 1}`, guestCount },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {functions.map((fn, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-2.5"
                    >
                      <input
                        aria-label={`Function ${idx + 1} title`}
                        value={fn.title}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item,
                            ),
                          )
                        }
                        className="min-h-[38px] flex-1 rounded-lg border border-ivory-300 bg-white px-2.5 text-xs font-medium"
                      />
                      <input
                        aria-label={`Function ${idx + 1} guests`}
                        type="number"
                        min={0}
                        value={fn.guestCount ?? guestCount}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, guestCount: Math.max(0, Number(e.target.value) || 0) }
                                : item,
                            ),
                          )
                        }
                        className="min-h-[38px] w-24 rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                        placeholder="Guests"
                      />
                      {functions.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove ${fn.title}`}
                          onClick={() => setFunctions((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  disabled={calculating}
                  onClick={() => void runCalculation()}
                >
                  <Calculator className="h-4 w-4" />
                  {calculating ? 'Calculating Estimate...' : 'Recalculate Budget'}
                </Button>
              </Card>
            </div>

            <div className="space-y-5 lg:col-span-7">
              {calcError && (
                <div role="alert" className="rounded-xl bg-red-50 p-4 text-xs text-red-800">
                  {calcError}
                </div>
              )}

              {result && (
                <>
                  <Card className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                          Estimated Total ({result.currency} • {result.serviceTier})
                        </p>
                        <p className="mt-1 font-serif text-4xl font-semibold text-maroon-900">
                          {result.currency} {result.totalTypical.toLocaleString('en-IN')}
                        </p>
                        <p className="mt-1 text-xs text-ink-600">
                          Range: {result.currency} {result.totalMin.toLocaleString('en-IN')} –{' '}
                          {result.currency} {result.totalMax.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3">
                          <span className="text-ink-500">Per Guest</span>
                          <p className="mt-0.5 text-base font-semibold text-maroon-900">
                            {result.perGuestTypical !== null
                              ? `${result.currency} ${result.perGuestTypical.toLocaleString('en-IN')}`
                              : '—'}
                          </p>
                        </div>
                        <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3">
                          <span className="text-ink-500">Per Day</span>
                          <p className="mt-0.5 text-base font-semibold text-maroon-900">
                            {result.perDayTypical !== null
                              ? `${result.currency} ${result.perDayTypical.toLocaleString('en-IN')}`
                              : '—'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ivory-200 pt-3 text-xs">
                      <div>
                        Base Subtotal: <strong>{result.currency} {result.subtotalTypical.toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        Contingency ({result.contingencyPercent}%): <strong>{result.currency} {result.contingencyAmount.toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        Tax ({result.taxPercent}%): <strong>{result.currency} {result.taxAmount.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    {result.assumptionsUsed.length > 0 && (
                      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5" /> Benchmark Sources &amp; Assumptions
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                          {result.assumptionsUsed.map((a, idx) => (
                            <li key={idx}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </Card>

                  <Card className="p-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="flex-1 space-y-2">
                        <h3 className="font-serif text-lg font-semibold text-maroon-900">
                          Save Scenario Snapshot to Event
                        </h3>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Input
                            label="Scenario name"
                            value={scenarioName}
                            onChange={(e) => setScenarioName(e.target.value)}
                          />
                          {user && (
                            <div className="flex flex-col gap-1.5">
                              <label htmlFor="save-event-select" className="text-sm font-medium">
                                Target Event
                              </label>
                              <select
                                id="save-event-select"
                                value={selectedEventId}
                                onChange={(e) => setSelectedEventId(e.target.value)}
                                className="min-h-[46px] rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                              >
                                {myEvents.map((ev) => (
                                  <option key={ev.id} value={ev.id}>
                                    {ev.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                      <Button type="button" onClick={handleSaveToEvent} disabled={saving}>
                        <Save className="h-4 w-4" />
                        {user
                          ? saving
                            ? 'Saving...'
                            : 'Save Scenario to Event'
                          : 'Sign In to Save Estimate'}
                      </Button>
                    </div>
                    {saveMessage && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> {saveMessage}
                      </p>
                    )}
                  </Card>

                  <Card className="overflow-x-auto p-5">
                    <h3 className="mb-3 font-serif text-lg font-semibold text-maroon-900">
                      Itemized Breakdown &amp; Custom Rate Overrides
                    </h3>
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-ivory-300 text-[11px] uppercase text-ink-500">
                        <tr>
                          <th className="py-2 pr-3">Item / Scope</th>
                          <th className="py-2 pr-3">Qty</th>
                          <th className="py-2 pr-3">Source</th>
                          <th className="py-2 pr-3">Custom Rate</th>
                          <th className="py-2 text-right">Typical Total ({result.currency})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ivory-200">
                        {result.lines.map((line, i) => (
                          <tr key={`${line.itemKey}-${i}`}>
                            <td className="py-2.5 pr-3">
                              <div className="font-semibold text-maroon-900">{line.label}</div>
                              <div className="text-[11px] text-ink-500">
                                {line.scopeType === 'EVENT' ? 'Shared Event-Wide' : 'Function-Specific'} •{' '}
                                {line.category}
                              </div>
                            </td>
                            <td className="py-2.5 pr-3">{line.quantity}</td>
                            <td className="py-2.5 pr-3">
                              <Badge
                                variant={
                                  line.rateSourceKind === 'MISSING_RATE'
                                    ? 'danger'
                                    : line.rateSourceKind === 'CITY_MATCH'
                                      ? 'success'
                                      : 'gold'
                                }
                              >
                                {line.rateSourceKind}
                              </Badge>
                            </td>
                            <td className="py-2.5 pr-3">
                              <input
                                type="number"
                                min={0}
                                placeholder={String(line.unitRateTypical)}
                                aria-label={`Custom unit rate for ${line.label}`}
                                onBlur={(e) => {
                                  handleOverrideRate(line.itemKey, line.functionTitle, e.target.value);
                                }}
                                className="w-28 rounded-lg border border-ivory-300 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="py-2.5 text-right font-semibold text-maroon-900">
                              {line.lineTotalTypical.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Card>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
