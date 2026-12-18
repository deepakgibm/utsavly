import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Global,
  Headers,
  Injectable,
  Module,
  NotFoundException,
  Optional,
  Param,
  Post,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  EventStatus,
  EventMemberRole,
  PaymentTransactionStatus,
  PlanTier,
  Prisma,
  SubscriptionRecordStatus,
  UpgradeSource,
} from '@prisma/client';
import {
  SUBSCRIPTION_PLAN_CATALOG,
  SubscriptionPlanCode,
  SubscriptionPlanDefinition,
  V2_FEATURE_FLAG_KEYS,
  buildInrTaxInclusiveReceiptBreakdown,
  calculatePlanExpiryDate,
  formatInvoiceNumber,
  getAllowedUpgradePlans,
  getCommercialPlanCaps,
  inferPlanCodeFromTier,
} from '@utsavly/shared';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import * as crypto from 'crypto';
import { Request } from 'express';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { RazorpayGatewayService } from './razorpay-gateway.service';

const ALL_UPGRADE_CODES: SubscriptionPlanCode[] = [
  'FREE',
  'SINGLE_EVENT_PASS',
  'PREMIUM_ANNUAL',
  'PROFESSIONAL_ANNUAL',
];

export class UpgradeSubscriptionDto {
  @IsIn(ALL_UPGRADE_CODES)
  targetPlanCode!: SubscriptionPlanCode;
}

export class CreateCheckoutDto {
  @IsIn(['SINGLE_EVENT_PASS', 'PREMIUM_ANNUAL', 'PROFESSIONAL_ANNUAL'])
  targetPlanCode!: Exclude<SubscriptionPlanCode, 'FREE'>;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  idempotencyKey?: string;
}

export class VerifyCheckoutDto {
  @IsUUID()
  transactionId!: string;

  @IsString()
  @MaxLength(120)
  razorpayOrderId!: string;

  @IsString()
  @MaxLength(120)
  razorpayPaymentId!: string;

  @IsString()
  @MaxLength(200)
  razorpaySignature!: string;
}

export class SandboxSimulateDto {
  @IsUUID()
  transactionId!: string;

  @IsIn(['success', 'failure', 'mismatched_amount', 'duplicate_webhook'])
  scenario!: 'success' | 'failure' | 'mismatched_amount' | 'duplicate_webhook';
}

export interface EffectiveEntitlements {
  userId: string;
  recordedPlanCode: SubscriptionPlanCode;
  effectivePlanCode: SubscriptionPlanCode;
  effectiveTier: PlanTier;
  status: 'ACTIVE' | 'EXPIRED';
  isExpired: boolean;
  activatedAt: Date | null;
  expiresAt: Date | null;
  autoRenew: boolean;
  definition: SubscriptionPlanDefinition;
  limits: {
    displayName: string;
    maxActiveEvents: number;
    maxHouseholdsPerEvent: number;
    maxCollaborators: number;
    maxMediaStorageMb: number;
    allowPremiumThemes: boolean;
    allowCustomSlug: boolean;
    allowAdvancedReports: boolean;
  };
}

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly gateway?: RazorpayGatewayService,
  ) {}

  private async getDbPlanOverrides(): Promise<Map<PlanTier, {
    displayName: string;
    description: string | null;
    maxActiveEvents: number;
    maxHouseholdsPerEvent: number;
    maxCollaborators: number;
    maxMediaStorageMb: number;
    allowPremiumThemes: boolean;
    allowCustomSlug: boolean;
    allowAdvancedReports: boolean;
  }>> {
    const rows = await this.prisma.planConfig.findMany();
    return new Map(rows.map((r) => [r.tier, r]));
  }

  private mergePlanDefinition(
    planCode: SubscriptionPlanCode,
    overrides: Awaited<ReturnType<SubscriptionsService['getDbPlanOverrides']>>,
  ): SubscriptionPlanDefinition {
    const base = SUBSCRIPTION_PLAN_CATALOG[planCode];
    // SINGLE_EVENT_PASS has dedicated 1-event / 2-collaborator / 90-day rules distinct from FREE tier
    if (planCode === 'SINGLE_EVENT_PASS') {
      return { ...base };
    }
    const dbRow = overrides.get(base.tier as PlanTier);
    if (!dbRow) {
      return { ...base };
    }
    return {
      ...base,
      displayName: dbRow.displayName || base.displayName,
      description: dbRow.description || base.description,
      maxActiveEvents: dbRow.maxActiveEvents,
      maxHouseholdsPerEvent: dbRow.maxHouseholdsPerEvent,
      maxCollaborators: dbRow.maxCollaborators,
      maxMediaStorageMb: dbRow.maxMediaStorageMb,
      allowPremiumThemes: dbRow.allowPremiumThemes,
      allowCustomSlug: dbRow.allowCustomSlug,
      allowAdvancedReports: dbRow.allowAdvancedReports,
    };
  }

  async getPublicPricingCatalog() {
    const [overrides, liveBillingEnabled] = await Promise.all([
      this.getDbPlanOverrides(),
      this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.LIVE_BILLING),
    ]);
    const free = this.mergePlanDefinition('FREE', overrides);
    const premium = this.mergePlanDefinition('PREMIUM_ANNUAL', overrides);
    const professional = this.mergePlanDefinition('PROFESSIONAL_ANNUAL', overrides);
    const eventPass = this.mergePlanDefinition('SINGLE_EVENT_PASS', overrides);

    return {
      mvpPreviewMode: !liveBillingEnabled,
      liveBillingEnabled,
      gatewayMode: this.gateway?.getGatewayMode() || 'SANDBOX',
      notice: liveBillingEnabled
        ? 'All plans are priced in INR (inclusive of applicable taxes). Complete checkout securely via Razorpay.'
        : 'MVP Preview Mode: New accounts always start Free. Subscription selection activates preview entitlements without payment collection.',
      currency: 'INR',
      annualPlans: [free, premium, professional],
      eventPass,
      plans: [free, premium, professional, eventPass],
    };
  }

  async getLegacyPlanConfigsWithPricing() {
    const catalog = await this.getPublicPricingCatalog();
    return catalog.annualPlans.map((plan) => ({
      tier: plan.tier,
      planCode: plan.planCode,
      displayName: plan.displayName,
      description: plan.description,
      priceInr: plan.priceInr,
      priceDisplay: plan.priceDisplay,
      billingType: plan.billingType,
      billingLabel: plan.billingLabel,
      equivalentMonthlyInr: plan.equivalentMonthlyInr,
      equivalentMonthlyDisplay: plan.equivalentMonthlyDisplay,
      validityMonths: plan.validityMonths,
      validityDays: plan.validityDays,
      recommended: plan.recommended,
      isOneTimePass: plan.isOneTimePass,
      ctaLabel: plan.ctaLabel,
      maxActiveEvents: plan.maxActiveEvents,
      maxHouseholdsPerEvent: plan.maxHouseholdsPerEvent,
      maxCollaborators: plan.maxCollaborators,
      maxMediaStorageMb: plan.maxMediaStorageMb,
      allowPremiumThemes: plan.allowPremiumThemes,
      allowCustomSlug: plan.allowCustomSlug,
      allowAdvancedReports: plan.allowAdvancedReports,
      features: plan.features,
    }));
  }

  async resolveEntitlements(userId: string): Promise<EffectiveEntitlements> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        planTier: true,
        subscriptionPlanCode: true,
        subscriptionStatus: true,
        subscriptionActivatedAt: true,
        subscriptionExpiresAt: true,
        subscriptionAutoRenew: true,
        upgradeSource: true,
        isGrandfathered: true,
      },
    });
    const overrides = await this.getDbPlanOverrides();

    const recordedPlanCode = inferPlanCodeFromTier(user.planTier, user.subscriptionPlanCode);
    const now = new Date();
    const isPastExpiry =
      recordedPlanCode !== 'FREE' &&
      user.subscriptionExpiresAt !== null &&
      user.subscriptionExpiresAt.getTime() <= now.getTime();
    const isExpired = isPastExpiry || (recordedPlanCode !== 'FREE' && user.subscriptionStatus === 'EXPIRED');

    if (isPastExpiry && user.subscriptionStatus !== 'EXPIRED') {
      // Mark EXPIRED lazily without deleting any events, households, photos, or RSVPs
      await this.prisma.user.update({
        where: { id: user.id },
        data: { subscriptionStatus: 'EXPIRED' },
      });
    }

    const effectivePlanCode: SubscriptionPlanCode = isExpired ? 'FREE' : recordedPlanCode;
    const definition = this.mergePlanDefinition(effectivePlanCode, overrides);

    return {
      userId: user.id,
      recordedPlanCode,
      effectivePlanCode,
      effectiveTier: definition.tier as PlanTier,
      status: isExpired ? 'EXPIRED' : 'ACTIVE',
      isExpired,
      activatedAt: user.subscriptionActivatedAt,
      expiresAt: user.subscriptionExpiresAt,
      autoRenew: Boolean(user.subscriptionAutoRenew),
      definition,
      limits: {
        displayName: definition.displayName,
        maxActiveEvents: definition.maxActiveEvents,
        maxHouseholdsPerEvent: definition.maxHouseholdsPerEvent,
        maxCollaborators: definition.maxCollaborators,
        maxMediaStorageMb: definition.maxMediaStorageMb,
        allowPremiumThemes: definition.allowPremiumThemes,
        allowCustomSlug: definition.allowCustomSlug,
        allowAdvancedReports: definition.allowAdvancedReports,
      },
    };
  }

  async resolveEventOwnerEntitlements(eventId: string, fallbackUserId: string): Promise<EffectiveEntitlements> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { ownerId: true },
    });
    return this.resolveEntitlements(event?.ownerId || fallbackUserId);
  }

  async assertCanCreateEvent(userId: string, organizationOwnerId?: string | null): Promise<EffectiveEntitlements> {
    const quotaOwnerId = organizationOwnerId || userId;
    const ent = await this.resolveEntitlements(quotaOwnerId);
    const currentCount = await this.prisma.event.count({
      where: {
        ownerId: quotaOwnerId,
        deletedAt: null,
        status: { not: EventStatus.ARCHIVED },
      },
    });
    if (currentCount >= ent.limits.maxActiveEvents) {
      const expirySuffix = ent.isExpired
        ? ' Your previous paid plan has expired and reverted to Free limits (existing data is preserved).'
        : '';
      throw new ForbiddenException(
        `Your ${ent.limits.displayName} plan allows up to ${ent.limits.maxActiveEvents} active ${ent.limits.maxActiveEvents === 1 ? 'event' : 'events'}.${expirySuffix}`,
      );
    }
    return ent;
  }

  async assertCanAddHouseholds(
    eventId: string,
    actorUserId: string,
    addingCount = 1,
  ): Promise<EffectiveEntitlements> {
    const ent = await this.resolveEventOwnerEntitlements(eventId, actorUserId);
    const currentCount = await this.prisma.guestHousehold.count({
      where: { eventId, deletedAt: null },
    });
    if (currentCount + addingCount > ent.limits.maxHouseholdsPerEvent) {
      const expirySuffix = ent.isExpired
        ? ' Your previous paid plan has expired and reverted to Free limits (existing guests remain safe).'
        : '';
      throw new ForbiddenException(
        `Your ${ent.limits.displayName} plan allows up to ${ent.limits.maxHouseholdsPerEvent} households per event.${expirySuffix}`,
      );
    }
    return ent;
  }

  async assertCanInviteCollaborator(eventId: string, actorUserId: string): Promise<EffectiveEntitlements> {
    const ent = await this.resolveEventOwnerEntitlements(eventId, actorUserId);
    const collabCount = await this.prisma.eventMember.count({
      where: { eventId, role: EventMemberRole.COLLABORATOR },
    });
    if (collabCount >= ent.limits.maxCollaborators) {
      const expirySuffix = ent.isExpired
        ? ' Your previous paid plan has expired and reverted to Free limits.'
        : '';
      throw new ForbiddenException(
        `Your ${ent.limits.displayName} plan allows up to ${ent.limits.maxCollaborators} ${ent.limits.maxCollaborators === 1 ? 'collaborator' : 'collaborators'} per event.${expirySuffix}`,
      );
    }
    return ent;
  }

  async getV2FeatureFlags(): Promise<Record<string, boolean>> {
    const keys = Object.values(V2_FEATURE_FLAG_KEYS);
    const rows = this.prisma.platformSetting?.findMany
      ? await this.prisma.platformSetting.findMany({
          where: { key: { in: keys } },
          select: { key: true, value: true },
        })
      : [];
    const map = new Map(rows.map((r) => [r.key, r.value === true]));
    return {
      [V2_FEATURE_FLAG_KEYS.CULTURAL_DECOUPLING]: map.get(V2_FEATURE_FLAG_KEYS.CULTURAL_DECOUPLING) ?? false,
      [V2_FEATURE_FLAG_KEYS.PLANNING_V2]: map.get(V2_FEATURE_FLAG_KEYS.PLANNING_V2) ?? false,
      [V2_FEATURE_FLAG_KEYS.MANUAL_VENDORS]: map.get(V2_FEATURE_FLAG_KEYS.MANUAL_VENDORS) ?? false,
      [V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS]: map.get(V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS) ?? false,
      [V2_FEATURE_FLAG_KEYS.CONTACT_INBOX]: map.get(V2_FEATURE_FLAG_KEYS.CONTACT_INBOX) ?? false,
      [V2_FEATURE_FLAG_KEYS.BUDGET_CALCULATOR]: map.get(V2_FEATURE_FLAG_KEYS.BUDGET_CALCULATOR) ?? false,
      [V2_FEATURE_FLAG_KEYS.EXPENSE_LEDGER]: map.get(V2_FEATURE_FLAG_KEYS.EXPENSE_LEDGER) ?? false,
      [V2_FEATURE_FLAG_KEYS.LIVE_BILLING]: map.get(V2_FEATURE_FLAG_KEYS.LIVE_BILLING) ?? false,
      [V2_FEATURE_FLAG_KEYS.AGENCY_WORKSPACE]: map.get(V2_FEATURE_FLAG_KEYS.AGENCY_WORKSPACE) ?? false,
      [V2_FEATURE_FLAG_KEYS.MARKETPLACE]: map.get(V2_FEATURE_FLAG_KEYS.MARKETPLACE) ?? false,
      [V2_FEATURE_FLAG_KEYS.AUTOMATION]: map.get(V2_FEATURE_FLAG_KEYS.AUTOMATION) ?? false,
      [V2_FEATURE_FLAG_KEYS.AI_ASSISTANT]: map.get(V2_FEATURE_FLAG_KEYS.AI_ASSISTANT) ?? false,
    };
  }

  async isFeatureEnabled(key: string): Promise<boolean> {
    if (!this.prisma.platformSetting?.findUnique) return false;
    const row = await this.prisma.platformSetting.findUnique({
      where: { key },
      select: { value: true },
    });
    return row?.value === true;
  }

  async assertCanUsePremiumTheme(eventId: string, actorUserId: string): Promise<EffectiveEntitlements> {
    const ent = await this.resolveEventOwnerEntitlements(eventId, actorUserId);
    if (!ent.limits.allowPremiumThemes) {
      const expirySuffix = ent.isExpired
        ? ' Your previous paid plan has expired and reverted to Free limits.'
        : '';
      throw new ForbiddenException(
        `Selected theme requires a Premium or Professional plan.${expirySuffix}`,
      );
    }
    return ent;
  }

  async assertCanUseCustomSlug(
    userId: string,
    desiredSlug?: string | null,
    existingSlug?: string | null,
  ): Promise<void> {
    if (!desiredSlug?.trim()) return;
    if (existingSlug && desiredSlug.trim().toLowerCase() === existingSlug.trim().toLowerCase()) {
      return;
    }
    const strict = await this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS);
    if (!strict) return;
    const ent = await this.resolveEntitlements(userId);
    if (!ent.limits.allowCustomSlug) {
      throw new ForbiddenException(
        `Custom branded invitation links require a plan with custom slug entitlements (current: ${ent.limits.displayName}).`,
      );
    }
  }

  async assertCanExportAdvancedReports(userId: string, format: string): Promise<void> {
    if (format !== 'xlsx' && format !== 'pdf') return;
    const strict = await this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS);
    if (!strict) return;
    const ent = await this.resolveEntitlements(userId);
    if (!ent.limits.allowAdvancedReports) {
      throw new ForbiddenException(
        `Excel and PDF report exports require a Premium or Professional plan (current: ${ent.limits.displayName}).`,
      );
    }
  }

  async assertCanSaveBudgetEstimate(eventId: string, actorUserId: string): Promise<void> {
    const strict = await this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS);
    if (!strict) return;
    const ent = await this.resolveEventOwnerEntitlements(eventId, actorUserId);
    const ownerRow = await this.prisma.user.findUnique({
      where: { id: ent.userId },
      select: { isGrandfathered: true },
    });
    const caps = getCommercialPlanCaps(
      ent.effectivePlanCode,
      ent.effectiveTier as any,
      Boolean(ownerRow?.isGrandfathered),
    );
    if (caps.maxBudgetEstimatesPerEvent < 0) return;
    const count = await this.prisma.budgetEstimate.count({
      where: { eventId, deletedAt: null },
    });
    if (count >= caps.maxBudgetEstimatesPerEvent) {
      throw new ForbiddenException(
        `Your ${ent.limits.displayName} plan allows up to ${caps.maxBudgetEstimatesPerEvent} saved budget scenario per event. Upgrade for unlimited scenarios.`,
      );
    }
  }

  async assertCanCreateExpense(eventId: string, actorUserId: string): Promise<void> {
    const strict = await this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS);
    if (!strict) return;
    const ent = await this.resolveEventOwnerEntitlements(eventId, actorUserId);
    const ownerRow = await this.prisma.user.findUnique({
      where: { id: ent.userId },
      select: { isGrandfathered: true },
    });
    const caps = getCommercialPlanCaps(
      ent.effectivePlanCode,
      ent.effectiveTier as any,
      Boolean(ownerRow?.isGrandfathered),
    );
    if (caps.maxExpenseItemsPerEvent < 0) return;
    const count = await this.prisma.expense.count({
      where: { eventId, deletedAt: null },
    });
    if (count >= caps.maxExpenseItemsPerEvent) {
      throw new ForbiddenException(
        `Your ${ent.limits.displayName} plan allows up to ${caps.maxExpenseItemsPerEvent} tracked expense items per event. Upgrade for unlimited tracking.`,
      );
    }
  }

  async assertCanUploadMedia(
    userId: string,
    fileSizeBytes: number,
    eventId?: string,
  ): Promise<EffectiveEntitlements> {
    const ent = eventId
      ? await this.resolveEventOwnerEntitlements(eventId, userId)
      : await this.resolveEntitlements(userId);
    const storageOwnerId = ent.userId;

    const aggregate = await this.prisma.mediaAsset.aggregate({
      where: {
        deletedAt: null,
        OR: [{ userId: storageOwnerId }, { event: { ownerId: storageOwnerId, deletedAt: null } }],
      },
      _sum: { sizeBytes: true },
    });
    const usedBytes = aggregate._sum.sizeBytes || 0;
    const limitBytes = ent.limits.maxMediaStorageMb * 1024 * 1024;
    if (usedBytes + fileSizeBytes > limitBytes) {
      const expirySuffix = ent.isExpired
        ? ' Existing photos remain safe, but new uploads require upgrading or freeing space.'
        : '';
      throw new ForbiddenException(
        `Your ${ent.limits.displayName} plan includes ${ent.limits.maxMediaStorageMb} MB photo storage.${expirySuffix}`,
      );
    }
    return ent;
  }

  async getUserSubscriptionSummary(userId: string) {
    const [
      ent,
      overrides,
      liveBillingEnabled,
      activeEvents,
      eventHouseholdCounts,
      eventCollabCounts,
      mediaAggregate,
      userBillingMeta,
      transactions,
    ] = await Promise.all([
      this.resolveEntitlements(userId),
      this.getDbPlanOverrides(),
      this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.LIVE_BILLING),
      this.prisma.event.count({
        where: {
          ownerId: userId,
          deletedAt: null,
          status: { not: EventStatus.ARCHIVED },
        },
      }),
      this.prisma.guestHousehold.groupBy({
        by: ['eventId'],
        where: {
          deletedAt: null,
          event: { ownerId: userId, deletedAt: null },
        },
        _count: { id: true },
      }),
      this.prisma.eventMember.groupBy({
        by: ['eventId'],
        where: {
          role: EventMemberRole.COLLABORATOR,
          event: { ownerId: userId, deletedAt: null },
        },
        _count: { id: true },
      }),
      this.prisma.mediaAsset.aggregate({
        where: {
          deletedAt: null,
          OR: [{ userId }, { event: { ownerId: userId, deletedAt: null } }],
        },
        _sum: { sizeBytes: true },
      }),
      this.prisma.user?.findUnique
        ? this.prisma.user.findUnique({
            where: { id: userId },
            select: { upgradeSource: true, isGrandfathered: true },
          })
        : Promise.resolve(null),
      this.prisma.paymentTransaction?.findMany
        ? this.prisma.paymentTransaction.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 20,
          })
        : Promise.resolve([]),
    ]);

    const recordedDefinition = this.mergePlanDefinition(ent.recordedPlanCode, overrides);
    const totalHouseholds = eventHouseholdCounts.reduce((acc, row) => acc + row._count.id, 0);
    const maxHouseholdsInEvent = eventHouseholdCounts.reduce(
      (max, row) => Math.max(max, row._count.id),
      0,
    );
    const maxCollaboratorsInEvent = eventCollabCounts.reduce(
      (max, row) => Math.max(max, row._count.id),
      0,
    );
    const storageUsedBytes = mediaAggregate._sum.sizeBytes || 0;
    const storageUsedMb = Number((storageUsedBytes / (1024 * 1024)).toFixed(2));

    const allowedUpgradeCodes = getAllowedUpgradePlans(ent.recordedPlanCode, ent.isExpired);
    const allowedUpgrades = allowedUpgradeCodes.map((code) => this.mergePlanDefinition(code, overrides));

    const isOverLimitAfterExpiry =
      ent.isExpired &&
      (activeEvents > ent.limits.maxActiveEvents ||
        maxHouseholdsInEvent > ent.limits.maxHouseholdsPerEvent ||
        maxCollaboratorsInEvent > ent.limits.maxCollaborators ||
        storageUsedMb > ent.limits.maxMediaStorageMb);

    return {
      mvpPreviewMode: !liveBillingEnabled,
      liveBillingEnabled,
      gatewayMode: this.gateway?.getGatewayMode() || 'SANDBOX',
      planCode: ent.recordedPlanCode,
      effectivePlanCode: ent.effectivePlanCode,
      tier: ent.effectiveTier,
      upgradeSource: userBillingMeta?.upgradeSource || UpgradeSource.PREVIEW,
      isGrandfathered: Boolean(userBillingMeta?.isGrandfathered),
      recordedPlan: recordedDefinition,
      effectivePlan: ent.definition,
      status: ent.status,
      isExpired: ent.isExpired,
      isReadOnlyOverLimit: isOverLimitAfterExpiry,
      activatedAt: ent.activatedAt,
      expiresAt: ent.expiresAt,
      autoRenew: ent.autoRenew,
      usage: {
        activeEvents,
        totalHouseholds,
        maxHouseholdsInEvent,
        maxCollaboratorsInEvent,
        storageUsedBytes,
        storageUsedMb,
      },
      limits: ent.limits,
      allowedUpgrades,
      transactions: transactions.map((tx: any) => ({
        ...tx,
        amountInr: Number(tx.amountInr),
        refundAmountInr: tx.refundAmountInr !== null ? Number(tx.refundAmountInr) : null,
      })),
    };
  }

  async previewUpgrade(userId: string, targetPlanCode: SubscriptionPlanCode) {
    const ent = await this.resolveEntitlements(userId);
    if (ent.recordedPlanCode === targetPlanCode && !ent.isExpired) {
      throw new BadRequestException(`You are already on the ${ent.definition.displayName} plan`);
    }

    const allowed = getAllowedUpgradePlans(ent.recordedPlanCode, ent.isExpired);
    if (!allowed.includes(targetPlanCode)) {
      throw new BadRequestException(
        `Cannot switch from ${ent.recordedPlanCode} (${ent.status}) to ${targetPlanCode}`,
      );
    }

    const targetDef = SUBSCRIPTION_PLAN_CATALOG[targetPlanCode];
    const now = new Date();
    const expiresAt = calculatePlanExpiryDate(targetPlanCode, now);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        planTier: targetDef.tier as PlanTier,
        subscriptionPlanCode: targetPlanCode,
        subscriptionStatus: 'ACTIVE',
        subscriptionActivatedAt: now,
        subscriptionExpiresAt: expiresAt,
        subscriptionAutoRenew: false,
        upgradeSource: UpgradeSource.PREVIEW,
      },
    });

    if (this.prisma.subscriptionRecord?.create) {
      await this.prisma.subscriptionRecord.create({
        data: {
          id: crypto.randomUUID(),
          userId,
          planCode: targetPlanCode,
          tier: targetDef.tier as PlanTier,
          upgradeSource: UpgradeSource.PREVIEW,
          status: SubscriptionRecordStatus.ACTIVE,
          isGrandfathered: false,
          amountInr: new Prisma.Decimal('0.00'),
          currency: 'INR',
          activatedAt: now,
          expiresAt,
          autoRenew: false,
          notes: 'MVP Preview Mode upgrade — no payment collected',
        },
      });
    }

    await this.audit.log({
      actorUserId: userId,
      action: 'SUBSCRIPTION_PREVIEW_UPGRADED',
      entityType: 'User',
      entityId: userId,
      metadata: {
        fromPlanCode: ent.recordedPlanCode,
        fromStatus: ent.status,
        toPlanCode: targetPlanCode,
        priceInr: targetDef.priceInr,
        billingType: targetDef.billingType,
        expiresAt: expiresAt?.toISOString() ?? null,
        upgradeSource: 'PREVIEW',
        mvpPreviewMode: true,
      },
    });

    const summary = await this.getUserSubscriptionSummary(userId);
    return {
      ...summary,
      mvpPreviewNotice: `${targetDef.displayName} activated in MVP Preview Mode. No payment was collected.`,
    };
  }

  private generateInvoiceNumber(txId: string, when: Date): string {
    const ym = `${when.getUTCFullYear()}${String(when.getUTCMonth() + 1).padStart(2, '0')}`;
    const short = txId.replace(/-/g, '').slice(0, 8);
    return formatInvoiceNumber(ym, short);
  }

  async createCheckoutOrder(userId: string, dto: CreateCheckoutDto) {
    const liveEnabled = await this.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.LIVE_BILLING);
    if (!liveEnabled) {
      throw new ForbiddenException(
        'Gateway checkout is currently disabled. Enable v2.liveBilling in Platform Settings or use MVP Preview Mode.',
      );
    }
    if (!this.gateway) {
      throw new BadRequestException('Payment gateway service is unavailable');
    }

    const ent = await this.resolveEntitlements(userId);
    const targetPlanCode = dto.targetPlanCode;
    const allowed = getAllowedUpgradePlans(ent.recordedPlanCode, ent.isExpired);
    if (!allowed.includes(targetPlanCode)) {
      throw new BadRequestException(
        `Cannot initiate checkout from ${ent.recordedPlanCode} (${ent.status}) to ${targetPlanCode}`,
      );
    }

    const planDef = SUBSCRIPTION_PLAN_CATALOG[targetPlanCode];
    if (!planDef || planDef.priceInr <= 0) {
      throw new BadRequestException('Selected plan does not require gateway payment');
    }

    const idempotencyKey =
      dto.idempotencyKey?.trim() || `${userId}:${targetPlanCode}:${crypto.randomUUID()}`;
    const existingByKey = await this.prisma.paymentTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existingByKey && existingByKey.userId === userId) {
      return {
        transactionId: existingByKey.id,
        gateway: existingByKey.gateway,
        gatewayMode: existingByKey.gatewayMode,
        keyId: this.gateway.getKeyId(),
        gatewayOrderId: existingByKey.gatewayOrderId,
        amountPaise: existingByKey.amountPaise,
        amountInr: Number(existingByKey.amountInr),
        currency: existingByKey.currency,
        planCode: existingByKey.planCode,
        planName: planDef.displayName,
        taxNote: 'Tax-inclusive INR',
      };
    }

    const amountPaise = Math.round(planDef.priceInr * 100);
    const order = await this.gateway.createOrder({
      amountPaise,
      currency: 'INR',
      receipt: `hu_${targetPlanCode}_${Date.now()}`,
      notes: { userId, planCode: targetPlanCode },
    });

    const recordId = crypto.randomUUID();
    const txId = crypto.randomUUID();

    await this.prisma.$transaction(async (tx) => {
      await tx.subscriptionRecord.create({
        data: {
          id: recordId,
          userId,
          planCode: targetPlanCode,
          tier: planDef.tier as PlanTier,
          upgradeSource: UpgradeSource.GATEWAY,
          status: SubscriptionRecordStatus.PENDING_PAYMENT,
          amountInr: new Prisma.Decimal(planDef.priceInr.toFixed(2)),
          currency: 'INR',
          autoRenew: targetPlanCode !== 'SINGLE_EVENT_PASS',
        },
      });
      await tx.paymentTransaction.create({
        data: {
          id: txId,
          subscriptionRecordId: recordId,
          userId,
          planCode: targetPlanCode,
          gateway: order.gateway,
          gatewayMode: order.gatewayMode,
          gatewayOrderId: order.orderId,
          idempotencyKey,
          amountInr: new Prisma.Decimal(planDef.priceInr.toFixed(2)),
          amountPaise: order.amountPaise,
          currency: order.currency,
          status: PaymentTransactionStatus.PENDING,
          rawMetadata: { taxInclusive: true },
        },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      action: 'BILLING_CHECKOUT_INITIATED',
      entityType: 'PaymentTransaction',
      entityId: txId,
      metadata: {
        planCode: targetPlanCode,
        amountInr: planDef.priceInr,
        gatewayOrderId: order.orderId,
        gatewayMode: order.gatewayMode,
      },
    });

    return {
      transactionId: txId,
      gateway: order.gateway,
      gatewayMode: order.gatewayMode,
      keyId: order.keyId,
      gatewayOrderId: order.orderId,
      amountPaise: order.amountPaise,
      amountInr: planDef.priceInr,
      currency: order.currency,
      planCode: targetPlanCode,
      planName: planDef.displayName,
      taxNote: 'Tax-inclusive INR',
    };
  }

  private async activateCapturedTransaction(params: {
    txId: string;
    gatewayPaymentId: string;
    rawMetadata?: Record<string, unknown>;
    actorUserId?: string | null;
  }) {
    const existing = await this.prisma.paymentTransaction.findUniqueOrThrow({
      where: { id: params.txId },
    });

    if (existing.status === PaymentTransactionStatus.CAPTURED) {
      return { alreadyCaptured: true, transaction: existing };
    }
    if (existing.status === PaymentTransactionStatus.REFUNDED) {
      throw new BadRequestException('Cannot capture an already refunded transaction');
    }

    const planCode = existing.planCode as SubscriptionPlanCode;
    const planDef = SUBSCRIPTION_PLAN_CATALOG[planCode];
    const now = new Date();
    const expiresAt = calculatePlanExpiryDate(planCode, now);
    const invoiceNumber = existing.invoiceNumber || this.generateInvoiceNumber(existing.id, now);

    const updatedTx = await this.prisma.$transaction(async (tx) => {
      const cap = await tx.paymentTransaction.update({
        where: { id: existing.id },
        data: {
          status: PaymentTransactionStatus.CAPTURED,
          gatewayPaymentId: params.gatewayPaymentId,
          invoiceNumber,
          capturedAt: now,
          ...(params.rawMetadata ? { rawMetadata: params.rawMetadata as Prisma.InputJsonValue } : {}),
        },
      });

      if (existing.subscriptionRecordId) {
        await tx.subscriptionRecord.update({
          where: { id: existing.subscriptionRecordId },
          data: {
            status: SubscriptionRecordStatus.ACTIVE,
            activatedAt: now,
            expiresAt,
          },
        });
      }

      await tx.user.update({
        where: { id: existing.userId },
        data: {
          planTier: planDef.tier as PlanTier,
          subscriptionPlanCode: planCode,
          subscriptionStatus: 'ACTIVE',
          subscriptionActivatedAt: now,
          subscriptionExpiresAt: expiresAt,
          subscriptionAutoRenew: planCode !== 'SINGLE_EVENT_PASS',
          upgradeSource: UpgradeSource.GATEWAY,
          isGrandfathered: false,
        },
      });

      return cap;
    });

    await this.audit.log({
      actorUserId: params.actorUserId ?? existing.userId,
      action: 'BILLING_PAYMENT_CAPTURED',
      entityType: 'PaymentTransaction',
      entityId: existing.id,
      metadata: {
        planCode,
        amountInr: Number(existing.amountInr),
        gatewayOrderId: existing.gatewayOrderId,
        gatewayPaymentId: params.gatewayPaymentId,
        invoiceNumber,
        upgradeSource: 'GATEWAY',
      },
    });

    return { alreadyCaptured: false, transaction: updatedTx };
  }

  async verifyCheckoutPayment(userId: string, dto: VerifyCheckoutDto) {
    if (!this.gateway) {
      throw new BadRequestException('Payment gateway service is unavailable');
    }
    const tx = await this.prisma.paymentTransaction.findFirst({
      where: { id: dto.transactionId, userId },
    });
    if (!tx) throw new NotFoundException('Payment transaction not found');
    if (tx.gatewayOrderId !== dto.razorpayOrderId) {
      throw new BadRequestException('Order ID mismatch on payment verification');
    }

    const valid = this.gateway.verifyPaymentSignature(
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );
    if (!valid) {
      await this.prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: PaymentTransactionStatus.FAILED,
          failureReason: 'Invalid HMAC signature during checkout verification',
        },
      });
      await this.audit.log({
        actorUserId: userId,
        action: 'BILLING_SIGNATURE_REJECTED',
        entityType: 'PaymentTransaction',
        entityId: tx.id,
      });
      throw new BadRequestException('Payment signature verification failed');
    }

    const res = await this.activateCapturedTransaction({
      txId: tx.id,
      gatewayPaymentId: dto.razorpayPaymentId,
      rawMetadata: { verifiedVia: 'CHECKOUT_CALLBACK' },
      actorUserId: userId,
    });
    const summary = await this.getUserSubscriptionSummary(userId);
    return {
      ...summary,
      idempotent: res.alreadyCaptured,
      invoiceNumber: res.transaction.invoiceNumber,
      transactionId: res.transaction.id,
    };
  }

  async handleRazorpayWebhook(
    rawBody: Buffer | string,
    signatureHeader: string | undefined,
    payload: Record<string, any>,
    eventIdHeader?: string,
  ) {
    if (!this.gateway) {
      throw new BadRequestException('Payment gateway service is unavailable');
    }
    const rawStr = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
    const payloadHash = crypto.createHash('sha256').update(rawStr).digest('hex');
    const eventType = String(payload?.event || 'unknown');
    const paymentEntity = payload?.payload?.payment?.entity;
    const refundEntity = payload?.payload?.refund?.entity;
    const derivedEventId =
      eventIdHeader?.trim() ||
      String(payload?.id || '') ||
      `${eventType}:${paymentEntity?.id || refundEntity?.id || payloadHash.slice(0, 16)}`;

    const signatureValid = this.gateway.verifyWebhookSignature(rawBody, signatureHeader);
    if (!signatureValid) {
      await this.prisma.gatewayWebhookEvent
        .create({
          data: {
            id: crypto.randomUUID(),
            gateway: 'RAZORPAY',
            eventId: `invalid_${crypto.randomUUID()}`,
            eventType,
            signatureValid: false,
            payloadHash,
            status: 'REJECTED_INVALID_SIGNATURE',
            errorMessage: 'X-Razorpay-Signature verification failed',
          },
        })
        .catch(() => {});
      throw new BadRequestException('Invalid Razorpay webhook signature');
    }

    const duplicate = await this.prisma.gatewayWebhookEvent.findUnique({
      where: { eventId: derivedEventId },
    });
    if (duplicate) {
      return { ok: true, idempotent: true, eventId: derivedEventId };
    }

    let webhookStatus = 'PROCESSED';
    let errorMessage: string | null = null;

    try {
      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        const orderId = String(paymentEntity?.order_id || payload?.payload?.order?.entity?.id || '');
        const paymentId = String(paymentEntity?.id || '');
        const paidPaise = Number(paymentEntity?.amount ?? 0);
        const paidCurrency = String(paymentEntity?.currency || 'INR').toUpperCase();

        const tx = await this.prisma.paymentTransaction.findUnique({
          where: { gatewayOrderId: orderId },
        });
        if (!tx) {
          webhookStatus = 'IGNORED_UNKNOWN_ORDER';
        } else if (paidPaise !== tx.amountPaise || paidCurrency !== tx.currency) {
          webhookStatus = 'REJECTED_AMOUNT_MISMATCH';
          errorMessage = `Expected ${tx.amountPaise} ${tx.currency}, received ${paidPaise} ${paidCurrency}`;
          await this.prisma.paymentTransaction.update({
            where: { id: tx.id },
            data: {
              status: PaymentTransactionStatus.FAILED,
              failureReason: errorMessage,
            },
          });
          await this.audit.log({
            actorUserId: tx.userId,
            action: 'BILLING_AMOUNT_MISMATCH_REJECTED',
            entityType: 'PaymentTransaction',
            entityId: tx.id,
            metadata: { expectedPaise: tx.amountPaise, paidPaise, paidCurrency },
          });
        } else {
          await this.activateCapturedTransaction({
            txId: tx.id,
            gatewayPaymentId: paymentId || `pay_wh_${crypto.randomBytes(6).toString('hex')}`,
            rawMetadata: { verifiedVia: 'WEBHOOK', eventType },
          });
        }
      } else if (eventType === 'payment.failed') {
        const orderId = String(paymentEntity?.order_id || '');
        const tx = orderId
          ? await this.prisma.paymentTransaction.findUnique({ where: { gatewayOrderId: orderId } })
          : null;
        if (tx && tx.status === PaymentTransactionStatus.PENDING) {
          await this.prisma.paymentTransaction.update({
            where: { id: tx.id },
            data: {
              status: PaymentTransactionStatus.FAILED,
              failureReason: String(paymentEntity?.error_description || 'Payment failed at gateway'),
            },
          });
          if (tx.subscriptionRecordId) {
            await this.prisma.subscriptionRecord.update({
              where: { id: tx.subscriptionRecordId },
              data: { status: SubscriptionRecordStatus.CANCELLED },
            });
          }
        }
      } else if (eventType === 'refund.processed') {
        const paymentId = String(refundEntity?.payment_id || paymentEntity?.id || '');
        const tx = paymentId
          ? await this.prisma.paymentTransaction.findFirst({ where: { gatewayPaymentId: paymentId } })
          : null;
        if (tx && tx.status === PaymentTransactionStatus.CAPTURED) {
          const refundPaise = Number(refundEntity?.amount ?? tx.amountPaise);
          await this.refundTransaction(
            tx.id,
            tx.userId,
            refundPaise / 100,
            'Refund processed via Razorpay webhook',
          );
        }
      }
    } catch (err) {
      webhookStatus = 'ERROR';
      errorMessage = err instanceof Error ? err.message : 'Webhook handling error';
    }

    await this.prisma.gatewayWebhookEvent.create({
      data: {
        id: crypto.randomUUID(),
        gateway: 'RAZORPAY',
        eventId: derivedEventId,
        eventType,
        signatureValid: true,
        payloadHash,
        status: webhookStatus,
        errorMessage,
      },
    });

    if (webhookStatus === 'REJECTED_AMOUNT_MISMATCH') {
      throw new BadRequestException(errorMessage || 'Amount mismatch on payment webhook');
    }

    return { ok: true, idempotent: false, eventId: derivedEventId, status: webhookStatus };
  }

  async simulateSandboxOutcome(userId: string, dto: SandboxSimulateDto) {
    if (!this.gateway || this.gateway.getGatewayMode() !== 'SANDBOX') {
      throw new ForbiddenException('Sandbox simulation is only permitted in SANDBOX gateway mode');
    }
    const tx = await this.prisma.paymentTransaction.findFirst({
      where: { id: dto.transactionId, userId },
    });
    if (!tx) throw new NotFoundException('Transaction not found');

    const paymentId = `pay_sbx_${crypto.randomBytes(6).toString('hex')}`;
    if (dto.scenario === 'success') {
      const signature = this.gateway.signSandboxCheckout(tx.gatewayOrderId, paymentId);
      return this.verifyCheckoutPayment(userId, {
        transactionId: tx.id,
        razorpayOrderId: tx.gatewayOrderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
      });
    }

    const webhookEventId = `evt_sbx_${crypto.randomBytes(6).toString('hex')}`;
    const bodyObj =
      dto.scenario === 'failure'
        ? {
            id: webhookEventId,
            event: 'payment.failed',
            payload: {
              payment: {
                entity: {
                  id: paymentId,
                  order_id: tx.gatewayOrderId,
                  amount: tx.amountPaise,
                  currency: tx.currency,
                  error_description: 'Simulated sandbox card decline',
                },
              },
            },
          }
        : dto.scenario === 'mismatched_amount'
          ? {
              id: webhookEventId,
              event: 'payment.captured',
              payload: {
                payment: {
                  entity: {
                    id: paymentId,
                    order_id: tx.gatewayOrderId,
                    amount: 100, // tampered mismatch (INR 1 instead of full plan price)
                    currency: tx.currency,
                  },
                },
              },
            }
          : {
              id: `evt_dup_${tx.gatewayOrderId}`,
              event: 'payment.captured',
              payload: {
                payment: {
                  entity: {
                    id: paymentId,
                    order_id: tx.gatewayOrderId,
                    amount: tx.amountPaise,
                    currency: tx.currency,
                  },
                },
              },
            };

    const raw = JSON.stringify(bodyObj);
    const sig = this.gateway.signSandboxWebhook(raw);
    if (dto.scenario === 'duplicate_webhook') {
      await this.handleRazorpayWebhook(raw, sig, bodyObj, bodyObj.id);
      const second = await this.handleRazorpayWebhook(raw, sig, bodyObj, bodyObj.id);
      const summary = await this.getUserSubscriptionSummary(userId);
      return { ...summary, idempotentReplay: second.idempotent };
    }

    return this.handleRazorpayWebhook(raw, sig, bodyObj, bodyObj.id);
  }

  async cancelAutoRenew(userId: string) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { subscriptionAutoRenew: false },
      select: { subscriptionPlanCode: true, subscriptionExpiresAt: true },
    });
    await this.audit.log({
      actorUserId: userId,
      action: 'SUBSCRIPTION_AUTORENEW_CANCELLED',
      entityType: 'User',
      entityId: userId,
      metadata: {
        planCode: updated.subscriptionPlanCode,
        expiresAt: updated.subscriptionExpiresAt?.toISOString() ?? null,
      },
    });
    return this.getUserSubscriptionSummary(userId);
  }

  async getInvoice(userId: string, txId: string) {
    const tx = await this.prisma.paymentTransaction.findFirst({
      where: { id: txId, userId },
      include: { user: { select: { fullName: true, email: true } } },
    });
    if (!tx) throw new NotFoundException('Invoice transaction not found');
    const planDef = SUBSCRIPTION_PLAN_CATALOG[tx.planCode as SubscriptionPlanCode];
    const taxBreakdown = buildInrTaxInclusiveReceiptBreakdown(Number(tx.amountInr));
    return {
      transactionId: tx.id,
      invoiceNumber: tx.invoiceNumber || `PENDING-${tx.id.slice(0, 8).toUpperCase()}`,
      status: tx.status,
      gateway: tx.gateway,
      gatewayMode: tx.gatewayMode,
      gatewayOrderId: tx.gatewayOrderId,
      gatewayPaymentId: tx.gatewayPaymentId,
      customerName: tx.user.fullName,
      customerEmail: tx.user.email,
      planCode: tx.planCode,
      planName: planDef?.displayName || tx.planCode,
      issuedAt: (tx.capturedAt || tx.createdAt).toISOString(),
      ...taxBreakdown,
      refundAmountInr: tx.refundAmountInr !== null ? Number(tx.refundAmountInr) : null,
      refundReason: tx.refundReason,
    };
  }

  async refundTransaction(
    txId: string,
    actorUserId: string,
    refundAmountInr: number,
    reason: string,
  ) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { id: txId },
      include: { user: { select: { id: true, isGrandfathered: true } } },
    });
    if (!tx) throw new NotFoundException('Transaction not found');
    if (tx.status !== PaymentTransactionStatus.CAPTURED) {
      throw new BadRequestException('Only CAPTURED transactions can be refunded');
    }
    const maxRefund = Number(tx.amountInr);
    if (refundAmountInr <= 0 || refundAmountInr > maxRefund) {
      throw new BadRequestException(`Refund amount must be between 0.01 and INR ${maxRefund}`);
    }

    const now = new Date();
    await this.prisma.$transaction(async (db) => {
      await db.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: PaymentTransactionStatus.REFUNDED,
          refundAmountInr: new Prisma.Decimal(refundAmountInr.toFixed(2)),
          refundReason: reason.trim(),
          refundedAt: now,
        },
      });
      if (tx.subscriptionRecordId) {
        await db.subscriptionRecord.update({
          where: { id: tx.subscriptionRecordId },
          data: { status: SubscriptionRecordStatus.REFUNDED, cancelledAt: now },
        });
      }
      if (!tx.user.isGrandfathered) {
        await db.user.update({
          where: { id: tx.userId },
          data: {
            planTier: PlanTier.FREE,
            subscriptionPlanCode: 'FREE',
            subscriptionStatus: 'ACTIVE',
            subscriptionExpiresAt: null,
            subscriptionAutoRenew: false,
          },
        });
      }
    });

    await this.audit.log({
      actorUserId,
      action: 'BILLING_TRANSACTION_REFUNDED',
      entityType: 'PaymentTransaction',
      entityId: tx.id,
      metadata: { refundAmountInr, reason: reason.trim(), targetUserId: tx.userId },
    });

    return { refunded: true, transactionId: tx.id, refundAmountInr };
  }
}

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List public subscription plans and one-time Single Event Pass' })
  getPlans() {
    return this.subscriptionsService.getPublicPricingCatalog();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user subscription state, usage, and allowed upgrades' })
  getMySubscription(@CurrentUser() user: AuthUser) {
    return this.subscriptionsService.getUserSubscriptionSummary(user.id);
  }

  @Post('upgrade')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Preview-upgrade or renew subscription plan (MVP Preview Mode, no charge)' })
  upgradePreview(@CurrentUser() user: AuthUser, @Body() dto: UpgradeSubscriptionDto) {
    return this.subscriptionsService.previewUpgrade(user.id, dto.targetPlanCode);
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initialize server-authoritative Razorpay order when v2.liveBilling is enabled' })
  createCheckout(@CurrentUser() user: AuthUser, @Body() dto: CreateCheckoutDto) {
    return this.subscriptionsService.createCheckoutOrder(user.id, dto);
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Razorpay HMAC payment signature and activate subscription idempotently' })
  verifyCheckout(@CurrentUser() user: AuthUser, @Body() dto: VerifyCheckoutDto) {
    return this.subscriptionsService.verifyCheckoutPayment(user.id, dto);
  }

  @Post('sandbox/simulate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Simulate signed Razorpay sandbox scenarios (disabled in live mode)' })
  simulateSandbox(@CurrentUser() user: AuthUser, @Body() dto: SandboxSimulateDto) {
    return this.subscriptionsService.simulateSandboxOutcome(user.id, dto);
  }

  @Post('cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disable automatic renewal while preserving remaining validity' })
  cancelAutoRenew(@CurrentUser() user: AuthUser) {
    return this.subscriptionsService.cancelAutoRenew(user.id);
  }

  @Get('invoices/:txId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get tax-inclusive INR receipt/invoice for a payment transaction' })
  getInvoice(@CurrentUser() user: AuthUser, @Param('txId') txId: string) {
    return this.subscriptionsService.getInvoice(user.id, txId);
  }
}

@ApiTags('Billing Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post('razorpay')
  @ApiOperation({ summary: 'Signed Razorpay webhook receiver with replay & amount mismatch checks' })
  handleRazorpayWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') eventIdHeader?: string,
  ) {
    const rawBody = req.rawBody || JSON.stringify(req.body || {});
    return this.subscriptionsService.handleRazorpayWebhook(
      rawBody,
      signature,
      req.body || {},
      eventIdHeader,
    );
  }
}

@Global()
@Module({
  controllers: [SubscriptionsController, WebhooksController],
  providers: [RazorpayGatewayService, SubscriptionsService],
  exports: [RazorpayGatewayService, SubscriptionsService],
})
export class SubscriptionsModule {}
