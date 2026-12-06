import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PlanTier } from '@prisma/client';
import {
  SUBSCRIPTION_PLAN_CATALOG,
  calculatePlanExpiryDate,
  getAllowedUpgradePlans,
  inferPlanCodeFromTier,
} from '@utsavly/shared';
import { SubscriptionsService } from './subscriptions.module';

describe('SubscriptionsService unit tests', () => {
  const makeService = (userRecord: Record<string, any> = {}, overrides: Record<string, any> = {}) => {
    const prisma: any = {
      user: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 'user-1',
          planTier: PlanTier.FREE,
          subscriptionPlanCode: 'FREE',
          subscriptionStatus: 'ACTIVE',
          subscriptionActivatedAt: null,
          subscriptionExpiresAt: null,
          subscriptionAutoRenew: false,
          ...userRecord,
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      planConfig: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      event: {
        findUnique: jest.fn().mockResolvedValue({ ownerId: 'user-1' }),
        count: jest.fn().mockResolvedValue(0),
      },
      guestHousehold: {
        count: jest.fn().mockResolvedValue(0),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      eventMember: {
        count: jest.fn().mockResolvedValue(0),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      mediaAsset: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { sizeBytes: 0 } }),
      },
      ...overrides,
    };
    const audit = { log: jest.fn().mockResolvedValue(undefined) } as any;
    return { service: new SubscriptionsService(prisma, audit), prisma, audit };
  };

  it('calculates annual (12 months) and Single Event Pass (90 days) validity accurately', () => {
    const jan31 = new Date('2026-01-31T10:00:00.000Z');
    const annExp = calculatePlanExpiryDate('PREMIUM_ANNUAL', jan31)!;
    expect(annExp.getUTCFullYear()).toBe(2027);
    expect(annExp.getUTCMonth()).toBe(0);
    expect(annExp.getUTCDate()).toBe(31);

    const leapFeb29 = new Date('2024-02-29T10:00:00.000Z');
    const nextYearExp = calculatePlanExpiryDate('PROFESSIONAL_ANNUAL', leapFeb29)!;
    expect(nextYearExp.toISOString().startsWith('2025-02-28')).toBe(true);

    const passExp = calculatePlanExpiryDate('SINGLE_EVENT_PASS', jan31)!;
    expect(passExp.getTime() - jan31.getTime()).toBe(90 * 24 * 60 * 60 * 1000);

    expect(calculatePlanExpiryDate('FREE', jan31)).toBeNull();
  });

  it('maps upgrade paths and allows renewals after expiry', () => {
    expect(getAllowedUpgradePlans('FREE', false)).toEqual([
      'SINGLE_EVENT_PASS',
      'PREMIUM_ANNUAL',
      'PROFESSIONAL_ANNUAL',
    ]);
    expect(getAllowedUpgradePlans('SINGLE_EVENT_PASS', false)).toEqual([
      'PREMIUM_ANNUAL',
      'PROFESSIONAL_ANNUAL',
    ]);
    expect(getAllowedUpgradePlans('PREMIUM_ANNUAL', false)).toEqual(['PROFESSIONAL_ANNUAL']);
    expect(getAllowedUpgradePlans('PROFESSIONAL_ANNUAL', false)).toEqual([]);
    expect(getAllowedUpgradePlans('PREMIUM_ANNUAL', true)).toEqual([
      'PREMIUM_ANNUAL',
      'PROFESSIONAL_ANNUAL',
    ]);
    expect(inferPlanCodeFromTier(PlanTier.PREMIUM, 'FREE')).toBe('PREMIUM_ANNUAL');
  });

  it('reverts expired Premium accounts to Free limits lazily without deleting data', async () => {
    const pastExpiry = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const { service, prisma } = makeService(
      {
        planTier: PlanTier.PREMIUM,
        subscriptionPlanCode: 'PREMIUM_ANNUAL',
        subscriptionStatus: 'ACTIVE',
        subscriptionExpiresAt: pastExpiry,
      },
      {
        event: {
          findUnique: jest.fn().mockResolvedValue({ ownerId: 'user-1' }),
          count: jest.fn().mockResolvedValue(4), // 4 existing events preserved
        },
        mediaAsset: {
          aggregate: jest.fn().mockResolvedValue({ _sum: { sizeBytes: 51 * 1024 * 1024 } }),
        },
      },
    );

    const ent = await service.resolveEntitlements('user-1');
    expect(ent.isExpired).toBe(true);
    expect(ent.status).toBe('EXPIRED');
    expect(ent.effectivePlanCode).toBe('FREE');
    expect(ent.limits.maxActiveEvents).toBe(SUBSCRIPTION_PLAN_CATALOG.FREE.maxActiveEvents);
    expect(ent.limits.allowPremiumThemes).toBe(false);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { subscriptionStatus: 'EXPIRED' },
    });

    await expect(service.assertCanCreateEvent('user-1')).rejects.toThrow(ForbiddenException);
    await expect(service.assertCanUsePremiumTheme('ev-1', 'user-1')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.assertCanUploadMedia('user-1', 1024)).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid downgrades and activates MVP preview upgrade cleanly', async () => {
    const { service: proSvc } = makeService({
      planTier: PlanTier.PROFESSIONAL,
      subscriptionPlanCode: 'PROFESSIONAL_ANNUAL',
      subscriptionStatus: 'ACTIVE',
      subscriptionExpiresAt: new Date(Date.now() + 30 * 86400 * 1000),
    });

    await expect(proSvc.previewUpgrade('user-1', 'PREMIUM_ANNUAL')).rejects.toThrow(
      BadRequestException,
    );

    const { service: freeSvc, prisma, audit } = makeService();
    const res = await freeSvc.previewUpgrade('user-1', 'SINGLE_EVENT_PASS');
    expect(res.mvpPreviewMode).toBe(true);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({
          planTier: PlanTier.FREE,
          subscriptionPlanCode: 'SINGLE_EVENT_PASS',
          subscriptionStatus: 'ACTIVE',
          subscriptionAutoRenew: false,
        }),
      }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SUBSCRIPTION_PREVIEW_UPGRADED' }),
    );
  });
});
