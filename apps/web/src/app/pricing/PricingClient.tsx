'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  PRICING_ADDONS_SEED,
  VERSIONED_PRICING_PLANS,
  type PricingAddonSeed,
  type VersionedPricingPlanSeed,
} from '@utsavly/shared';
import {
  Check,
  ChevronDown,
  Minus,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import {
  RazorpayCheckoutModal,
  type CheckoutTargetItem,
} from '@/components/pricing/RazorpayCheckoutModal';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

interface CatalogV2Response {
  currency: string;
  paymentsEnabled: boolean;
  razorpayConfigured: boolean;
  sandboxMode?: boolean;
  environment: 'test' | 'live';
  gst: {
    enabled: boolean;
    inclusive: boolean;
    ratePercent: number;
  };
  mainPlans: VersionedPricingPlanSeed[];
  eventPass: VersionedPricingPlanSeed | null;
  addons: PricingAddonSeed[];
}

const DEFAULT_MAIN_PLANS = VERSIONED_PRICING_PLANS.filter(
  (p) => p.isPublic && p.basePlanCode !== 'SINGLE_EVENT_PASS',
);
const DEFAULT_EVENT_PASS =
  VERSIONED_PRICING_PLANS.find((p) => p.basePlanCode === 'SINGLE_EVENT_PASS') || null;

const FAQ_ITEMS = [
  {
    q: 'Is this a recurring subscription?',
    a: 'No. Single Event Pass (₹499) and Premium – Celebration (₹1,499) are one-time payments with zero automatic renewals. Professional – Planner (₹4,999/year) also uses manual annual renewal.',
  },
  {
    q: 'What happens after my plan expires?',
    a: 'Your events, published invitations, guest lists, photos, and RSVP responses are never deleted. You revert to Free plan limits for creating new resources until you renew or upgrade.',
  },
  {
    q: 'Can I upgrade my plan later?',
    a: 'Yes. You can move from Free to Single Event Pass, Premium, or Professional at any time without losing any invitations, households, collaborators, or RSVPs.',
  },
  {
    q: 'Will my existing invitation stop working?',
    a: 'No. Existing wedding invitations and Save the Date links remain accessible and safe even when upgrading or after plan expiry.',
  },
  {
    q: 'Can I get a refund?',
    a: 'Authorised refunds can be requested through support. Approved refunds are processed back to your original payment method via Razorpay with a complete audit record.',
  },
  {
    q: 'Which payment methods are supported?',
    a: 'UPI (GPay, PhonePe, Paytm, BHIM), Credit & Debit Cards, Net Banking, and supported wallets through Razorpay Standard Checkout.',
  },
  {
    q: 'Can I renew manually?',
    a: 'Yes. You can renew your plan anytime from your Billing & Subscription dashboard with no hidden auto-debit mandates.',
  },
  {
    q: 'Will my existing data be retained?',
    a: 'Yes. All invitations, Save the Date cards, guest households, collaborator access, and RSVP records remain preserved across every plan change.',
  },
];

const COMPARISON_ROWS: Array<{
  label: string;
  values: [string | boolean, string | boolean, string | boolean, string | boolean];
}> = [
  { label: 'Active Events', values: ['1', '1', 'Up to 5', 'Up to 25'] },
  { label: 'Households per Event', values: ['30', '100', '500', '2,500'] },
  { label: 'Collaborators', values: ['1', '2', '5', '15'] },
  { label: 'Photo Storage', values: ['50 MB', '500 MB', '2 GB', '10 GB'] },
  { label: 'Validity', values: ['Forever', '90 days', '12 months', '365 days'] },
  { label: 'Billing Type', values: ['Free', 'One-time', 'One-time', 'Annual (manual)'] },
  { label: 'Premium Templates', values: [false, true, true, true] },
  { label: 'Save the Date + Invitation', values: [true, true, true, true] },
  { label: 'Custom Invitation URL', values: [false, true, true, true] },
  { label: 'Excel / CSV Exports', values: [false, true, true, true] },
  { label: 'Advanced Analytics', values: [false, false, true, true] },
  { label: 'Custom Branding Options', values: [false, false, false, true] },
  { label: 'Priority Support', values: [false, false, true, true] },
];

function formatPrice(inr: number): string {
  return inr === 0 ? '₹0' : `₹${inr.toLocaleString('en-IN')}`;
}

export function PricingClient() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [mainPlans, setMainPlans] = useState<VersionedPricingPlanSeed[]>(DEFAULT_MAIN_PLANS);
  const [eventPass, setEventPass] = useState<VersionedPricingPlanSeed | null>(DEFAULT_EVENT_PASS);
  const [addons, setAddons] = useState<PricingAddonSeed[]>(PRICING_ADDONS_SEED);
  const [gst, setGst] = useState({ enabled: false, inclusive: true, ratePercent: 18 });
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [environment, setEnvironment] = useState<'test' | 'live'>('test');
  const [checkoutItem, setCheckoutItem] = useState<CheckoutTargetItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiFetch<CatalogV2Response>('/payments/catalog', { skipAuth: true })
      .then((data) => {
        if (data.mainPlans?.length) setMainPlans(data.mainPlans);
        if (data.eventPass) setEventPass(data.eventPass);
        if (data.addons?.length) setAddons(data.addons);
        if (data.gst) setGst(data.gst);
        setPaymentsEnabled(Boolean(data.paymentsEnabled));
        setSandboxMode(Boolean(data.sandboxMode));
        setEnvironment(data.environment || 'test');
      })
      .catch(() => {
        // Fallback to shared catalog defaults
      });
  }, []);

  const handleSelectPlan = (plan: VersionedPricingPlanSeed) => {
    if (plan.priceInr <= 0 || plan.billingType === 'FREE') {
      router.push(user ? '/dashboard' : '/register');
      return;
    }
    if (!user) {
      router.push('/register');
      return;
    }
    setCheckoutItem({
      itemType: 'PLAN',
      code: plan.code,
      displayName: plan.displayName,
      subtitle: plan.subtitle,
      priceInr: plan.priceInr,
      billingLabel: plan.billingLabel,
    });
  };

  const handleSelectAddon = (addon: PricingAddonSeed) => {
    if (!user) {
      router.push('/register');
      return;
    }
    setCheckoutItem({
      itemType: 'ADDON',
      code: addon.code,
      displayName: addon.displayName,
      priceInr: addon.priceInr,
      billingLabel: 'One-time add-on',
    });
  };

  return (
    <div className="min-h-screen bg-ivory-50 text-ink-900">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {/* SECTION 1 – HERO */}
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="gold">Simple, Transparent Pricing</Badge>
          <h1 className="mt-4 font-serif text-4xl font-bold text-maroon-900 sm:text-5xl">
            Celebrate More. Manage Everything in One Place.
          </h1>
          <p className="mt-4 text-base text-ink-700">
            Choose the right Utsavly experience for your celebration. Pay once for your wedding or
            go annual for planner agencies — zero guest fees, zero forced auto-renewals.
          </p>
          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-gold-300/80 bg-white px-4 py-1.5 text-xs text-ink-700 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>
              Secure Razorpay Checkout (UPI, Cards, Net Banking)
              {paymentsEnabled && environment === 'test' ? ' • Test Mode Active' : ''}
            </span>
          </div>
        </div>

        {/* SECTION 2 – THREE CORE PRICING CARDS (Free | Premium | Professional) */}
        <section
          aria-label="Core Pricing Plans"
          className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {mainPlans.map((plan) => {
            const isRecommended = plan.isRecommended;
            return (
              <Card
                key={plan.code}
                data-testid={`plan-card-${plan.basePlanCode}`}
                className={`relative flex min-w-0 flex-col justify-between p-6 sm:p-7 ${
                  isRecommended
                    ? 'border-2 border-gold-500 bg-white shadow-xl ring-2 ring-gold-200/80'
                    : 'border border-ivory-300 bg-white/95'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-2xl font-bold text-maroon-900">
                      {plan.displayName}
                    </h2>
                    {isRecommended && (
                      <Badge variant="gold">
                        <Sparkles className="h-3 w-3" /> Best Value
                      </Badge>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-serif text-4xl font-bold text-maroon-900">
                        {formatPrice(plan.priceInr)}
                      </span>
                      <span className="text-sm font-medium text-ink-500">
                        {plan.billingType === 'ANNUAL'
                          ? '/year'
                          : plan.billingType === 'ONE_TIME'
                            ? 'one-time'
                            : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-maroon-700">
                      {plan.subtitle || plan.billingLabel}
                    </p>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-ink-600">{plan.description}</p>

                  <ul className="mt-6 space-y-2.5 border-t border-ivory-200 pt-5 text-sm text-ink-800">
                    {(Array.isArray(plan.features) ? plan.features : []).map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  variant={isRecommended ? 'primary' : 'outline'}
                  className="mt-7 w-full"
                  onClick={() => handleSelectPlan(plan)}
                >
                  {plan.ctaLabel}
                </Button>
              </Card>
            );
          })}
        </section>

        {/* SEPARATE SINGLE EVENT PASS CARD */}
        {eventPass && (
          <section aria-label="Single Event Pass" className="mx-auto mt-10 max-w-5xl">
            <Card
              data-testid="plan-card-SINGLE_EVENT_PASS"
              className="border border-maroon-200 bg-gradient-to-br from-ivory-50 via-white to-gold-50/50 p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
                <div>
                  <Badge variant="maroon">
                    <Ticket className="h-3.5 w-3.5" />
                    One-Time Event Pass • No Recurring Charges
                  </Badge>
                  <div className="mt-3 flex flex-wrap items-baseline gap-3">
                    <h2 className="font-serif text-3xl font-bold text-maroon-900">
                      {eventPass.displayName}
                    </h2>
                    <span className="font-serif text-3xl font-bold text-maroon-800">
                      {formatPrice(eventPass.priceInr)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-gold-700">
                    {eventPass.subtitle || '90-day validity after activation'}
                  </p>
                  <p className="mt-2 text-sm text-ink-600">{eventPass.description}</p>
                  <Button
                    className="mt-5"
                    onClick={() => handleSelectPlan(eventPass)}
                  >
                    {eventPass.ctaLabel}
                  </Button>
                </div>

                <div className="rounded-2xl border border-ivory-200 bg-white/95 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                    Included with Event Pass
                  </p>
                  <ul className="mt-3 grid gap-2 text-sm text-ink-800 sm:grid-cols-2 md:grid-cols-1">
                    {(Array.isArray(eventPass.features) ? eventPass.features : []).map((feat) => (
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
        )}

        {/* GST / TAX DISCLOSURE */}
        <p className="mx-auto mt-6 max-w-3xl text-center text-xs text-ink-500">
          {gst.enabled
            ? gst.inclusive
              ? `All prices are displayed in INR and are inclusive of ${gst.ratePercent}% GST. Taxable value and GST amount are itemised on your invoice.`
              : `All prices are in INR excluding ${gst.ratePercent}% GST. Applicable tax is calculated and shown before checkout.`
            : 'All prices are in INR. Applicable tax treatment is recorded and itemised cleanly on your order invoice.'}
        </p>

        {/* SECTION 3 – FEATURE COMPARISON TABLE */}
        <section className="mt-16" aria-label="Feature Comparison">
          <div className="text-center">
            <h2 className="font-serif text-3xl font-semibold text-maroon-900">
              Compare Plans Side by Side
            </h2>
            <p className="mt-2 text-sm text-ink-600">
              Clear limits and validity so you know exactly what is included before you pay.
            </p>
          </div>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-ivory-300 bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-ivory-200 bg-ivory-100/70 text-xs uppercase tracking-wider text-maroon-900">
                <tr>
                  <th className="px-5 py-4 font-semibold">Feature</th>
                  <th className="px-4 py-4 text-center font-semibold">Free (₹0)</th>
                  <th className="px-4 py-4 text-center font-semibold">Event Pass (₹499)</th>
                  <th className="px-4 py-4 text-center font-semibold text-maroon-800">
                    Premium (₹1,499)
                  </th>
                  <th className="px-4 py-4 text-center font-semibold">Professional (₹4,999/yr)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-ivory-50/70">
                    <td className="px-5 py-3.5 font-medium text-ink-800">{row.label}</td>
                    {row.values.map((val, idx) => (
                      <td key={idx} className="px-4 py-3.5 text-center text-ink-700">
                        {typeof val === 'boolean' ? (
                          val ? (
                            <Check className="mx-auto h-4 w-4 text-emerald-700" />
                          ) : (
                            <Minus className="mx-auto h-4 w-4 text-ink-300" />
                          )
                        ) : (
                          <span className={idx === 2 ? 'font-semibold text-maroon-900' : ''}>
                            {val}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 4 – OPTIONAL PAID ADD-ONS */}
        <section className="mt-16" aria-label="Optional Paid Add-ons">
          <div className="text-center">
            <h2 className="font-serif text-3xl font-semibold text-maroon-900">
              Optional Add-ons
            </h2>
            <p className="mt-2 text-sm text-ink-600">
              Expand capacity anytime without switching your base plan. Core RSVP is always included.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {addons.map((addon) => (
              <Card key={addon.code} className="flex flex-col justify-between bg-white p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold text-maroon-900">
                      {addon.displayName}
                    </h3>
                    <span className="shrink-0 font-serif text-lg font-bold text-maroon-800">
                      {formatPrice(addon.priceInr)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                    {addon.description}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full"
                  onClick={() => handleSelectAddon(addon)}
                >
                  Add for {formatPrice(addon.priceInr)}
                </Button>
              </Card>
            ))}
          </div>
        </section>

        {/* SECTION 5 – FAQ */}
        <section className="mx-auto mt-16 max-w-3xl" aria-label="Pricing FAQ">
          <h2 className="text-center font-serif text-3xl font-semibold text-maroon-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 divide-y divide-ivory-200 rounded-2xl border border-ivory-300 bg-white">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-maroon-900 hover:bg-ivory-50"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-ink-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-sm leading-relaxed text-ink-600">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
          {user && (
            <p className="mt-6 text-center text-xs text-ink-600">
              Already subscribed?{' '}
              <Link href="/dashboard/billing" className="font-semibold text-maroon-800 underline">
                Open your Billing &amp; Subscription dashboard
              </Link>
              .
            </p>
          )}
        </section>
      </main>

      <SiteFooter />

      <RazorpayCheckoutModal
        item={checkoutItem}
        gst={gst}
        paymentsEnabled={paymentsEnabled}
        sandboxMode={sandboxMode}
        userEmail={user?.email || ''}
        userName={user?.fullName || ''}
        onClose={() => setCheckoutItem(null)}
        onSuccess={() => {
          void refreshUser();
        }}
      />
    </div>
  );
}
