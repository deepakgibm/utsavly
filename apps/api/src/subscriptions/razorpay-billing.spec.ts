jest.mock('../super-admin/super-admin-firebase.service', () => ({
  SuperAdminFirebaseService: class {},
}));

import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  PaymentTransactionStatus,
  PlanTier,
  SubscriptionRecordStatus,
  UpgradeSource,
} from '@prisma/client';
import { RazorpayGatewayService } from './razorpay-gateway.service';
import { SubscriptionsService } from './subscriptions.module';
import { SuperAdminService } from '../super-admin/super-admin.service';

describe('Razorpay Subscriptions, Checkout Flows, Signed Webhooks & Commercial Ledger', () => {
  const makeConfig = (values: Record<string, string | undefined> = {}) =>
    ({
      get: jest.fn((key: string) => values[key]),
    }) as any;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('detects checkoutFlow & gatewayMode across sandbox, test keys, and live keys', () => {
    const offline = new RazorpayGatewayService(makeConfig());
    expect(offline.hasRealKeys()).toBe(false);
    expect(offline.getGatewayMode()).toBe('SANDBOX');
    expect(offline.getCheckoutFlow()).toBe('SIMULATED_SANDBOX');

    const testKeyGw = new RazorpayGatewayService(
      makeConfig({
        RAZORPAY_KEY_ID: 'rzp_test_1234567890abcd',
        RAZORPAY_KEY_SECRET: 'test_secret_123456',
      }),
    );
    expect(testKeyGw.hasRealKeys()).toBe(true);
    expect(testKeyGw.getGatewayMode()).toBe('SANDBOX');
    expect(testKeyGw.getCheckoutFlow()).toBe('RAZORPAY_CHECKOUT');
    expect(testKeyGw.getMaskedKeyId()).toContain('rzp_test_');

    const liveKeyGw = new RazorpayGatewayService(
      makeConfig({
        RAZORPAY_KEY_ID: 'rzp_live_1234567890abcd',
        RAZORPAY_KEY_SECRET: 'live_secret_123456',
      }),
    );
    expect(liveKeyGw.hasRealKeys()).toBe(true);
    expect(liveKeyGw.getGatewayMode()).toBe('LIVE');
    expect(liveKeyGw.getCheckoutFlow()).toBe('RAZORPAY_CHECKOUT');
  });

  it('calls Razorpay Orders API when rzp_test_* or rzp_live_* keys are configured', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'order_rzp_real_123',
        amount: 300000,
        currency: 'INR',
      }),
    } as any);

    const gw = new RazorpayGatewayService(
      makeConfig({
        RAZORPAY_KEY_ID: 'rzp_test_1234567890abcd',
        RAZORPAY_KEY_SECRET: 'test_secret_123456',
      }),
    );
    const order = await gw.createOrder({
      amountPaise: 300000,
      currency: 'INR',
      receipt: 'hu_PREMIUM_ANNUAL_1',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.razorpay.com/v1/orders',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(order.orderId).toBe('order_rzp_real_123');
    expect(order.checkoutFlow).toBe('RAZORPAY_CHECKOUT');
    expect(order.gatewayMode).toBe('SANDBOX');
  });

  it('verifies HMAC checkout & webhook signatures and rejects tampered payloads', () => {
    const gateway = new RazorpayGatewayService(makeConfig());
    const sig = gateway.signSandboxCheckout('order_sbx_123', 'pay_sbx_456');
    expect(gateway.verifyPaymentSignature('order_sbx_123', 'pay_sbx_456', sig)).toBe(true);
    expect(gateway.verifyPaymentSignature('order_sbx_123', 'pay_sbx_456', 'tampered')).toBe(false);

    const payload = JSON.stringify({ event: 'payment.captured', id: 'evt_1' });
    const whSig = gateway.signSandboxWebhook(payload);
    expect(gateway.verifyWebhookSignature(payload, whSig)).toBe(true);
    expect(gateway.verifyWebhookSignature(payload, 'bad_signature')).toBe(false);
  });

  it('blocks checkout when v2.liveBilling is false and blocks previewUpgrade when v2.liveBilling is true', async () => {
    const prisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({ value: false }),
      },
    };
    const audit: any = { log: jest.fn() };
    const gateway = new RazorpayGatewayService(makeConfig());
    const service = new SubscriptionsService(prisma, audit, gateway);

    await expect(
      service.createCheckoutOrder('user-1', { targetPlanCode: 'PREMIUM_ANNUAL' }),
    ).rejects.toThrow(ForbiddenException);

    prisma.platformSetting.findUnique.mockResolvedValue({ value: true });
    await expect(service.previewUpgrade('user-1', 'PREMIUM_ANNUAL')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects mismatched webhook amount and avoids activating plan', async () => {
    const gateway = new RazorpayGatewayService(makeConfig());
    const txUpdate = jest.fn().mockResolvedValue({});
    const webhookCreate = jest.fn().mockResolvedValue({});

    const prisma: any = {
      gatewayWebhookEvent: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: webhookCreate,
      },
      paymentTransaction: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'tx-1',
          userId: 'user-1',
          planCode: 'PREMIUM_ANNUAL',
          gatewayOrderId: 'order_sbx_999',
          amountPaise: 300000,
          currency: 'INR',
          status: PaymentTransactionStatus.PENDING,
        }),
        update: txUpdate,
      },
    };
    const audit: any = { log: jest.fn().mockResolvedValue(undefined) };
    const service = new SubscriptionsService(prisma, audit, gateway);

    const bodyObj = {
      id: 'evt_mismatch',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_1',
            order_id: 'order_sbx_999',
            amount: 100, // INR 1 instead of INR 3,000
            currency: 'INR',
          },
        },
      },
    };
    const raw = JSON.stringify(bodyObj);
    const sig = gateway.signSandboxWebhook(raw);

    await expect(
      service.handleRazorpayWebhook(raw, sig, bodyObj, 'evt_mismatch'),
    ).rejects.toThrow(BadRequestException);
    expect(txUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: PaymentTransactionStatus.FAILED }),
      }),
    );
  });

  it('handles duplicate webhooks idempotently without re-activating', async () => {
    const gateway = new RazorpayGatewayService(makeConfig());
    const prisma: any = {
      gatewayWebhookEvent: {
        findUnique: jest.fn().mockResolvedValue({ id: 'wh-existing', eventId: 'evt_dup_1' }),
      },
    };
    const audit: any = { log: jest.fn() };
    const service = new SubscriptionsService(prisma, audit, gateway);

    const raw = JSON.stringify({ id: 'evt_dup_1', event: 'payment.captured' });
    const sig = gateway.signSandboxWebhook(raw);
    const res = await service.handleRazorpayWebhook(
      raw,
      sig,
      { event: 'payment.captured' },
      'evt_dup_1',
    );
    expect(res).toEqual({ ok: true, idempotent: true, eventId: 'evt_dup_1' });
  });

  it('computes commercial revenue excluding PREVIEW upgrades in SuperAdminService.getBillingOverview', async () => {
    const prisma: any = {
      paymentTransaction: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'tx-1',
            planCode: 'PREMIUM_ANNUAL',
            gatewayOrderId: 'order_1',
            amountInr: 3000,
            refundAmountInr: null,
            status: PaymentTransactionStatus.CAPTURED,
            user: { id: 'u-1', fullName: 'Paid User', email: 'paid@example.com' },
            subscriptionRecord: { upgradeSource: UpgradeSource.GATEWAY, status: 'ACTIVE' },
          },
          {
            id: 'tx-2',
            planCode: 'SINGLE_EVENT_PASS',
            gatewayOrderId: 'order_2',
            amountInr: 499,
            refundAmountInr: 499,
            status: PaymentTransactionStatus.REFUNDED,
            user: { id: 'u-2', fullName: 'Refunded User', email: 'ref@example.com' },
            subscriptionRecord: { upgradeSource: UpgradeSource.GATEWAY, status: 'REFUNDED' },
          },
        ]),
      },
      gatewayWebhookEvent: { findMany: jest.fn().mockResolvedValue([]) },
      subscriptionRecord: {
        findMany: jest.fn().mockResolvedValue([
          { upgradeSource: UpgradeSource.PREVIEW, status: SubscriptionRecordStatus.ACTIVE, planCode: 'PREMIUM_ANNUAL', isGrandfathered: false },
          { upgradeSource: UpgradeSource.PREVIEW, status: SubscriptionRecordStatus.ACTIVE, planCode: 'PROFESSIONAL_ANNUAL', isGrandfathered: false },
          { upgradeSource: UpgradeSource.GATEWAY, status: SubscriptionRecordStatus.ACTIVE, planCode: 'PREMIUM_ANNUAL', isGrandfathered: false },
          { upgradeSource: UpgradeSource.ADMIN_GRANT, status: SubscriptionRecordStatus.ACTIVE, planCode: 'PROFESSIONAL_ANNUAL', isGrandfathered: false },
        ]),
      },
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({ value: true }),
      },
    };
    const superAdmin = new SuperAdminService(
      prisma,
      makeConfig(),
      { log: jest.fn() } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const overview = await superAdmin.getBillingOverview();
    expect(overview.kpis.grossCapturedInr).toBe(3499);
    expect(overview.kpis.totalRefundedInr).toBe(499);
    expect(overview.kpis.netCommercialRevenueInr).toBe(3000);
    expect(overview.kpis.previewSubscriptionsExcludedFromRevenue).toBe(2);
    expect(overview.kpis.activeGatewaySubscriptions).toBe(1);
    expect(overview.kpis.adminGrantedSubscriptions).toBe(1);
  });
});
