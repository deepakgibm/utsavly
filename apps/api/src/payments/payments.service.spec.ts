import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlanTier } from '@prisma/client';
import { calculatePriceBreakdown } from '@utsavly/shared';
import * as crypto from 'crypto';
import { PaymentsService } from './payments.service';

const KEY_SECRET = 'rzp_test_secret_1234567890';
const WEBHOOK_SECRET = 'whsec_test_secret_1234567890';

function makePaymentsService(overrides: Record<string, any> = {}) {
  const prisma: any = {
    pricingPlan: {
      upsert: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn().mockResolvedValue({ id: 'plan-free', code: 'free_v1' }),
    },
    pricingAddon: {
      upsert: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    paymentOrder: {
      findUnique: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
      create: jest.fn(),
    },
    paymentTransaction: {
      upsert: jest.fn().mockResolvedValue({}),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    paymentWebhookEvent: {
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
    },
    userSubscription: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'sub-1' }),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({}),
    },
    user: {
      update: jest.fn().mockResolvedValue({}),
    },
    invoice: {
      create: jest.fn().mockResolvedValue({ id: 'inv-1', invoiceNumber: 'INV-2026-ABCDEF' }),
    },
    subscriptionHistory: {
      create: jest.fn().mockResolvedValue({}),
    },
    refundTransaction: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    $transaction: jest.fn(async (cb: any) => cb(prisma)),
    ...overrides,
  };

  const config = {
    get: jest.fn((key: string) => {
      const map: Record<string, string> = {
        RAZORPAY_KEY_ID: 'rzp_test_key',
        RAZORPAY_KEY_SECRET: KEY_SECRET,
        RAZORPAY_WEBHOOK_SECRET: WEBHOOK_SECRET,
        RAZORPAY_ENVIRONMENT: 'test',
        PAYMENTS_ENABLED: 'true',
        GST_ENABLED: 'true',
        GST_INCLUSIVE: 'true',
        GST_RATE_PERCENT: '18',
      };
      return map[key];
    }),
  } as unknown as ConfigService;

  const audit = { log: jest.fn().mockResolvedValue(undefined) } as any;

  return {
    service: new PaymentsService(prisma, config, audit),
    prisma,
    audit,
  };
}

describe('PaymentsService & Pricing Engine v2', () => {
  it('computes GST-inclusive and GST-exclusive paise breakdowns accurately', () => {
    const incl = calculatePriceBreakdown({
      unitPriceInr: 1499,
      gstEnabled: true,
      gstInclusive: true,
      gstRatePercent: 18,
    });
    expect(incl.totalAmountPaise).toBe(149900);
    expect(incl.taxableAmountPaise + incl.gstAmountPaise).toBe(149900);

    const excl = calculatePriceBreakdown({
      unitPriceInr: 1499,
      gstEnabled: true,
      gstInclusive: false,
      gstRatePercent: 18,
    });
    expect(excl.taxableAmountPaise).toBe(149900);
    expect(excl.totalAmountPaise).toBe(149900 + Math.round(149900 * 0.18));

    const off = calculatePriceBreakdown({
      unitPriceInr: 499,
      gstEnabled: false,
      gstRatePercent: 18,
    });
    expect(off.gstAmountPaise).toBe(0);
    expect(off.totalAmountPaise).toBe(49900);
  });

  it('rejects tampered checkout signatures with UnauthorizedException', async () => {
    const { service, prisma, audit } = makePaymentsService();
    prisma.paymentOrder.findUnique.mockResolvedValue({
      id: 'ord-1',
      userId: 'user-1',
      razorpayOrderId: 'order_ABC',
      totalAmountPaise: 149900,
      currency: 'INR',
    });

    await expect(
      service.verifyCheckoutPayment(
        { id: 'user-1', email: 'u@example.com', fullName: 'User', role: 'USER', planTier: 'FREE' },
        {
          orderId: 'ord-1',
          razorpay_order_id: 'order_ABC',
          razorpay_payment_id: 'pay_123',
          razorpay_signature: 'bad_signature',
        },
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PAYMENT_SIGNATURE_INVALID' }),
    );
  });

  it('fulfills a captured order exactly once (idempotency)', async () => {
    const { service, prisma } = makePaymentsService();
    const baseOrder = {
      id: 'ord-1',
      orderNumber: 'UTS-20261220-AAA111',
      userId: 'user-1',
      itemType: 'PLAN',
      planCode: 'premium_v2',
      plan: {
        id: 'plan-prem-v2',
        code: 'premium_v2',
        basePlanCode: 'PREMIUM_ANNUAL',
        version: 2,
        tier: PlanTier.PREMIUM,
        displayName: 'Premium – Celebration',
        validityMonths: 12,
        validityDays: 365,
      },
      addon: null,
      user: {
        id: 'user-1',
        email: 'bride@example.com',
        fullName: 'Ananya',
        subscriptionPlanCode: 'FREE',
        subscriptionStatus: 'ACTIVE',
        planTier: PlanTier.FREE,
      },
      currency: 'INR',
      taxableAmountPaise: 127034,
      gstRatePercent: 18,
      gstAmountPaise: 22866,
      totalAmountPaise: 149900,
      gstInclusive: true,
      razorpayOrderId: 'order_XYZ',
      status: 'CREATED',
      invoice: null,
      metadata: { itemDescription: 'Premium – Celebration' },
    };

    prisma.paymentOrder.findUnique.mockResolvedValueOnce(baseOrder);
    const first = await service.fulfillCapturedOrder({
      orderId: 'ord-1',
      razorpayOrderId: 'order_XYZ',
      razorpayPaymentId: 'pay_XYZ',
      amountPaise: 149900,
      currency: 'INR',
      method: 'upi',
      signatureVerified: true,
    });
    expect(first.alreadyFulfilled).toBe(false);
    expect(prisma.userSubscription.create).toHaveBeenCalledTimes(1);
    expect(prisma.invoice.create).toHaveBeenCalledTimes(1);

    // Replay / duplicate callback
    prisma.paymentOrder.findUnique.mockResolvedValueOnce({
      ...baseOrder,
      status: 'CAPTURED',
      invoice: { id: 'inv-1', invoiceNumber: 'INV-2026-ABCDEF' },
    });
    const second = await service.fulfillCapturedOrder({
      orderId: 'ord-1',
      razorpayOrderId: 'order_XYZ',
      razorpayPaymentId: 'pay_XYZ',
      amountPaise: 149900,
      currency: 'INR',
      method: 'upi',
      signatureVerified: true,
    });
    expect(second.alreadyFulfilled).toBe(true);
    expect(prisma.userSubscription.create).toHaveBeenCalledTimes(1);
    expect(prisma.invoice.create).toHaveBeenCalledTimes(1);
  });

  it('rejects amount or currency mismatch during fulfilment', async () => {
    const { service, prisma } = makePaymentsService();
    prisma.paymentOrder.findUnique.mockResolvedValue({
      id: 'ord-1',
      razorpayOrderId: 'order_1',
      totalAmountPaise: 149900,
      currency: 'INR',
    });

    await expect(
      service.fulfillCapturedOrder({
        orderId: 'ord-1',
        razorpayOrderId: 'order_1',
        razorpayPaymentId: 'pay_1',
        amountPaise: 100, // tampered!
        currency: 'INR',
        signatureVerified: true,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.fulfillCapturedOrder({
        orderId: 'ord-1',
        razorpayOrderId: 'order_1',
        razorpayPaymentId: 'pay_1',
        amountPaise: 149900,
        currency: 'USD', // wrong currency!
        signatureVerified: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('verifies webhook HMAC signature and deduplicates duplicate x-razorpay-event-id', async () => {
    const { service, prisma } = makePaymentsService();
    const payload = { event: 'payment.failed', payload: {} };
    const rawBody = Buffer.from(JSON.stringify(payload));
    const validSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');

    await expect(
      service.handleWebhook({
        rawBody,
        signature: 'wrong_sig',
        eventId: 'evt_1',
        payload,
      }),
    ).rejects.toThrow(UnauthorizedException);

    const first = await service.handleWebhook({
      rawBody,
      signature: validSig,
      eventId: 'evt_1',
      payload,
    });
    expect(first.received).toBe(true);
    expect(prisma.paymentWebhookEvent.create).toHaveBeenCalledTimes(1);

    // Duplicate delivery
    prisma.paymentWebhookEvent.findUnique.mockResolvedValueOnce({ id: 'wh-1', eventId: 'evt_1' });
    const dup = await service.handleWebhook({
      rawBody,
      signature: validSig,
      eventId: 'evt_1',
      payload,
    });
    expect(dup.duplicate).toBe(true);
    expect(prisma.paymentWebhookEvent.create).toHaveBeenCalledTimes(1);
  });
});
