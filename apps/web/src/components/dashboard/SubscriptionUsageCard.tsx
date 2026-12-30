'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Crown,
  HardDrive,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import type { SubscriptionPlanCode, SubscriptionPlanDefinition } from '@utsavly/shared';
import { Badge, Button, Card } from '@/components/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  CheckoutOrderPayload,
  InvoiceReceiptData,
  InvoiceReceiptModal,
  RazorpayCheckoutModal,
} from './RazorpayCheckoutModal';

export interface UserSubscriptionSummary {
  mvpPreviewMode: boolean;
  liveBillingEnabled?: boolean;
  gatewayMode?: string;
  checkoutFlow?: string;
  upgradeSource?: 'PREVIEW' | 'GATEWAY' | 'ADMIN_GRANT';
  isGrandfathered?: boolean;
  planCode: SubscriptionPlanCode;
  effectivePlanCode: SubscriptionPlanCode;
  tier: string;
  recordedPlan: SubscriptionPlanDefinition;
  effectivePlan: SubscriptionPlanDefinition;
  status: 'ACTIVE' | 'EXPIRED';
  isExpired: boolean;
  isReadOnlyOverLimit: boolean;
  activatedAt: string | null;
  expiresAt: string | null;
  autoRenew: boolean;
  usage: {
    activeEvents: number;
    totalHouseholds: number;
    maxHouseholdsInEvent: number;
    maxCollaboratorsInEvent: number;
    storageUsedBytes: number;
    storageUsedMb: number;
  };
  limits: {
    displayName: string;
    maxActiveEvents: number;
    maxHouseholdsPerEvent: number;
    maxCollaborators: number;
    maxMediaStorageMb: number;
    allowPremiumThemes: boolean;
    allowCustomSlug: boolean;
    allowAdvancedReports: boolean;
  };
  allowedUpgrades: SubscriptionPlanDefinition[];
  mvpPreviewNotice?: string;
  transactions?: Array<{
    id: string;
    planCode: string;
    gatewayOrderId: string;
    gatewayPaymentId?: string | null;
    amountInr: number;
    status: string;
    invoiceNumber?: string | null;
    createdAt: string;
  }>;
}

function formatDate(iso: string | null): string {
  if (!iso) return 'No expiry (Forever Free)';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function SubscriptionUsageCard() {
  const { refreshUser } = useAuth();
  const [summary, setSummary] = useState<UserSubscriptionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgradingCode, setUpgradingCode] = useState<SubscriptionPlanCode | null>(null);
  const [checkoutOrder, setCheckoutOrder] = useState<CheckoutOrderPayload | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceReceiptData | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const loadSummary = useCallback(async () => {
    try {
      const data = await apiFetch<UserSubscriptionSummary>('/subscriptions/me');
      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handlePreviewUpgrade = async (targetPlanCode: SubscriptionPlanCode) => {
    setUpgradingCode(targetPlanCode);
    setFeedback(null);
    try {
      if (summary?.liveBillingEnabled && targetPlanCode !== 'FREE') {
        const order = await apiFetch<CheckoutOrderPayload>('/subscriptions/checkout', {
          method: 'POST',
          body: JSON.stringify({ targetPlanCode }),
        });
        setCheckoutOrder(order);
        return;
      }

      const updated = await apiFetch<UserSubscriptionSummary>('/subscriptions/upgrade', {
        method: 'POST',
        body: JSON.stringify({ targetPlanCode }),
      });
      setSummary(updated);
      await refreshUser();
      setFeedback({
        type: 'success',
        message:
          updated.mvpPreviewNotice ||
          `${updated.recordedPlan.displayName} activated in MVP Preview Mode (no charge).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Unable to switch plan right now.',
      });
    } finally {
      setUpgradingCode(null);
    }
  };

  const handleCancelAutoRenew = async () => {
    setFeedback(null);
    try {
      const updated = await apiFetch<UserSubscriptionSummary>('/subscriptions/cancel', {
        method: 'POST',
      });
      setSummary(updated);
      setFeedback({
        type: 'success',
        message: 'Auto-renew disabled. Your current plan remains active until expiry.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Unable to update auto-renew.',
      });
    }
  };

  const handleOpenInvoice = async (txId: string) => {
    try {
      const inv = await apiFetch<InvoiceReceiptData>(`/subscriptions/invoices/${txId}`);
      setActiveInvoice(inv);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Unable to load receipt.',
      });
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="h-32 animate-pulse rounded-xl bg-ivory-100" />
      </Card>
    );
  }

  if (!summary) {
    return null;
  }

  const storagePercent = Math.min(
    100,
    Math.round((summary.usage.storageUsedMb / Math.max(1, summary.limits.maxMediaStorageMb)) * 100),
  );
  const eventsPercent = Math.min(
    100,
    Math.round((summary.usage.activeEvents / Math.max(1, summary.limits.maxActiveEvents)) * 100),
  );

  return (
    <Card className="p-6" data-testid="subscription-usage-card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Crown className="h-5 w-5 text-maroon-700" />
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Subscription &amp; Plan Usage
            </h2>
            <Badge variant={summary.isExpired ? 'warning' : 'success'}>
              {summary.isExpired ? 'Expired • Free Limits Active' : 'Active'}
            </Badge>
            <Badge variant="gold">
              {summary.isGrandfathered
                ? 'Legacy Grandfathered'
                : summary.upgradeSource === 'GATEWAY'
                  ? 'Verified Purchase'
                  : summary.upgradeSource === 'ADMIN_GRANT'
                    ? 'Admin Grant'
                    : 'MVP Preview'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-600">
            Current plan:{' '}
            <strong className="text-maroon-900">{summary.recordedPlan.displayName}</strong> (
            {summary.recordedPlan.priceDisplay} • {summary.recordedPlan.billingLabel})
          </p>
        </div>

        <Link
          href="/pricing"
          className="inline-flex items-center gap-1 text-sm font-medium text-maroon-800 hover:underline"
        >
          Compare All Plans <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {summary.isExpired && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">
              Your {summary.recordedPlan.displayName} validity ended on {formatDate(summary.expiresAt)}.
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Your account now uses Free plan allowances (up to {summary.limits.maxActiveEvents} active
              events, {summary.limits.maxHouseholdsPerEvent} households/event,{' '}
              {summary.limits.maxMediaStorageMb} MB storage). All existing events, guests, photos, and
              RSVPs are safely preserved.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Active Events</span>
            <Sparkles className="h-4 w-4 text-maroon-700" />
          </div>
          <p className="mt-1.5 text-xl font-semibold text-maroon-900">
            {summary.usage.activeEvents}{' '}
            <span className="text-sm font-normal text-ink-500">/ {summary.limits.maxActiveEvents}</span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
            <div className="h-full rounded-full bg-maroon-700" style={{ width: `${eventsPercent}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Households / Event</span>
            <Users className="h-4 w-4 text-maroon-700" />
          </div>
          <p className="mt-1.5 text-xl font-semibold text-maroon-900">
            Up to {summary.limits.maxHouseholdsPerEvent.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Highest event: {summary.usage.maxHouseholdsInEvent} households • Up to{' '}
            {summary.limits.maxCollaborators}{' '}
            {summary.limits.maxCollaborators === 1 ? 'collaborator' : 'collaborators'}
          </p>
        </div>

        <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Photo Storage</span>
            <HardDrive className="h-4 w-4 text-maroon-700" />
          </div>
          <p className="mt-1.5 text-xl font-semibold text-maroon-900">
            {summary.usage.storageUsedMb} MB{' '}
            <span className="text-sm font-normal text-ink-500">
              / {summary.limits.maxMediaStorageMb.toLocaleString('en-IN')} MB
            </span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-200">
            <div className="h-full rounded-full bg-gold-600" style={{ width: `${storagePercent}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-4">
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Plan Validity</span>
            <CalendarClock className="h-4 w-4 text-maroon-700" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-maroon-900">
            {formatDate(summary.expiresAt)}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {summary.planCode === 'FREE'
              ? 'Always active • ₹0'
              : summary.planCode === 'SINGLE_EVENT_PASS'
                ? 'One-time 90-day pass'
                : summary.autoRenew
                  ? 'Annual billing • Auto-renew active'
                  : 'Annual billing • Auto-renew off'}
          </p>
        </div>
      </div>

      {summary.allowedUpgrades.length > 0 && (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-ivory-200 bg-ivory-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" />
            <div className="text-xs text-ink-700">
              <p className="font-semibold text-maroon-900">
                {summary.liveBillingEnabled
                  ? summary.isExpired
                    ? 'Renew or Upgrade Plan'
                    : 'Upgrade Plan via Razorpay'
                  : summary.isExpired
                    ? 'Renew or Upgrade (MVP Preview)'
                    : 'Upgrade Plan (MVP Preview)'}
              </p>
              <p className="mt-0.5 text-ink-500">
                {summary.liveBillingEnabled
                  ? `Razorpay ${summary.gatewayMode || 'SANDBOX'} billing active (tax-inclusive INR).`
                  : 'Test higher allowances or Single Event Pass instantly with zero payment collected.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.allowedUpgrades.map((plan) => (
              <Button
                key={plan.planCode}
                variant={plan.recommended ? 'primary' : 'outline'}
                size="sm"
                disabled={upgradingCode !== null}
                onClick={() => handlePreviewUpgrade(plan.planCode)}
              >
                {plan.isOneTimePass && <Ticket className="h-3.5 w-3.5" />}
                {upgradingCode === plan.planCode
                  ? 'Activating...'
                  : `${summary.isExpired && plan.planCode === summary.planCode ? 'Renew' : 'Switch to'} ${plan.displayName} (${plan.priceDisplay})`}
              </Button>
            ))}
          </div>
        </div>
      )}

      {summary.autoRenew && !summary.isExpired && summary.planCode !== 'FREE' && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-ivory-200 bg-ivory-50/70 px-4 py-2.5 text-xs">
          <span>Annual renewal is enabled for this subscription.</span>
          <Button type="button" size="sm" variant="outline" onClick={() => void handleCancelAutoRenew()}>
            Cancel Auto-Renew
          </Button>
        </div>
      )}

      {summary.transactions && summary.transactions.length > 0 && (
        <div className="mt-5 border-t border-ivory-200 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Payment History &amp; Receipts
          </h3>
          <div className="mt-2 space-y-1.5 text-xs">
            {summary.transactions.slice(0, 5).map((tx) => (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ivory-200 bg-ivory-50/50 px-3 py-2"
              >
                <span>
                  <strong>{tx.invoiceNumber || tx.gatewayOrderId}</strong> • {tx.planCode} • ₹
                  {tx.amountInr.toLocaleString('en-IN')} ({tx.status})
                </span>
                <button
                  type="button"
                  onClick={() => void handleOpenInvoice(tx.id)}
                  className="font-semibold text-maroon-800 hover:underline"
                >
                  View Receipt
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <RazorpayCheckoutModal
        order={checkoutOrder}
        onClose={() => setCheckoutOrder(null)}
        onCompleted={async (msg) => {
          setFeedback({ type: 'success', message: msg });
          await loadSummary();
          await refreshUser();
        }}
      />

      <InvoiceReceiptModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </Card>
  );
}
