import type { PlanTier, SubscriptionPlanCode } from './index';

export const BILLING_FEATURE_FLAG_KEYS = {
  LIVE_BILLING: 'v2.liveBilling',
} as const;

export enum UpgradeSource {
  PREVIEW = 'PREVIEW',
  GATEWAY = 'GATEWAY',
  ADMIN_GRANT = 'ADMIN_GRANT',
}

export enum SubscriptionRecordStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  REFUNDED = 'REFUNDED',
}

export enum PaymentTransactionStatus {
  PENDING = 'PENDING',
  CAPTURED = 'CAPTURED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export interface PlanCommercialLimits {
  maxBudgetEstimatesPerEvent: number; // -1 = unlimited
  maxExpenseItemsPerEvent: number; // -1 = unlimited
  allowBudgetCalculator: boolean;
  allowExpenseLedger: boolean;
}

export function getCommercialPlanCaps(
  planCode: SubscriptionPlanCode,
  tier: PlanTier,
  isGrandfathered = false,
): PlanCommercialLimits {
  if (isGrandfathered || planCode !== 'FREE' || tier !== 'FREE') {
    return {
      maxBudgetEstimatesPerEvent: -1,
      maxExpenseItemsPerEvent: -1,
      allowBudgetCalculator: true,
      allowExpenseLedger: true,
    };
  }
  return {
    maxBudgetEstimatesPerEvent: 1,
    maxExpenseItemsPerEvent: 10,
    allowBudgetCalculator: true,
    allowExpenseLedger: true,
  };
}

export function formatInvoiceNumber(yearMonth: string, sequenceHex: string): string {
  return `INV-HU-${yearMonth}-${sequenceHex.toUpperCase()}`;
}

export function buildInrTaxInclusiveReceiptBreakdown(totalAmountInr: number): {
  totalInr: number;
  baseAmountInr: number;
  gstAmountInr: number;
  gstRatePercent: number;
  taxLabel: string;
} {
  // Tax-inclusive INR at standard 18% GST reference breakdown
  const totalPaise = Math.round(totalAmountInr * 100);
  const basePaise = Math.round((totalPaise * 100) / 118);
  const gstPaise = totalPaise - basePaise;
  return {
    totalInr: totalPaise / 100,
    baseAmountInr: basePaise / 100,
    gstAmountInr: gstPaise / 100,
    gstRatePercent: 18,
    taxLabel: 'Inclusive of applicable taxes (INR)',
  };
}
