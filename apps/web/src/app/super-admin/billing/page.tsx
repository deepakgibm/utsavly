'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatInrFromPaise } from '@utsavly/shared';
import { CreditCard, RefreshCw, Search, ShieldCheck, Webhook } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui';
import { ApiError, apiFetch } from '@/lib/api';

interface AdminPlanRow {
  id: string;
  code: string;
  basePlanCode: string;
  version: number;
  displayName: string;
  priceInr: number;
  billingType: string;
  maxActiveEvents: number;
  maxHouseholdsPerEvent: number;
  maxCollaborators: number;
  maxMediaStorageMb: number;
  isGrandfathered: boolean;
  isPublic: boolean;
  isActive: boolean;
}

interface AdminAddonRow {
  id: string;
  code: string;
  displayName: string;
  priceInr: number;
  grantAmount: number;
  isActive: boolean;
}

interface AdminTransactionResponse {
  summary: {
    totalCapturedRevenuePaise: number;
    totalCapturedOrders: number;
    planDistribution: Array<{ planCode: string; count: number }>;
  };
  orders: Array<{
    id: string;
    orderNumber: string;
    razorpayOrderId: string | null;
    totalAmountPaise: number;
    status: string;
    createdAt: string;
    user: { id: string; email: string; fullName: string };
    plan?: { displayName: string; code: string } | null;
    addon?: { displayName: string; code: string } | null;
  }>;
  webhooks: Array<{
    id: string;
    eventId: string;
    eventType: string;
    signatureValid: boolean;
    processingStatus: string;
    errorMessage: string | null;
    createdAt: string;
  }>;
}

export default function SuperAdminBillingPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editingPrice, setEditingPrice] = useState<Record<string, string>>({});

  const { data: pricing } = useQuery({
    queryKey: ['admin-pricing-v2'],
    queryFn: () =>
      apiFetch<{ plans: AdminPlanRow[]; addons: AdminAddonRow[] }>('/payments/admin/pricing'),
  });

  const { data: txData, refetch: refetchTx } = useQuery({
    queryKey: ['admin-transactions-v2', search],
    queryFn: () =>
      apiFetch<AdminTransactionResponse>(
        `/payments/admin/transactions${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`,
      ),
  });

  const savePlanPrice = async (plan: AdminPlanRow) => {
    const raw = editingPrice[plan.id];
    const priceInr = Number(raw);
    if (!Number.isFinite(priceInr) || priceInr < 0) return;
    setNotice(null);
    try {
      await apiFetch(`/payments/admin/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ priceInr: Math.round(priceInr) }),
      });
      setNotice({ type: 'ok', text: `Updated ${plan.displayName} price to ₹${Math.round(priceInr)}.` });
      await qc.invalidateQueries({ queryKey: ['admin-pricing-v2'] });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof ApiError ? err.message : 'Update failed' });
    }
  };

  const togglePlanActive = async (plan: AdminPlanRow) => {
    setNotice(null);
    try {
      await apiFetch(`/payments/admin/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !plan.isActive }),
      });
      await qc.invalidateQueries({ queryKey: ['admin-pricing-v2'] });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof ApiError ? err.message : 'Update failed' });
    }
  };

  const saveAddonPrice = async (addon: AdminAddonRow) => {
    const raw = editingPrice[addon.id];
    const priceInr = Number(raw);
    if (!Number.isFinite(priceInr) || priceInr < 1) return;
    setNotice(null);
    try {
      await apiFetch(`/payments/admin/addons/${addon.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ priceInr: Math.round(priceInr) }),
      });
      setNotice({ type: 'ok', text: `Updated ${addon.displayName} to ₹${Math.round(priceInr)}.` });
      await qc.invalidateQueries({ queryKey: ['admin-pricing-v2'] });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof ApiError ? err.message : 'Update failed' });
    }
  };

  const refundOrder = async (orderId: string, orderNumber: string) => {
    setNotice(null);
    try {
      await apiFetch('/payments/refund', {
        method: 'POST',
        body: JSON.stringify({
          orderId,
          reason: `Admin authorised refund for ${orderNumber}`,
          suspendSubscription: true,
        }),
      });
      setNotice({ type: 'ok', text: `Refund recorded for ${orderNumber}.` });
      await refetchTx();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof ApiError ? err.message : 'Refund failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Super Admin · Monetisation
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            Pricing, Payments &amp; Razorpay Logs
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetchTx()}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Revenue Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-ink-500">Captured Revenue</p>
          <p className="mt-1 font-serif text-3xl font-bold text-maroon-900">
            {formatInrFromPaise(txData?.summary.totalCapturedRevenuePaise || 0)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-ink-500">Captured Orders</p>
          <p className="mt-1 font-serif text-3xl font-bold text-maroon-900">
            {txData?.summary.totalCapturedOrders || 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-ink-500">Plan Distribution</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(txData?.summary.planDistribution || []).map((row) => (
              <Badge key={row.planCode} variant="default">
                {row.planCode}: {row.count}
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      {/* Pricing Plans Configuration */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-maroon-700" />
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Versioned Pricing Plans
          </h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-ivory-200 text-ink-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Plan</th>
                <th className="py-2 pr-3 font-semibold">Limits</th>
                <th className="py-2 pr-3 font-semibold">Price (INR)</th>
                <th className="py-2 pr-3 font-semibold">Flags</th>
                <th className="py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-100">
              {(pricing?.plans || []).map((plan) => (
                <tr key={plan.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-maroon-900">{plan.displayName}</p>
                    <p className="font-mono text-[10px] text-ink-500">
                      {plan.code} • v{plan.version} • {plan.billingType}
                    </p>
                  </td>
                  <td className="py-3 pr-3 text-ink-600">
                    {plan.maxActiveEvents} ev · {plan.maxHouseholdsPerEvent} HH · {plan.maxCollaborators} col · {plan.maxMediaStorageMb} MB
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        defaultValue={plan.priceInr}
                        onChange={(e) =>
                          setEditingPrice((prev) => ({ ...prev, [plan.id]: e.target.value }))
                        }
                        className="h-8 w-24 rounded-lg border border-ivory-300 px-2 text-xs"
                      />
                      <Button variant="outline" size="sm" onClick={() => savePlanPrice(plan)}>
                        Save
                      </Button>
                    </div>
                  </td>
                  <td className="py-3 pr-3 space-x-1">
                    {plan.isGrandfathered && <Badge variant="warning">Grandfathered</Badge>}
                    {plan.isPublic && <Badge variant="gold">Public</Badge>}
                    <Badge variant={plan.isActive ? 'success' : 'danger'}>
                      {plan.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                  </td>
                  <td className="py-3">
                    <Button variant="outline" size="sm" onClick={() => togglePlanActive(plan)}>
                      {plan.isActive ? 'Disable' : 'Enable'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add-ons Configuration */}
      <Card className="p-6">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">Configurable Add-ons</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(pricing?.addons || []).map((addon) => (
            <div
              key={addon.id}
              className="flex flex-col justify-between rounded-xl border border-ivory-200 bg-ivory-50/70 p-4 text-xs"
            >
              <div>
                <p className="font-semibold text-maroon-900">{addon.displayName}</p>
                <p className="font-mono text-[10px] text-ink-500">{addon.code}</p>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  defaultValue={addon.priceInr}
                  onChange={(e) =>
                    setEditingPrice((prev) => ({ ...prev, [addon.id]: e.target.value }))
                  }
                  className="h-8 w-24 rounded-lg border border-ivory-300 bg-white px-2 text-xs"
                />
                <Button variant="outline" size="sm" onClick={() => saveAddonPrice(addon)}>
                  Update ₹
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Transactions */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-maroon-700" />
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">Transactions</h2>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              placeholder="Search order, email, or Razorpay ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-ivory-200 text-ink-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Order</th>
                <th className="py-2 pr-3 font-semibold">Customer</th>
                <th className="py-2 pr-3 font-semibold">Item</th>
                <th className="py-2 pr-3 font-semibold">Amount</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-100">
              {(txData?.orders || []).map((order) => (
                <tr key={order.id}>
                  <td className="py-2.5 pr-3 font-mono text-[11px]">{order.orderNumber}</td>
                  <td className="py-2.5 pr-3">{order.user.email}</td>
                  <td className="py-2.5 pr-3">
                    {order.plan?.displayName || order.addon?.displayName || '-'}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">
                    {formatInrFromPaise(order.totalAmountPaise)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge
                      variant={
                        order.status === 'CAPTURED'
                          ? 'success'
                          : order.status === 'FAILED' || order.status === 'REFUNDED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {order.status}
                    </Badge>
                  </td>
                  <td className="py-2.5">
                    {order.status === 'CAPTURED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refundOrder(order.id, order.orderNumber)}
                      >
                        Refund
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {(!txData?.orders || txData.orders.length === 0) && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-ink-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Webhook Events */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Webhook className="h-5 w-5 text-maroon-700" />
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Webhook Event Log
          </h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-ivory-200 text-ink-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Event ID</th>
                <th className="py-2 pr-3 font-semibold">Type</th>
                <th className="py-2 pr-3 font-semibold">Signature</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-100">
              {(txData?.webhooks || []).map((wh) => (
                <tr key={wh.id}>
                  <td className="py-2 pr-3 font-mono text-[11px]">{wh.eventId}</td>
                  <td className="py-2 pr-3">{wh.eventType}</td>
                  <td className="py-2 pr-3">{wh.signatureValid ? 'Valid' : 'Invalid'}</td>
                  <td className="py-2 pr-3">
                    <Badge
                      variant={
                        wh.processingStatus === 'PROCESSED'
                          ? 'success'
                          : wh.processingStatus === 'FAILED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {wh.processingStatus}
                    </Badge>
                  </td>
                  <td className="py-2 text-ink-500">
                    {new Date(wh.createdAt).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
              {(!txData?.webhooks || txData.webhooks.length === 0) && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-ink-500">
                    No webhook events received yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
