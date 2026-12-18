import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Global,
  Injectable,
  Module,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventStatus, EventMemberRole, PlanTier } from '@prisma/client';
import {
  SUBSCRIPTION_PLAN_CATALOG,
  SubscriptionPlanCode,
  SubscriptionPlanDefinition,
  V2_FEATURE_FLAG_KEYS,
  calculatePlanExpiryDate,
  getAllowedUpgradePlans,
  inferPlanCodeFromTier,
} from '@utsavly/shared';
import { IsIn } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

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
    const overrides = await this.getDbPlanOverrides();
    const free = this.mergePlanDefinition('FREE', overrides);
    const premium = this.mergePlanDefinition('PREMIUM_ANNUAL', overrides);
    const professional = this.mergePlanDefinition('PROFESSIONAL_ANNUAL', overrides);
    const eventPass = this.mergePlanDefinition('SINGLE_EVENT_PASS', overrides);

    return {
      mvpPreviewMode: true,
      notice:
        'MVP Preview Mode: New accounts always start Free. Subscription selection activates preview entitlements without payment collection.',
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
    const [user, overrides] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          id: true,
          planTier: true,
          subscriptionPlanCode: true,
          subscriptionStatus: true,
          subscriptionActivatedAt: true,
          subscriptionExpiresAt: true,
          subscriptionAutoRenew: true,
        },
      }),
      this.getDbPlanOverrides(),
    ]);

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

  async assertCanCreateEvent(userId: string): Promise<EffectiveEntitlements> {
    const ent = await this.resolveEntitlements(userId);
    const currentCount = await this.prisma.event.count({
      where: {
        ownerId: userId,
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
    const [ent, overrides, activeEvents, eventHouseholdCounts, eventCollabCounts, mediaAggregate] =
      await Promise.all([
        this.resolveEntitlements(userId),
        this.getDbPlanOverrides(),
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
      mvpPreviewMode: true,
      planCode: ent.recordedPlanCode,
      effectivePlanCode: ent.effectivePlanCode,
      tier: ent.effectiveTier,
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
      },
    });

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
        mvpPreviewMode: true,
      },
    });

    const summary = await this.getUserSubscriptionSummary(userId);
    return {
      ...summary,
      mvpPreviewNotice: `${targetDef.displayName} activated in MVP Preview Mode. No payment was collected.`,
    };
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
}

@Global()
@Module({
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
