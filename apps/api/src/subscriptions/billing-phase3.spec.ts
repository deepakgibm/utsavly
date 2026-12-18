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

describe('Phase 3 Personal Subscriptions, Razorpay Sandbox, Signed Webhooks & Commercial Ledger', () => {
  const makeConfig = () =>
    ({
      get: jest.fn().mockReturnValue(undefined),
    }) as any;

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

  it('blocks checkout when v2.liveBilling is false', async () => {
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
    const res = await service.handleRazorpayWebhook(raw, sig, { event: 'payment.captured' }, 'evt_dup_1');
    expect(res).toEqual({ ok: true, idempotent: true, eventId: 'evt_dup_1' });
  });

  it('enforces Free-tier budget/expense quotas when v2.strictEntitlements is enabled and bypasses for grandfathered/paid', async () => {
    let userPlan: PlanTier = PlanTier.FREE;
    let isGrandfathered = false;
    const prisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({ value: true }),
      },
      event: { findUnique: jest.fn().mockResolvedValue({ ownerId: 'user-1' }) },
      user: {
        findUniqueOrThrow: jest.fn().mockImplementation(() =>
          Promise.resolve({
            id: 'user-1',
            planTier: userPlan,
            subscriptionPlanCode: userPlan === PlanTier.FREE ? 'FREE' : 'PREMIUM_ANNUAL',
            subscriptionStatus: 'ACTIVE',
            subscriptionActivatedAt: null,
            subscriptionExpiresAt: null,
            subscriptionAutoRenew: false,
            upgradeSource: UpgradeSource.PREVIEW,
            isGrandfathered,
          }),
        ),
        findUnique: jest.fn().mockImplementation(() => Promise.resolve({ isGrandfathered })),
      },
      planConfig: { findMany: jest.fn().mockResolvedValue([]) },
      budgetEstimate: { count: jest.fn().mockResolvedValue(1) },
      expense: { count: jest.fn().mockResolvedValue(10) },
    };
    const audit: any = { log: jest.fn() };
    const service = new SubscriptionsService(prisma, audit, new RazorpayGatewayService(makeConfig()));

    await expect(service.assertCanSaveBudgetEstimate('ev-1', 'user-1')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.assertCanCreateExpense('ev-1', 'user-1')).rejects.toThrow(
      ForbiddenException,
    );

    // Grandfathered user bypasses Free limits safely
    isGrandfathered = true;
    await expect(service.assertCanSaveBudgetEstimate('ev-1', 'user-1')).resolves.toBeUndefined();
    await expect(service.assertCanCreateExpense('ev-1', 'user-1')).resolves.toBeUndefined();

    // Paid plan bypasses Free limits
    isGrandfathered = false;
    userPlan = PlanTier.PREMIUM;
    await expect(service.assertCanSaveBudgetEstimate('ev-1', 'user-1')).resolves.toBeUndefined();
  });

  it('excludes PREVIEW subscriptions from Super Admin net commercial revenue KPIs and subtracts refunds', async () => {
    const prisma: any = {
      paymentTransaction: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'tx-cap',
            amountInr: '3000.00',
            refundAmountInr: null,
            status: PaymentTransactionStatus.CAPTURED,
          },
          {
            id: 'tx-ref',
            amountInr: '499.00',
            refundAmountInr: '499.00',
            status: PaymentTransactionStatus.REFUNDED,
          },
          {
            id: 'tx-fail',
            amountInr: '5000.00',
            refundAmountInr: null,
            status: PaymentTransactionStatus.FAILED,
          },
        ]),
      },
      gatewayWebhookEvent: { findMany: jest.fn().mockResolvedValue([]) },
      subscriptionRecord: {
        findMany: jest.fn().mockResolvedValue([
          { upgradeSource: UpgradeSource.PREVIEW, status: SubscriptionRecordStatus.ACTIVE },
          { upgradeSource: UpgradeSource.PREVIEW, status: SubscriptionRecordStatus.ACTIVE },
          { upgradeSource: UpgradeSource.GATEWAY, status: SubscriptionRecordStatus.ACTIVE },
        ]),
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
  });
});
