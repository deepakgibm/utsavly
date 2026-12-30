'use client';

import React, { useEffect, useState } from 'react';
import { BILLING_FEATURE_FLAG_KEYS } from '@utsavly/shared';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { apiFetch } from '@/lib/api';
import { superAdminApi } from '@/lib/super-admin-api';

interface BillingOverviewResponse {
  gatewayConfig?: {
    liveBillingEnabled: boolean;
    gatewayMode: 'SANDBOX' | 'LIVE';
    checkoutFlow: 'RAZORPAY_CHECKOUT' | 'SIMULATED_SANDBOX';
    maskedKeyId: string;
    hasWebhookSecret: boolean;
  };
  kpis: {
    grossCapturedInr: number;
    totalRefundedInr: number;
    netCommercialRevenueInr: number;
    capturedTransactions: number;
    failedTransactions: number;
    pendingTransactions: number;
    previewSubscriptionsExcludedFromRevenue: number;
    activeGatewaySubscriptions: number;
    adminGrantedSubscriptions: number;
  };
  transactions: Array<{
    id: string;
    planCode: string;
    gateway: string;
    gatewayMode: string;
    gatewayOrderId: string;
    gatewayPaymentId?: string | null;
    amountInr: number;
    status: 'PENDING' | 'CAPTURED' | 'FAILED' | 'REFUNDED';
    invoiceNumber?: string | null;
    failureReason?: string | null;
    refundAmountInr?: number | null;
    refundReason?: string | null;
    createdAt: string;
    user: { id: string; fullName: string; email: string };
  }>;
  webhookEvents: Array<{
    id: string;
    eventId: string;
    eventType: string;
    signatureValid: boolean;
    status: string;
    errorMessage?: string | null;
    processedAt: string;
  }>;
}

export default function SuperAdminBillingPage() {
  const [data, setData] = useState<BillingOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingFlag, setTogglingFlag] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<BillingOverviewResponse>('/super-admin/billing/overview');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleToggleLiveBilling = async () => {
    if (!data?.gatewayConfig) return;
    setTogglingFlag(true);
    setError(null);
    setMessage(null);
    const nextValue = !data.gatewayConfig.liveBillingEnabled;
    try {
      await superAdminApi.updateGeneralSettings({
        [BILLING_FEATURE_FLAG_KEYS.LIVE_BILLING]: nextValue,
      });
      setMessage(
        nextValue
          ? 'Razorpay checkout enabled (v2.liveBilling = true).'
          : 'Razorpay checkout disabled; reverted to MVP Preview Mode.',
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle billing mode');
    } finally {
      setTogglingFlag(false);
    }
  };

  const handleRefund = async (txId: string, amountInr: number) => {
    const reason = window.prompt('Enter refund reason (required for audit log):');
    if (!reason || reason.trim().length < 3) return;
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/super-admin/billing/transactions/${txId}/refund`, {
        method: 'POST',
        body: JSON.stringify({ refundAmountInr: amountInr, reason: reason.trim() }),
      });
      setMessage(`Refund of INR ${amountInr} processed and recorded cleanly.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process refund');
    }
  };

  return (
    <SuperAdminShell
      title="Billing & Commercial Ledger"
      subtitle="Verified Razorpay gateway transactions, refunds, webhooks, and explicit exclusion of MVP Preview upgrades."
      breadcrumbs={[{ label: 'Billing & Revenue' }]}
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

      {loading || !data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
          Loading commercial billing ledger...
        </div>
      ) : (
        <div className="space-y-6">
          {data.gatewayConfig && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    Razorpay Gateway Status
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      data.gatewayConfig.liveBillingEnabled
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {data.gatewayConfig.liveBillingEnabled
                      ? 'Checkout Active'
                      : 'MVP Preview Only'}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {data.gatewayConfig.checkoutFlow} ({data.gatewayConfig.gatewayMode})
                  </span>
                </div>
                <p className="text-slate-600">
                  Key: <span className="font-mono">{data.gatewayConfig.maskedKeyId}</span> • Webhook
                  Secret:{' '}
                  <strong>
                    {data.gatewayConfig.hasWebhookSecret ? 'Configured' : 'Using sandbox fallback'}
                  </strong>{' '}
                  • Endpoint: <span className="font-mono">/api/v1/webhooks/razorpay</span>
                </p>
              </div>
              <button
                type="button"
                disabled={togglingFlag}
                onClick={() => void handleToggleLiveBilling()}
                className="rounded-lg border border-slate-300 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {togglingFlag
                  ? 'Updating...'
                  : data.gatewayConfig.liveBillingEnabled
                    ? 'Switch to MVP Preview'
                    : 'Enable Razorpay Checkout'}
              </button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase text-slate-500">
                Net Commercial Revenue
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                INR {data.kpis.netCommercialRevenueInr.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Gross: INR {data.kpis.grossCapturedInr.toLocaleString('en-IN')} • Refunds: INR{' '}
                {data.kpis.totalRefundedInr.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase text-slate-500">
                Gateway Transactions
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {data.kpis.capturedTransactions} Captured
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Pending: {data.kpis.pendingTransactions} • Failed: {data.kpis.failedTransactions}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase text-slate-500">
                Paid Gateway Subscriptions
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {data.kpis.activeGatewaySubscriptions}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Admin Grants: {data.kpis.adminGrantedSubscriptions}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase text-amber-800">
                MVP Preview (Non-Revenue)
              </div>
              <div className="mt-1 text-2xl font-bold text-amber-950">
                {data.kpis.previewSubscriptionsExcludedFromRevenue}
              </div>
              <div className="mt-1 text-[11px] text-amber-700">
                Strictly excluded from revenue metrics
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">
              Payment Transactions &amp; Refunds
            </div>
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Invoice / Order</th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Plan</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                      No gateway payment transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-slate-900">
                          {tx.invoiceNumber || 'Pending Invoice'}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {tx.gatewayOrderId} ({tx.gatewayMode})
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-900">{tx.user.fullName}</div>
                        <div className="text-[11px] text-slate-500">{tx.user.email}</div>
                      </td>
                      <td className="px-3 py-2 font-medium">{tx.planCode}</td>
                      <td className="px-3 py-2 font-semibold">
                        INR {tx.amountInr.toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            tx.status === 'CAPTURED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tx.status === 'REFUNDED'
                                ? 'bg-amber-100 text-amber-800'
                                : tx.status === 'FAILED'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {tx.status === 'CAPTURED' && (
                          <button
                            type="button"
                            onClick={() => void handleRefund(tx.id, tx.amountInr)}
                            className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                          >
                            Issue Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white text-xs shadow-sm">
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">
              Webhook Verification &amp; Replay Log
            </div>
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Event ID</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">HMAC Valid</th>
                  <th className="px-3 py-2">Result</th>
                  <th className="px-3 py-2">Processed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.webhookEvents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                      No webhooks received yet.
                    </td>
                  </tr>
                ) : (
                  data.webhookEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-3 py-2 font-mono text-[11px]">{ev.eventId}</td>
                      <td className="px-3 py-2">{ev.eventType}</td>
                      <td className="px-3 py-2">
                        {ev.signatureValid ? 'Verified' : 'Rejected'}
                      </td>
                      <td className="px-3 py-2">
                        {ev.status}
                        {ev.errorMessage ? ` — ${ev.errorMessage}` : ''}
                      </td>
                      <td className="px-3 py-2 text-slate-500">
                        {new Date(ev.processedAt).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </SuperAdminShell>
  );
}
