'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { formatInrFromPaise } from '@utsavly/shared';
import { ArrowUpRight, FileText, History, Printer, Receipt, X } from 'lucide-react';
import { SubscriptionUsageCard } from '@/components/dashboard/SubscriptionUsageCard';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface PaymentHistoryOrder {
  id: string;
  orderNumber: string;
  itemType: string;
  planCode: string | null;
  addonCode: string | null;
  totalAmountPaise: number;
  status: string;
  razorpayOrderId: string | null;
  paidAt: string | null;
  createdAt: string;
  plan?: { code: string; displayName: string; version: number } | null;
  addon?: { code: string; displayName: string } | null;
  invoice?: InvoiceRecord | null;
}

interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  itemDescription: string;
  planCode: string | null;
  planVersion: number | null;
  billingName: string;
  billingEmail: string;
  billingPhone: string | null;
  taxableAmountPaise: number;
  gstRatePercent: number;
  gstAmountPaise: number;
  totalAmountPaise: number;
  gstInclusive: boolean;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  status: string;
  issuedAt: string;
}

interface SubHistoryEntry {
  id: string;
  action: string;
  fromPlanCode: string | null;
  toPlanCode: string | null;
  note: string | null;
  createdAt: string;
}

interface HistoryResponse {
  orders: PaymentHistoryOrder[];
  invoices: InvoiceRecord[];
  history: SubHistoryEntry[];
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  if (status === 'CAPTURED' || status === 'PAID') return 'success';
  if (status === 'PENDING' || status === 'CREATED') return 'warning';
  if (status === 'FAILED' || status === 'REFUNDED') return 'danger';
  return 'default';
}

export default function BillingDashboardPage() {
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['payment-history'],
    queryFn: () => apiFetch<HistoryResponse>('/payments/history'),
  });

  const orders = data?.orders ?? [];
  const invoices = data?.invoices ?? [];
  const history = data?.history ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Account &amp; Billing
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
            Billing &amp; Subscription
          </h1>
        </div>
        <Link
          href="/pricing"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-maroon-800 px-4 text-sm font-semibold text-ivory-50 hover:bg-maroon-700"
        >
          Upgrade / Renew Plan <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Existing live plan & usage meter card */}
      <SubscriptionUsageCard />

      {/* Payment Orders & Invoices */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-maroon-700" />
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">Payment History</h2>
          </div>
          {isLoading ? (
            <div className="mt-4 h-24 animate-pulse rounded-xl bg-ivory-100" />
          ) : orders.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">No payment orders yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-ivory-200 text-ink-500">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Order</th>
                    <th className="py-2 pr-3 font-semibold">Item</th>
                    <th className="py-2 pr-3 font-semibold">Amount</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-100">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-maroon-900">
                        {order.orderNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-ink-800">
                        {order.plan?.displayName || order.addon?.displayName || order.planCode || order.addonCode}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-ink-900">
                        {formatInrFromPaise(order.totalAmountPaise)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={statusVariant(order.status)}>{order.status}</Badge>
                      </td>
                      <td className="py-2.5 text-ink-500">
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-maroon-700" />
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">Invoices</h2>
          </div>
          {isLoading ? (
            <div className="mt-4 h-24 animate-pulse rounded-xl bg-ivory-100" />
          ) : invoices.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">
              Invoices appear here automatically after a verified payment capture.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-ivory-200">
              {invoices.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-maroon-900">
                      {inv.invoiceNumber}
                    </p>
                    <p className="truncate text-xs text-ink-600">
                      {inv.itemDescription} • {formatInrFromPaise(inv.totalAmountPaise)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedInvoice(inv)}
                  >
                    <Printer className="h-3.5 w-3.5" /> View
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Subscription Audit Trail */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-maroon-700" />
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Subscription History
          </h2>
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-ink-500">No subscription changes recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-ivory-100 text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold text-maroon-900">{h.action}</span>
                  {h.toPlanCode && (
                    <span className="ml-2 text-xs text-ink-600">
                      {h.fromPlanCode ? `${h.fromPlanCode} → ` : ''}
                      {h.toPlanCode}
                    </span>
                  )}
                  {h.note && <p className="text-xs text-ink-500">{h.note}</p>}
                </div>
                <span className="text-xs text-ink-400">
                  {new Date(h.createdAt).toLocaleString('en-IN')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Printable Invoice Modal */}
      {selectedInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-ivory-200 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-gold-700">Tax Invoice</p>
                <h3 className="font-serif text-2xl font-bold text-maroon-900">
                  {selectedInvoice.invoiceNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close invoice"
                className="rounded-lg p-1 text-ink-500 hover:bg-ivory-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-ink-700">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-ink-500">Billed To</p>
                  <p className="font-semibold text-ink-900">{selectedInvoice.billingName}</p>
                  <p>{selectedInvoice.billingEmail}</p>
                </div>
                <div className="text-right">
                  <p className="text-ink-500">Issued On</p>
                  <p className="font-semibold text-ink-900">
                    {new Date(selectedInvoice.issuedAt).toLocaleDateString('en-IN')}
                  </p>
                  <p className="font-mono text-[11px]">{selectedInvoice.status}</p>
                </div>
              </div>

              <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-ink-800">{selectedInvoice.itemDescription}</span>
                  <span>{formatInrFromPaise(selectedInvoice.taxableAmountPaise)}</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span>
                    GST ({selectedInvoice.gstRatePercent}%
                    {selectedInvoice.gstInclusive ? ' incl.' : ''})
                  </span>
                  <span>{formatInrFromPaise(selectedInvoice.gstAmountPaise)}</span>
                </div>
                <div className="flex justify-between border-t border-ivory-200 pt-2 text-sm font-bold text-maroon-900">
                  <span>Total Paid</span>
                  <span>{formatInrFromPaise(selectedInvoice.totalAmountPaise)}</span>
                </div>
              </div>

              {selectedInvoice.razorpayPaymentId && (
                <p className="text-[11px] text-ink-500">
                  Razorpay Payment ID: <span className="font-mono">{selectedInvoice.razorpayPaymentId}</span>
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2 print:hidden">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print / Save PDF
              </Button>
              <Button onClick={() => setSelectedInvoice(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
