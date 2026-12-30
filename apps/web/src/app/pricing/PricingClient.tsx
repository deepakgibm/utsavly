'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Info, Sparkles, Ticket } from 'lucide-react';
import {
  SUBSCRIPTION_PLAN_CATALOG,
  SubscriptionPlanCode,
  SubscriptionPlanDefinition,
} from '@utsavly/shared';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import {
  CheckoutOrderPayload,
  RazorpayCheckoutModal,
} from '@/components/dashboard/RazorpayCheckoutModal';
import { Badge, Button, Card } from '@/components/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

interface PublicPricingCatalogResponse {
  mvpPreviewMode: boolean;
  liveBillingEnabled?: boolean;
  gatewayMode?: string;
  checkoutFlow?: string;
  notice: string;
  currency: string;
  annualPlans: SubscriptionPlanDefinition[];
  eventPass: SubscriptionPlanDefinition;
  plans: SubscriptionPlanDefinition[];
}

interface UserSubStatus {
  liveBillingEnabled?: boolean;
  gatewayMode?: string;
  checkoutFlow?: string;
  planCode: SubscriptionPlanCode;
  status: 'ACTIVE' | 'EXPIRED';
  isExpired: boolean;
  allowedUpgrades: SubscriptionPlanDefinition[];
}

const DEFAULT_ANNUAL_PLANS: SubscriptionPlanDefinition[] = [
  SUBSCRIPTION_PLAN_CATALOG.FREE,
  SUBSCRIPTION_PLAN_CATALOG.PREMIUM_ANNUAL,
  SUBSCRIPTION_PLAN_CATALOG.PROFESSIONAL_ANNUAL,
];

const DEFAULT_EVENT_PASS: SubscriptionPlanDefinition = SUBSCRIPTION_PLAN_CATALOG.SINGLE_EVENT_PASS;

export function PricingClient() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [annualPlans, setAnnualPlans] = useState<SubscriptionPlanDefinition[]>(DEFAULT_ANNUAL_PLANS);
  const [eventPass, setEventPass] = useState<SubscriptionPlanDefinition>(DEFAULT_EVENT_PASS);
  const [mySub, setMySub] = useState<UserSubStatus | null>(null);
  const [liveBillingEnabled, setLiveBillingEnabled] = useState(false);
  const [gatewayMode, setGatewayMode] = useState('SANDBOX');
  const [checkoutOrder, setCheckoutOrder] = useState<CheckoutOrderPayload | null>(null);
  const [activatingPlan, setActivatingPlan] = useState<SubscriptionPlanCode | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    apiFetch<PublicPricingCatalogResponse>('/subscriptions/plans', { skipAuth: true })
      .then((data) => {
        if (data.annualPlans?.length) setAnnualPlans(data.annualPlans);
        if (data.eventPass) setEventPass(data.eventPass);
        setLiveBillingEnabled(Boolean(data.liveBillingEnabled));
        if (data.gatewayMode) setGatewayMode(data.gatewayMode);
      })
      .catch(() => {
        // Fallback to shared catalog defaults if API is momentarily unavailable
      });
  }, []);

  useEffect(() => {
    if (!user) {
      setMySub(null);
      return;
    }
    apiFetch<UserSubStatus>('/subscriptions/me')
      .then((data) => {
        setMySub(data);
        if (typeof data.liveBillingEnabled === 'boolean') {
          setLiveBillingEnabled(data.liveBillingEnabled);
        }
        if (data.gatewayMode) setGatewayMode(data.gatewayMode);
      })
      .catch(() => setMySub(null));
  }, [user]);

  const handlePlanSelect = async (plan: SubscriptionPlanDefinition) => {
    setFeedback(null);
    if (!user) {
      router.push('/register');
      return;
    }

    setActivatingPlan(plan.planCode);
    try {
      if (liveBillingEnabled && plan.priceInr > 0) {
        const order = await apiFetch<CheckoutOrderPayload>('/subscriptions/checkout', {
          method: 'POST',
          body: JSON.stringify({ targetPlanCode: plan.planCode }),
        });
        setCheckoutOrder(order);
        return;
      }

      const updated = await apiFetch<UserSubStatus & { mvpPreviewNotice?: string }>(
        '/subscriptions/upgrade',
        {
          method: 'POST',
          body: JSON.stringify({ targetPlanCode: plan.planCode }),
        },
      );
      setMySub(updated);
      await refreshUser();
      setFeedback({
        type: 'success',
        message:
          updated.mvpPreviewNotice ||
          `${plan.displayName} activated in MVP Preview Mode. No payment was collected.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'This plan switch is not available for your current subscription.',
      });
    } finally {
      setActivatingPlan(null);
    }
  };

  const renderPlanAction = (plan: SubscriptionPlanDefinition, isRecommended = false) => {
    if (!user) {
      return (
        <Link
          href="/register"
          className={`mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-semibold transition-colors ${
            isRecommended
              ? 'bg-maroon-800 text-ivory-50 hover:bg-maroon-700'
              : 'border border-ivory-300 bg-ivory-50 text-maroon-900 hover:bg-ivory-100'
          }`}
        >
          {plan.ctaLabel}
        </Link>
      );
    }

    const isCurrentActive = mySub && mySub.planCode === plan.planCode && !mySub.isExpired;
    const isAllowed = mySub
      ? mySub.allowedUpgrades.some((u) => u.planCode === plan.planCode)
      : false;

    if (isCurrentActive) {
      return (
        <Button variant="outline" className="mt-6 w-full" disabled>
          Current Active Plan
        </Button>
      );
    }

    if (!isAllowed) {
      return (
        <Link
          href="/dashboard"
          className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-ivory-300 bg-ivory-50 text-sm font-semibold text-maroon-900 hover:bg-ivory-100"
        >
          Manage in Dashboard
        </Link>
      );
    }

    return (
      <Button
        variant={isRecommended ? 'primary' : 'outline'}
        className="mt-6 w-full"
        disabled={activatingPlan !== null}
        onClick={() => handlePlanSelect(plan)}
      >
        {activatingPlan === plan.planCode
          ? liveBillingEnabled && plan.priceInr > 0
            ? 'Preparing Checkout...'
            : 'Activating Preview...'
          : plan.ctaLabel}
      </Button>
    );
  };

  return (
    <div className="min-h-screen bg-ivory-50 text-ink-900">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="gold">Simple, Transparent Pricing</Badge>
          <h1 className="mt-4 font-serif text-4xl font-bold text-maroon-900 sm:text-5xl">
            Plans built for every scale of celebration
          </h1>
          <p className="mt-4 text-base text-ink-700">
            Start free with ₹0 forever, choose an annual plan for multiple celebrations, or pick a
            one-time Single Event Pass with zero recurring commitments.
          </p>

          <div className="mx-auto mt-6 flex max-w-2xl items-start gap-2 rounded-2xl border border-gold-300 bg-white/90 px-4 py-2.5 text-left text-xs text-ink-700 shadow-sm sm:inline-flex sm:items-center sm:rounded-full sm:text-center">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700 sm:mt-0" />
            <span className="leading-relaxed">
              {liveBillingEnabled ? (
                <>
                  <strong>Razorpay Billing Active ({gatewayMode}):</strong> All paid prices are
                  tax-inclusive in INR with instant receipt generation after payment verification.
                </>
              ) : (
                <>
                  <strong>MVP Preview Mode:</strong> All new accounts start on Forever Free (₹0). Plan
                  upgrades are preview-only with no payment collection.
                </>
              )}
            </span>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-auto mt-8 flex max-w-3xl items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' && <CheckCircle2 className="h-5 w-5 shrink-0" />}
              <span>{feedback.message}</span>
            </div>
            {feedback.type === 'success' && (
              <Link href="/dashboard" className="font-semibold text-maroon-900 underline">
                Go to Dashboard
              </Link>
            )}
          </div>
        )}

        {/* Three Core Subscription Cards */}
        <section
          aria-label="Annual and Free Subscription Plans"
          className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {annualPlans.map((plan) => {
            const isRecommended = plan.recommended;
            return (
              <Card
                key={plan.planCode}
                data-testid={`plan-card-${plan.planCode}`}
                className={`flex min-w-0 flex-col justify-between p-5 sm:p-7 ${
                  isRecommended
                    ? 'border-2 border-gold-400 bg-white ring-2 ring-gold-100/70 sm:ring-4'
                    : 'bg-white/95'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-3xl font-bold text-maroon-900">
                      {plan.displayName}
                    </h2>
                    {isRecommended && (
                      <Badge variant="gold">
                        <Sparkles className="h-3 w-3" /> Recommended
                      </Badge>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-serif text-3xl font-bold text-maroon-900">
                        {plan.priceDisplay}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-maroon-700">
                      {plan.billingLabel}
                    </p>
                    {plan.equivalentMonthlyDisplay && (
                      <p className="mt-1 text-sm font-medium text-ink-700">
                        {plan.equivalentMonthlyDisplay}
                      </p>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-ink-600">{plan.description}</p>

                  <ul className="mt-6 space-y-3 border-t border-ivory-200 pt-5 text-sm text-ink-800">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {renderPlanAction(plan, isRecommended)}
              </Card>
            );
          })}
        </section>

        {/* Visually Distinct One-Time Event Pass Card */}
        <section aria-label="One-Time Event Pass" className="mx-auto mt-12 max-w-4xl">
          <Card
            data-testid="plan-card-SINGLE_EVENT_PASS"
            className="border border-maroon-200/80 bg-gradient-to-br from-ivory-50 via-white to-gold-50/40 p-5 sm:p-8"
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="maroon" className="max-w-full whitespace-normal text-left">
                    <Ticket className="h-3.5 w-3.5 shrink-0" />
                    <span>{eventPass.billingLabel}</span>
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-serif text-2xl font-bold text-maroon-900 sm:text-3xl">
                    {eventPass.displayName}
                  </h2>
                  <span className="font-serif text-2xl font-bold text-maroon-800 sm:text-3xl">
                    – {eventPass.priceDisplay}
                  </span>
                </div>

                <p className="mt-1.5 text-sm font-medium text-maroon-700">
                  {eventPass.equivalentMonthlyDisplay || 'Valid for 90 days from activation'}
                </p>
                <p className="mt-2 text-sm text-ink-600">{eventPass.description}</p>

                <div className="max-w-xs">{renderPlanAction(eventPass, false)}</div>
              </div>

              <div className="rounded-2xl border border-ivory-200 bg-white/90 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                  What&apos;s Included
                </p>
                <ul className="mt-3 space-y-2.5 text-sm text-ink-800">
                  {eventPass.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <SiteFooter />

      <RazorpayCheckoutModal
        order={checkoutOrder}
        onClose={() => setCheckoutOrder(null)}
        onCompleted={async (msg) => {
          setFeedback({ type: 'success', message: msg });
          const refreshed = await apiFetch<UserSubStatus>('/subscriptions/me').catch(() => null);
          if (refreshed) setMySub(refreshed);
          await refreshUser();
        }}
      />
    </div>
  );
}
