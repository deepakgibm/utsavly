'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { EXTENDED_TASK_CATEGORIES } from '@utsavly/shared';
import {
  AlertTriangle,
  Ban,
  Calculator,
  CheckCircle2,
  IndianRupee,
  Plus,
  Receipt,
  Split,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

interface ExpenseRow {
  id: string;
  scope: 'EVENT' | 'FUNCTION';
  eventVendorId?: string | null;
  eventFunctionId?: string | null;
  category: string;
  title: string;
  status: 'PLANNED' | 'QUOTED' | 'COMMITTED' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';
  currency: string;
  plannedAmount: number;
  estimatedAmount: number;
  quotedAmount?: number | null;
  agreedAmount?: number | null;
  dueDate?: string | null;
  notes?: string | null;
  eventVendor?: { id: string; vendorName: string; category: string } | null;
  eventFunction?: { id: string; title: string } | null;
  allocations?: Array<{
    eventFunctionId: string;
    allocatedAmount: number;
    eventFunction: { id: string; title: string };
  }>;
  payments: Array<{
    id: string;
    paymentType: 'DEPOSIT' | 'MILESTONE' | 'BALANCE' | 'REFUND' | 'ADJUSTMENT';
    status: 'RECORDED' | 'VOIDED';
    amount: number;
    currency: string;
    paymentDate: string;
    paymentMethod: string;
    referenceNumber?: string | null;
    voidReason?: string | null;
  }>;
  reconciliation: {
    committedAmount: number;
    netPaid: number;
    outstanding: number;
    overpaidAmount: number;
    sunkPaidOnCancelled: number;
  };
}

export default function EventBudgetDashboardPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const v2Flags = useV2FeatureFlags();
  const [tab, setTab] = useState<'overview' | 'expenses' | 'scenarios'>('overview');

  // Create Expense Modal
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<string>(EXTENDED_TASK_CATEGORIES[2] || 'Catering');
  const [expScope, setExpScope] = useState<'EVENT' | 'FUNCTION'>('EVENT');
  const [expFunctionId, setExpFunctionId] = useState('');
  const [expVendorId, setExpVendorId] = useState('');
  const [expStatus, setExpStatus] = useState<ExpenseRow['status']>('COMMITTED');
  const [expCurrency, setExpCurrency] = useState('INR');
  const [expPlanned, setExpPlanned] = useState('');
  const [expAgreed, setExpAgreed] = useState('');
  const [expDueDate, setExpDueDate] = useState('');
  const [expNotes, setExpNotes] = useState('');
  const [expError, setExpError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Payment Modal
  const [payExpense, setPayExpense] = useState<ExpenseRow | null>(null);
  const [payType, setPayType] = useState<'DEPOSIT' | 'MILESTONE' | 'BALANCE' | 'REFUND' | 'ADJUSTMENT'>('DEPOSIT');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payError, setPayError] = useState<string | null>(null);

  // Shared Split Allocations Modal
  const [splitExpense, setSplitExpense] = useState<ExpenseRow | null>(null);
  const [splitMap, setSplitMap] = useState<Record<string, string>>({});
  const [splitError, setSplitError] = useState<string | null>(null);

  const calcEnabled = v2Flags['v2.budgetCalculator'];
  const ledgerEnabled = v2Flags['v2.expenseLedger'];

  const { data: summary, refetch: refetchSummary, error: summaryError } = useQuery({
    queryKey: ['event-budget-summary', activeEventId],
    queryFn: () => apiFetch<any>(`/events/${activeEventId}/budget/summary`),
    enabled: Boolean(activeEventId) && (calcEnabled || ledgerEnabled),
    retry: false,
  });

  const { data: expenses = [], refetch: refetchExpenses } = useQuery({
    queryKey: ['event-expenses', activeEventId],
    queryFn: () => apiFetch<ExpenseRow[]>(`/events/${activeEventId}/expenses`),
    enabled: Boolean(activeEventId) && ledgerEnabled,
    retry: false,
  });

  const { data: estimates = [], refetch: refetchEstimates } = useQuery({
    queryKey: ['event-budget-estimates', activeEventId],
    queryFn: () => apiFetch<any[]>(`/events/${activeEventId}/budget/estimates`),
    enabled: Boolean(activeEventId) && calcEnabled,
    retry: false,
  });

  const { data: functions = [] } = useQuery({
    queryKey: ['functions', activeEventId],
    queryFn: () => apiFetch<Array<{ id: string; title: string }>>(`/events/${activeEventId}/functions`),
    enabled: Boolean(activeEventId),
  });

  const { data: vendorsRes } = useQuery({
    queryKey: ['event-vendors', activeEventId],
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; vendorName: string; category: string }> }>(
        `/events/${activeEventId}/vendors`,
      ),
    enabled: Boolean(activeEventId),
  });
  const vendors = vendorsRes?.items || [];

  const refreshAll = async () => {
    await Promise.all([refetchSummary(), refetchExpenses(), refetchEstimates()]);
  };

  if (!calcEnabled && !ledgerEnabled) {
    return (
      <Card className="p-8 text-center">
        <Wallet className="mx-auto mb-3 h-10 w-10 text-gold-600" />
        <h1 className="font-serif text-2xl text-maroon-900">Budget &amp; Expense Ledger Disabled</h1>
        <p className="mt-1 text-sm text-ink-600">
          Enable <code>v2.budgetCalculator</code> or <code>v2.expenseLedger</code> in Super Admin
          Platform Settings to activate financial planning.
        </p>
      </Card>
    );
  }

  if (summaryError) {
    return (
      <Card className="p-8 text-center">
        <Ban className="mx-auto mb-3 h-10 w-10 text-red-700" />
        <h1 className="font-serif text-2xl text-maroon-900">Financial Access Restricted</h1>
        <p className="mt-1 text-sm text-ink-600">
          Only the Event Owner or collaborators with <code>MANAGE_FINANCE</code> permission can view
          budgets, vendor contracts, or payment records.
        </p>
      </Card>
    );
  }

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEventId) return;
    setBusy(true);
    setExpError(null);
    try {
      await apiFetch(`/events/${activeEventId}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          title: expTitle.trim(),
          category: expCategory,
          scope: expScope,
          eventFunctionId: expScope === 'FUNCTION' && expFunctionId ? expFunctionId : undefined,
          eventVendorId: expVendorId || undefined,
          status: expStatus,
          currency: expCurrency,
          plannedAmount: expPlanned.trim() ? Number(expPlanned) : 0,
          estimatedAmount: expPlanned.trim() ? Number(expPlanned) : 0,
          agreedAmount: expAgreed.trim() ? Number(expAgreed) : undefined,
          dueDate: expDueDate ? new Date(`${expDueDate}T18:00:00`).toISOString() : undefined,
          notes: expNotes.trim() || undefined,
        }),
      });
      setExpModalOpen(false);
      setExpTitle('');
      setExpPlanned('');
      setExpAgreed('');
      setExpNotes('');
      await refreshAll();
    } catch (err) {
      setExpError(err instanceof Error ? err.message : 'Unable to save expense');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEventId || !payExpense) return;
    setBusy(true);
    setPayError(null);
    try {
      await apiFetch(`/events/${activeEventId}/expenses/${payExpense.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          paymentType: payType,
          amount: Number(payAmount),
          currency: payExpense.currency,
          paymentDate: new Date(`${payDate}T12:00:00`).toISOString(),
          paymentMethod: payMethod,
          referenceNumber: payRef.trim() || undefined,
        }),
      });
      setPayExpense(null);
      setPayAmount('');
      setPayRef('');
      await refreshAll();
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Unable to record payment');
    } finally {
      setBusy(false);
    }
  };

  const handleVoidPayment = async (expenseId: string, paymentId: string) => {
    const reason = window.prompt('Enter mandatory reason for voiding this payment entry:');
    if (!reason || reason.trim().length < 3 || !activeEventId) return;
    await apiFetch(`/events/${activeEventId}/expenses/${expenseId}/payments/${paymentId}/void`, {
      method: 'POST',
      body: JSON.stringify({ voidReason: reason.trim() }),
    });
    await refreshAll();
  };

  const handleSaveSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEventId || !splitExpense) return;
    setBusy(true);
    setSplitError(null);
    try {
      const allocations = Object.entries(splitMap)
        .filter(([, amt]) => amt.trim() !== '' && Number(amt) > 0)
        .map(([eventFunctionId, amt]) => ({
          eventFunctionId,
          allocatedAmount: Number(amt),
        }));
      await apiFetch(`/events/${activeEventId}/expenses/${splitExpense.id}/allocations`, {
        method: 'PUT',
        body: JSON.stringify({ allocations }),
      });
      setSplitExpense(null);
      await refreshAll();
    } catch (err) {
      setSplitError(err instanceof Error ? err.message : 'Unable to update function split');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">
            Budget &amp; Expense Ledger
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Private financial hub for {activeEvent?.title || 'your event'} — strictly restricted to
            Event Owner and <code>MANAGE_FINANCE</code> collaborators.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {calcEnabled && (
            <Link
              href="/budget-calculator"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-100"
            >
              <Calculator className="h-3.5 w-3.5" /> Open Calculator
            </Link>
          )}
          {ledgerEnabled && (
            <Button size="sm" onClick={() => setExpModalOpen(true)}>
              <Plus className="h-4 w-4" /> Add Expense / Contract
            </Button>
          )}
        </div>
      </div>

      {/* Custody Disclaimer */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950">
        <strong>Ledger Record Only:</strong> Hamara Utsav tracks quotes, contracts, and manual
        payment entries for your records and does not custody or transfer funds to vendors.
      </div>

      {summary?.rsvpSuggestion && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-300 bg-amber-50/50 p-4 text-xs text-amber-950">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {summary.rsvpSuggestion.message}
          </span>
          <Link
            href="/budget-calculator"
            className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-maroon-900"
          >
            Preview Updated Estimate
          </Link>
        </Card>
      )}

      {/* Top Financial KPIs */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="p-4">
            <p className="text-xs font-medium uppercase text-ink-500">Planned Budget</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-maroon-900">
              {summary.primaryCurrency} {summary.plannedBudget.toLocaleString('en-IN')}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium uppercase text-ink-500">Committed Contracts</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-maroon-900">
              {summary.primaryCurrency} {summary.totalCommitted.toLocaleString('en-IN')}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium uppercase text-ink-500">Net Paid</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-emerald-700">
              {summary.primaryCurrency} {summary.totalNetPaid.toLocaleString('en-IN')}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium uppercase text-ink-500">Outstanding Dues</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-amber-700">
              {summary.primaryCurrency} {summary.totalOutstanding.toLocaleString('en-IN')}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium uppercase text-ink-500">Uncommitted Balance</p>
            <p
              className={`mt-1 font-serif text-2xl font-semibold ${
                summary.remainingUncommitted < 0 ? 'text-red-700' : 'text-maroon-900'
              }`}
            >
              {summary.primaryCurrency} {summary.remainingUncommitted.toLocaleString('en-IN')}
            </p>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-ivory-300 pb-2">
        {[
          { key: 'overview', label: 'Overview & Function Splits' },
          ...(ledgerEnabled ? [{ key: 'expenses', label: `Expense Ledger (${expenses.length})` }] : []),
          ...(calcEnabled ? [{ key: 'scenarios', label: `Saved Scenarios (${estimates.length})` }] : []),
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as any)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === t.key ? 'bg-maroon-800 text-white' : 'bg-white text-ink-700 hover:bg-ivory-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && summary && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-3 font-serif text-xl font-semibold text-maroon-900">
              Function &amp; Shared Scope Breakdown ({summary.primaryCurrency})
            </h2>
            <div className="space-y-2.5 text-xs">
              {(summary.functionBreakdown || []).map((f: any, idx: number) => (
                <div
                  key={f.functionId || `shared-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50/70 px-3 py-2.5"
                >
                  <span className="font-semibold text-maroon-900">{f.title}</span>
                  <span>
                    Committed:{' '}
                    <strong>
                      {summary.primaryCurrency} {f.committed.toLocaleString('en-IN')}
                    </strong>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-serif text-xl font-semibold text-maroon-900">
              Category Totals ({summary.primaryCurrency})
            </h2>
            {(summary.categoryBreakdown || []).length === 0 ? (
              <p className="text-xs text-ink-500">No expense items added yet.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {summary.categoryBreakdown.map((c: any) => (
                  <div
                    key={c.category}
                    className="flex items-center justify-between rounded-xl border border-ivory-200 px-3 py-2.5"
                  >
                    <span className="font-semibold text-maroon-900">{c.category}</span>
                    <span>
                      Paid: <strong>{c.paid.toLocaleString('en-IN')}</strong> / Committed:{' '}
                      <strong>{c.committed.toLocaleString('en-IN')}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'expenses' && ledgerEnabled && (
        <div className="space-y-4">
          {expenses.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-600">
              No expense entries recorded yet. Click &ldquo;Add Expense / Contract&rdquo; to track
              vendor commitments and payments.
            </Card>
          ) : (
            expenses.map((exp) => (
              <Card key={exp.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-semibold text-maroon-900">
                        {exp.title}
                      </h3>
                      <Badge variant={exp.status === 'PAID' ? 'success' : exp.status === 'CANCELLED' ? 'danger' : 'gold'}>
                        {exp.status}
                      </Badge>
                      <Badge variant="default">{exp.category}</Badge>
                      {exp.scope === 'FUNCTION' && exp.eventFunction && (
                        <Badge variant="maroon">{exp.eventFunction.title}</Badge>
                      )}
                      {exp.allocations && exp.allocations.length > 0 && (
                        <Badge variant="maroon">
                          Split across {exp.allocations.length} function(s)
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-ink-600">
                      {exp.eventVendor ? `Vendor: ${exp.eventVendor.vendorName} • ` : ''}
                      Committed: <strong>{exp.currency} {exp.reconciliation.committedAmount.toLocaleString('en-IN')}</strong> •{' '}
                      Net Paid: <strong className="text-emerald-700">{exp.currency} {exp.reconciliation.netPaid.toLocaleString('en-IN')}</strong> •{' '}
                      Outstanding: <strong className="text-amber-700">{exp.currency} {exp.reconciliation.outstanding.toLocaleString('en-IN')}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {exp.scope === 'EVENT' && functions.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const map: Record<string, string> = {};
                          for (const al of exp.allocations || []) {
                            map[al.eventFunctionId] = String(al.allocatedAmount);
                          }
                          setSplitMap(map);
                          setSplitError(null);
                          setSplitExpense(exp);
                        }}
                      >
                        <Split className="h-3.5 w-3.5" /> Allocate Functions
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setPayExpense(exp);
                        setPayError(null);
                        setPayAmount(
                          exp.reconciliation.outstanding > 0
                            ? String(exp.reconciliation.outstanding)
                            : '',
                        );
                      }}
                    >
                      <Receipt className="h-3.5 w-3.5" /> Record Payment
                    </Button>
                    <button
                      type="button"
                      aria-label={`Delete ${exp.title}`}
                      onClick={async () => {
                        if (!activeEventId || !window.confirm('Delete this expense record?')) return;
                        await apiFetch(`/events/${activeEventId}/expenses/${exp.id}`, {
                          method: 'DELETE',
                        });
                        await refreshAll();
                      }}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {exp.payments.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-ivory-200 pt-3 text-xs">
                    <p className="font-semibold text-ink-700">Payment History:</p>
                    {exp.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ivory-50 px-3 py-1.5"
                      >
                        <span className={p.status === 'VOIDED' ? 'line-through text-ink-400' : ''}>
                          {p.paymentType} • {p.currency} {p.amount.toLocaleString('en-IN')} via{' '}
                          {p.paymentMethod} ({new Date(p.paymentDate).toLocaleDateString('en-IN')})
                          {p.referenceNumber ? ` • Ref: ${p.referenceNumber}` : ''}
                          {p.status === 'VOIDED' && p.voidReason ? ` [VOID: ${p.voidReason}]` : ''}
                        </span>
                        {p.status === 'RECORDED' && (
                          <button
                            type="button"
                            onClick={() => void handleVoidPayment(exp.id, p.id)}
                            className="text-red-700 hover:underline"
                          >
                            Void Entry
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'scenarios' && calcEnabled && (
        <div className="space-y-4">
          {estimates.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-600">
              No saved scenarios yet. Use the Budget Calculator to generate and save a scenario.
            </Card>
          ) : (
            estimates.map((est) => (
              <Card key={est.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif text-xl font-semibold text-maroon-900">
                      {est.scenarioName}
                    </h3>
                    {est.isPrimary && <Badge variant="success">Primary Budget</Badge>}
                    <Badge variant="gold">{est.serviceTier}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-600">
                    {est.city || est.country} • {est.guestCount} guests • {est.daysCount} days •
                    Typical Total:{' '}
                    <strong>
                      {est.currency} {est.totalTypical.toLocaleString('en-IN')}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!est.isPrimary && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiFetch(`/events/${activeEventId}/budget/estimates/${est.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isPrimary: true }),
                        });
                        await refreshAll();
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Set as Primary
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Add Expense Modal */}
      <ModalDialog
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title="Add Private Expense / Vendor Contract"
      >
        <form onSubmit={handleCreateExpense} className="space-y-4">
          <Input
            label="Expense title"
            required
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="e.g. Full Wedding Photo & Cinema Team"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-cat" className="text-sm font-medium">
                Category
              </label>
              <select
                id="exp-cat"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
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
              <label htmlFor="exp-scope" className="text-sm font-medium">
                Expense Scope
              </label>
              <select
                id="exp-scope"
                value={expScope}
                onChange={(e) => setExpScope(e.target.value as 'EVENT' | 'FUNCTION')}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="EVENT">Shared / Event-Wide</option>
                <option value="FUNCTION">Single Function</option>
              </select>
            </div>
            {expScope === 'FUNCTION' && (
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="exp-fn" className="text-sm font-medium">
                  Function
                </label>
                <select
                  id="exp-fn"
                  required
                  value={expFunctionId}
                  onChange={(e) => setExpFunctionId(e.target.value)}
                  className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
                >
                  <option value="">Select function...</option>
                  {functions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-vendor" className="text-sm font-medium">
                Vendor (optional)
              </label>
              <select
                id="exp-vendor"
                value={expVendorId}
                onChange={(e) => setExpVendorId(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="">Unassigned</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vendorName} ({v.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="exp-status" className="text-sm font-medium">
                Status
              </label>
              <select
                id="exp-status"
                value={expStatus}
                onChange={(e) => setExpStatus(e.target.value as ExpenseRow['status'])}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="PLANNED">Planned</option>
                <option value="QUOTED">Quoted</option>
                <option value="COMMITTED">Committed</option>
                <option value="PAID">Paid</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <Input
              label="Currency"
              maxLength={3}
              value={expCurrency}
              onChange={(e) => setExpCurrency(e.target.value.toUpperCase())}
            />
            <Input
              label="Planned / Estimated"
              type="number"
              min="0"
              step="0.01"
              value={expPlanned}
              onChange={(e) => setExpPlanned(e.target.value)}
            />
            <Input
              label="Agreed contract amount"
              type="number"
              min="0"
              step="0.01"
              value={expAgreed}
              onChange={(e) => setExpAgreed(e.target.value)}
            />
            <Input
              label="Due date"
              type="date"
              value={expDueDate}
              onChange={(e) => setExpDueDate(e.target.value)}
            />
          </div>
          <Textarea label="Notes" value={expNotes} onChange={(e) => setExpNotes(e.target.value)} />
          {expError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {expError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setExpModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving...' : 'Save Expense'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Record Payment Modal */}
      <ModalDialog
        open={Boolean(payExpense)}
        onClose={() => setPayExpense(null)}
        title={`Record Ledger Payment — ${payExpense?.title || ''}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-type" className="text-sm font-medium">
                Entry Type
              </label>
              <select
                id="pay-type"
                value={payType}
                onChange={(e) => setPayType(e.target.value as any)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="DEPOSIT">Deposit</option>
                <option value="MILESTONE">Milestone</option>
                <option value="BALANCE">Final Balance</option>
                <option value="REFUND">Refund (Reduces Net Paid)</option>
                <option value="ADJUSTMENT">Adjustment</option>
              </select>
            </div>
            <Input
              label={`Amount (${payExpense?.currency || 'INR'})`}
              type="number"
              min="0.01"
              step="0.01"
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
            <Input
              label="Payment date"
              type="date"
              required
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-method" className="text-sm font-medium">
                Method
              </label>
              <select
                id="pay-method"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="min-h-[46px] rounded-xl border border-ivory-300 px-3 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CARD">Card</option>
                <option value="CASH">Cash</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>
          <Input
            label="UTR / Reference number (optional)"
            value={payRef}
            onChange={(e) => setPayRef(e.target.value)}
          />
          {payError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {payError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPayExpense(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              <IndianRupee className="h-4 w-4" />
              {busy ? 'Recording...' : 'Save Payment Entry'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Allocate Shared Expense Across Functions Modal */}
      <ModalDialog
        open={Boolean(splitExpense)}
        onClose={() => setSplitExpense(null)}
        title={`Split Shared Expense — ${splitExpense?.title || ''}`}
      >
        <form onSubmit={handleSaveSplit} className="space-y-4">
          <p className="text-xs text-ink-600">
            Assign portions of this shared package across functions for per-function visibility
            without ever double-counting total committed spend (Total:{' '}
            <strong>
              {splitExpense?.currency}{' '}
              {(
                splitExpense?.agreedAmount ??
                splitExpense?.quotedAmount ??
                splitExpense?.estimatedAmount ??
                0
              ).toLocaleString('en-IN')}
            </strong>
            ).
          </p>
          <div className="space-y-2">
            {functions.map((fn) => (
              <div key={fn.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-maroon-900">{fn.title}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  aria-label={`Allocated amount for ${fn.title}`}
                  value={splitMap[fn.id] ?? ''}
                  onChange={(e) => setSplitMap((prev) => ({ ...prev, [fn.id]: e.target.value }))}
                  className="w-36 rounded-lg border border-ivory-300 px-2.5 py-1.5 text-xs"
                  placeholder="0.00"
                />
              </div>
            ))}
          </div>
          {splitError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {splitError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSplitExpense(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save Function Allocations
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
