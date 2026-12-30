'use client';

import React, { useState } from 'react';
import { CheckCircle2, CreditCard, FileText, Printer, ShieldCheck, XCircle } from 'lucide-react';
import { Badge, Button, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export interface CheckoutOrderPayload {
  transactionId: string;
  gateway: string;
  gatewayMode: 'SANDBOX' | 'LIVE';
  checkoutFlow?: 'RAZORPAY_CHECKOUT' | 'SIMULATED_SANDBOX';
  keyId: string;
  gatewayOrderId: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  planCode: string;
  planName: string;
  customerName?: string;
  customerEmail?: string;
  taxNote: string;
}

export interface InvoiceReceiptData {
  transactionId: string;
  invoiceNumber: string;
  status: string;
  gateway: string;
  gatewayMode: string;
  gatewayOrderId: string;
  gatewayPaymentId?: string | null;
  customerName: string;
  customerEmail: string;
  planCode: string;
  planName: string;
  issuedAt: string;
  totalInr: number;
  baseAmountInr: number;
  gstAmountInr: number;
  gstRatePercent: number;
  taxLabel: string;
  refundAmountInr?: number | null;
  refundReason?: string | null;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let razorpayScriptPromise: Promise<void> | null = null;

function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser window'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          razorpayScriptPromise = null;
          reject(new Error('Failed to load Razorpay Checkout script'));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Unable to load Razorpay Checkout (check network or content blockers).'));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export function RazorpayCheckoutModal({
  order,
  onClose,
  onCompleted,
}: {
  order: CheckoutOrderPayload | null;
  onClose: () => void;
  onCompleted: (message: string) => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!order) return null;

  const isHostedCheckout =
    order.checkoutFlow === 'RAZORPAY_CHECKOUT' ||
    !order.gatewayOrderId.startsWith('order_sbx_');

  const handleHostedCheckout = async () => {
    setBusy(true);
    setError(null);
    try {
      await loadRazorpayCheckoutScript();
      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout SDK did not initialize.');
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'Hamara Utsav',
        description: `${order.planName} (${order.taxNote})`,
        order_id: order.gatewayOrderId,
        prefill: {
          name: order.customerName || undefined,
          email: order.customerEmail || undefined,
        },
        notes: {
          planCode: order.planCode,
          transactionId: order.transactionId,
        },
        theme: { color: '#7D1420' },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            await apiFetch('/subscriptions/verify', {
              method: 'POST',
              body: JSON.stringify({
                transactionId: order.transactionId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            await onCompleted(
              `Payment verified and ${order.planName} activated! Receipt generated.`,
            );
            onClose();
          } catch (verifyErr) {
            setError(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Payment completed at gateway but signature verification failed. Please check receipts or contact support.',
            );
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        setBusy(false);
        setError(
          resp?.error?.description ||
            'Payment was not completed at Razorpay. You can retry checkout anytime.',
        );
      });

      rzp.open();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'Unable to launch Razorpay Checkout');
    }
  };

  const handleSandboxSimulate = async (scenario: 'success' | 'failure') => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/subscriptions/sandbox/simulate', {
        method: 'POST',
        body: JSON.stringify({ transactionId: order.transactionId, scenario }),
      });
      await onCompleted(
        scenario === 'success'
          ? `Payment captured and ${order.planName} activated via Razorpay Sandbox!`
          : 'Simulated payment failure recorded in ledger — plan was not activated.',
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout simulation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(order)}
      onClose={busy ? () => {} : onClose}
      title={`Razorpay Checkout (${order.gatewayMode}) — ${order.planName}`}
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border border-gold-300 bg-ivory-50 p-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-maroon-900">Order Reference</span>
            <Badge variant="gold">
              {isHostedCheckout
                ? order.gatewayMode === 'LIVE'
                  ? 'LIVE CHECKOUT'
                  : 'TEST CHECKOUT'
                : 'OFFLINE SANDBOX'}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-[11px] text-ink-600">{order.gatewayOrderId}</p>
          <p className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
            ₹{order.amountInr.toLocaleString('en-IN')}{' '}
            <span className="text-xs font-normal text-ink-600">({order.taxNote})</span>
          </p>
          <p className="mt-1 text-[11px] text-ink-500">
            Server-authoritative amount ({order.amountPaise} paise). Never trust client prices.
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-ivory-300 bg-white p-3 text-[11px] text-ink-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>
            No card credentials are stored by Hamara Utsav. Activation requires verified HMAC-SHA256
            gateway confirmation and amount/currency matching.
          </span>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {isHostedCheckout ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" disabled={busy} onClick={() => void handleHostedCheckout()}>
              <CreditCard className="h-3.5 w-3.5" />
              {busy
                ? 'Opening Razorpay...'
                : `Pay ₹${order.amountInr.toLocaleString('en-IN')} with Razorpay`}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleSandboxSimulate('failure')}
            >
              <XCircle className="h-3.5 w-3.5 text-red-700" /> Simulate Failed Payment
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => void handleSandboxSimulate('success')}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {busy ? 'Verifying Signature...' : 'Complete Sandbox Payment'}
            </Button>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}

export function InvoiceReceiptModal({
  invoice,
  onClose,
}: {
  invoice: InvoiceReceiptData | null;
  onClose: () => void;
}) {
  if (!invoice) return null;

  return (
    <ModalDialog
      open={Boolean(invoice)}
      onClose={onClose}
      title={`Tax-Inclusive Receipt — ${invoice.invoiceNumber}`}
    >
      <div className="space-y-4 text-xs">
        <div className="flex items-start justify-between border-b border-ivory-200 pb-3">
          <div>
            <p className="flex items-center gap-1.5 font-serif text-lg font-semibold text-maroon-900">
              <FileText className="h-4 w-4 text-gold-700" /> Hamara Utsav Receipt
            </p>
            <p className="text-ink-600">
              {invoice.customerName} ({invoice.customerEmail})
            </p>
          </div>
          <Badge
            variant={
              invoice.status === 'CAPTURED'
                ? 'success'
                : invoice.status === 'REFUNDED'
                  ? 'danger'
                  : 'gold'
            }
          >
            {invoice.status}
          </Badge>
        </div>

        <div className="space-y-1.5 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3.5">
          <div className="flex justify-between">
            <span>Plan:</span>
            <strong>
              {invoice.planName} ({invoice.planCode})
            </strong>
          </div>
          <div className="flex justify-between">
            <span>Taxable Base (ref. 18% GST):</span>
            <span>₹{invoice.baseAmountInr.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span>Included GST (18%):</span>
            <span>₹{invoice.gstAmountInr.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between border-t border-ivory-300 pt-1.5 text-sm font-semibold text-maroon-900">
            <span>Total Paid ({invoice.taxLabel}):</span>
            <span>₹{invoice.totalInr.toLocaleString('en-IN')}</span>
          </div>
          {invoice.refundAmountInr !== null && invoice.refundAmountInr !== undefined && (
            <div className="flex justify-between text-red-700">
              <span>Refunded ({invoice.refundReason || 'Refunded'}):</span>
              <span>- ₹{invoice.refundAmountInr.toLocaleString('en-IN')}</span>
            </div>
          )}
        </div>

        <p className="font-mono text-[11px] text-ink-500">
          Order: {invoice.gatewayOrderId}
          {invoice.gatewayPaymentId ? ` • Payment: ${invoice.gatewayPaymentId}` : ''} • Mode:{' '}
          {invoice.gatewayMode}
        </p>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print Receipt
          </Button>
          <Button type="button" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
