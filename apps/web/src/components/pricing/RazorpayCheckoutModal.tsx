'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  calculatePriceBreakdown,
  formatInrFromPaise,
} from '@utsavly/shared';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge, Button, Input } from '@/components/ui';
import { ApiError, apiFetch } from '@/lib/api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, any>) => void) => void;
    };
  }
}

export interface CheckoutTargetItem {
  itemType: 'PLAN' | 'ADDON';
  code: string;
  displayName: string;
  subtitle?: string | null;
  priceInr: number;
  billingLabel?: string;
}

interface GstConfig {
  enabled: boolean;
  inclusive: boolean;
  ratePercent: number;
}

interface RazorpayCheckoutModalProps {
  item: CheckoutTargetItem | null;
  gst: GstConfig;
  paymentsEnabled: boolean;
  sandboxMode?: boolean;
  userEmail?: string;
  userName?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

type CheckoutState =
  | { phase: 'SUMMARY' }
  | { phase: 'CREATING' }
  | { phase: 'SANDBOX'; orderId: string; orderNumber: string }
  | { phase: 'PENDING'; orderId: string; orderNumber: string; message: string }
  | { phase: 'SUCCESS'; orderId: string; orderNumber: string; invoiceNumber?: string; paymentId?: string }
  | { phase: 'FAILED'; message: string };

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RazorpayCheckoutModal({
  item,
  gst,
  paymentsEnabled,
  sandboxMode = false,
  userEmail = '',
  userName = '',
  onClose,
  onSuccess,
}: RazorpayCheckoutModalProps) {
  const [billingName, setBillingName] = useState(userName);
  const [billingEmail, setBillingEmail] = useState(userEmail);
  const [billingPhone, setBillingPhone] = useState('');
  const [state, setState] = useState<CheckoutState>({ phase: 'SUMMARY' });

  if (!item) return null;

  const breakdown = calculatePriceBreakdown({
    unitPriceInr: item.priceInr,
    quantity: 1,
    gstEnabled: gst.enabled,
    gstRatePercent: gst.ratePercent,
    gstInclusive: gst.inclusive,
  });

  const pollOrderStatus = async (orderId: string, orderNumber: string) => {
    const maxAttempts = 6;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await apiFetch<{
          status: string;
          invoice?: { invoiceNumber: string; razorpayPaymentId?: string } | null;
        }>(`/payments/status/${encodeURIComponent(orderId)}`);
        if (res.status === 'CAPTURED') {
          setState({
            phase: 'SUCCESS',
            orderId,
            orderNumber,
            invoiceNumber: res.invoice?.invoiceNumber,
            paymentId: res.invoice?.razorpayPaymentId || undefined,
          });
          onSuccess?.();
          return;
        }
        if (res.status === 'FAILED') {
          setState({
            phase: 'FAILED',
            message: 'The payment could not be completed. No charge was captured.',
          });
          return;
        }
      } catch {
        // continue bounded retries
      }
    }
    setState({
      phase: 'PENDING',
      orderId,
      orderNumber,
      message:
        'Verification is still pending. If money was deducted, your plan will activate automatically once Razorpay confirms capture.',
    });
  };

  const handlePay = async () => {
    if (state.phase === 'CREATING') return;
    if (!paymentsEnabled) {
      setState({
        phase: 'FAILED',
        message:
          'Razorpay Test Mode keys are not configured yet. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and PAYMENTS_ENABLED=true to your backend .env to complete checkout.',
      });
      return;
    }

    setState({ phase: 'CREATING' });
    try {
      const orderRes = await apiFetch<{
        orderId: string;
        orderNumber: string;
        razorpayOrderId: string;
        razorpayKeyId: string;
        sandboxMode?: boolean;
        currency: string;
        amountPaise: number;
        itemDescription: string;
        prefill: { name: string; email: string; contact: string };
      }>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          itemType: item.itemType,
          planCode: item.itemType === 'PLAN' ? item.code : undefined,
          addonCode: item.itemType === 'ADDON' ? item.code : undefined,
          quantity: 1,
          billingName: billingName.trim() || undefined,
          billingEmail: billingEmail.trim() || undefined,
          billingPhone: billingPhone.trim() || undefined,
        }),
      });

      if (orderRes.sandboxMode || sandboxMode) {
        setState({
          phase: 'SANDBOX',
          orderId: orderRes.orderId,
          orderNumber: orderRes.orderNumber,
        });
        return;
      }

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout. Please check your internet connection.');
      }

      const rzp = new window.Razorpay({
        key: orderRes.razorpayKeyId,
        amount: orderRes.amountPaise,
        currency: orderRes.currency,
        name: 'Hamara Utsav',
        description: orderRes.itemDescription,
        order_id: orderRes.razorpayOrderId,
        prefill: orderRes.prefill,
        theme: { color: '#6B1D2A' },
        handler: async (resp: Record<string, string>) => {
          setState({
            phase: 'PENDING',
            orderId: orderRes.orderId,
            orderNumber: orderRes.orderNumber,
            message: 'Verifying your payment securely with Razorpay...',
          });
          try {
            const verified = await apiFetch<{
              status: string;
              invoice?: { invoiceNumber: string; razorpayPaymentId?: string } | null;
              message?: string;
            }>('/payments/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderId: orderRes.orderId,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });

            if (verified.status === 'CAPTURED') {
              setState({
                phase: 'SUCCESS',
                orderId: orderRes.orderId,
                orderNumber: orderRes.orderNumber,
                invoiceNumber: verified.invoice?.invoiceNumber,
                paymentId: resp.razorpay_payment_id,
              });
              onSuccess?.();
            } else if (verified.status === 'FAILED') {
              setState({
                phase: 'FAILED',
                message: verified.message || 'Payment failed. Please retry.',
              });
            } else {
              await pollOrderStatus(orderRes.orderId, orderRes.orderNumber);
            }
          } catch {
            await pollOrderStatus(orderRes.orderId, orderRes.orderNumber);
          }
        },
        modal: {
          ondismiss: () => {
            setState((prev) => (prev.phase === 'CREATING' ? { phase: 'SUMMARY' } : prev));
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        setState({
          phase: 'FAILED',
          message:
            resp?.error?.description ||
            'Payment failed at the bank or gateway. Please try again.',
        });
      });

      rzp.open();
    } catch (err) {
      setState({
        phase: 'FAILED',
        message:
          err instanceof ApiError || err instanceof Error
            ? err.message
            : 'Unable to initiate checkout. Please try again.',
      });
    }
  };

  const handleSandboxOutcome = async (
    orderId: string,
    orderNumber: string,
    outcome: 'CAPTURED' | 'PENDING' | 'FAILED',
  ) => {
    setState({ phase: 'CREATING' });
    try {
      const res = await apiFetch<{
        status: string;
        razorpayPaymentId?: string;
        invoice?: { invoiceNumber: string } | null;
        message?: string;
      }>('/payments/sandbox/complete', {
        method: 'POST',
        body: JSON.stringify({ orderId, outcome, method: 'upi' }),
      });

      if (res.status === 'CAPTURED') {
        setState({
          phase: 'SUCCESS',
          orderId,
          orderNumber,
          invoiceNumber: res.invoice?.invoiceNumber,
          paymentId: res.razorpayPaymentId,
        });
        onSuccess?.();
      } else if (res.status === 'PENDING') {
        setState({
          phase: 'PENDING',
          orderId,
          orderNumber,
          message: res.message || 'Simulated pending verification state.',
        });
      } else {
        setState({
          phase: 'FAILED',
          message: res.message || 'Simulated payment failure.',
        });
      }
    } catch (err) {
      setState({
        phase: 'FAILED',
        message: err instanceof ApiError ? err.message : 'Sandbox checkout error.',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-gold-200 bg-ivory-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-ivory-200 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              Secure Checkout
            </p>
            <h2 id="checkout-modal-title" className="font-serif text-2xl font-semibold text-maroon-900">
              {item.displayName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-ivory-100 hover:text-ink-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {(state.phase === 'SUMMARY' || state.phase === 'CREATING') && (
            <>
              <div className="rounded-2xl border border-ivory-200 bg-white p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-maroon-900">{item.displayName}</p>
                    {item.billingLabel && (
                      <p className="mt-0.5 text-xs text-ink-500">{item.billingLabel}</p>
                    )}
                  </div>
                  <Badge variant="gold">{item.itemType === 'PLAN' ? 'Plan' : 'Add-on'}</Badge>
                </div>

                <dl className="mt-4 space-y-2 border-t border-ivory-200 pt-3 text-xs">
                  <div className="flex justify-between text-ink-600">
                    <dt>Taxable value</dt>
                    <dd>{formatInrFromPaise(breakdown.taxableAmountPaise)}</dd>
                  </div>
                  {breakdown.gstRatePercent > 0 ? (
                    <div className="flex justify-between text-ink-600">
                      <dt>
                        GST ({breakdown.gstRatePercent}%{breakdown.gstInclusive ? ' incl.' : ''})
                      </dt>
                      <dd>{formatInrFromPaise(breakdown.gstAmountPaise)}</dd>
                    </div>
                  ) : (
                    <div className="flex justify-between text-ink-500">
                      <dt>Taxes</dt>
                      <dd>Tax treatment per invoice</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-ivory-200 pt-2 text-base font-bold text-maroon-900">
                    <dt>Total payable</dt>
                    <dd>{breakdown.displayTotalInr}</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-3">
                <Input
                  label="Billing Name"
                  value={billingName}
                  onChange={(e) => setBillingName(e.target.value)}
                  placeholder="Full name or company"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Billing Email"
                    type="email"
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                  <Input
                    label="Phone (for UPI / receipt)"
                    value={billingPhone}
                    onChange={(e) => setBillingPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-ink-500">
                <Lock className="h-3.5 w-3.5 text-emerald-700" />
                <span>UPI, Credit/Debit Cards, Net Banking &amp; Wallets via Razorpay.</span>
              </div>

              <Button
                className="w-full"
                size="lg"
                disabled={state.phase === 'CREATING'}
                onClick={handlePay}
              >
                {state.phase === 'CREATING' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Opening Razorpay...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" /> Proceed to Pay {breakdown.displayTotalInr}
                  </>
                )}
              </Button>
            </>
          )}

          {state.phase === 'SANDBOX' && (
            <div className="space-y-4 py-2 text-center">
              <Badge variant="warning">Local Test Sandbox — No Real Charge</Badge>
              <h3 className="font-serif text-2xl font-semibold text-maroon-900">
                Simulate Razorpay Checkout
              </h3>
              <p className="text-xs text-ink-600">
                Order <span className="font-mono font-semibold">{state.orderNumber}</span> created in
                PostgreSQL. Choose a simulated payment outcome to test the real fulfilment, invoice,
                and entitlement activation flow:
              </p>
              <div className="flex flex-col gap-2.5 pt-1">
                <Button
                  className="w-full"
                  onClick={() => handleSandboxOutcome(state.orderId, state.orderNumber, 'CAPTURED')}
                >
                  <CheckCircle2 className="h-4 w-4" /> Simulate Successful Payment ({breakdown.displayTotalInr})
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleSandboxOutcome(state.orderId, state.orderNumber, 'PENDING')}
                >
                  Simulate Pending Verification
                </Button>
                <Button
                  variant="outline"
                  className="w-full text-red-700 hover:bg-red-50"
                  onClick={() => handleSandboxOutcome(state.orderId, state.orderNumber, 'FAILED')}
                >
                  Simulate Failed Payment
                </Button>
              </div>
            </div>
          )}

          {state.phase === 'PENDING' && (
            <div className="py-6 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-gold-600" />
              <h3 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                Payment Verification in Progress
              </h3>
              <p className="mt-2 text-sm text-ink-600">{state.message}</p>
              <p className="mt-2 text-xs text-ink-500">Order: {state.orderNumber}</p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/dashboard/billing"
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-ivory-300 bg-white px-5 text-sm font-semibold text-maroon-900 hover:bg-ivory-100"
                >
                  Go to Billing Dashboard
                </Link>
              </div>
            </div>
          )}

          {state.phase === 'SUCCESS' && (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                Payment Successful — Plan Activated!
              </h3>
              <p className="mt-2 text-sm text-ink-600">
                Your <strong>{item.displayName}</strong> entitlement is now active.
              </p>
              <div className="mx-auto mt-4 max-w-sm rounded-xl border border-ivory-200 bg-white p-3 text-left text-xs text-ink-700 space-y-1">
                <p><strong>Order:</strong> {state.orderNumber}</p>
                {state.invoiceNumber && <p><strong>Invoice:</strong> {state.invoiceNumber}</p>}
                {state.paymentId && <p><strong>Payment ID:</strong> {state.paymentId}</p>}
              </div>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/dashboard/billing"
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-maroon-800 px-5 text-sm font-semibold text-ivory-50 hover:bg-maroon-700"
                >
                  View Billing &amp; Invoice
                </Link>
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          )}

          {state.phase === 'FAILED' && (
            <div className="py-6 text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-600" />
              <h3 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                Payment Not Completed
              </h3>
              <p className="mt-2 text-sm text-ink-600">{state.message}</p>
              <div className="mt-6 flex justify-center gap-3">
                <Button onClick={() => setState({ phase: 'SUMMARY' })}>Retry Payment</Button>
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
