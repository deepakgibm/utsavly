import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlanTier, PricingAddon, PricingPlan, Prisma } from '@prisma/client';
import {
  PRICING_ADDONS_SEED,
  VERSIONED_PRICING_PLANS,
  calculatePriceBreakdown,
} from '@utsavly/shared';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import {
  AdminCreateRefundDto,
  AdminGrantEntitlementDto,
  AdminUpdateAddonDto,
  AdminUpdatePricingPlanDto,
  CreatePaymentOrderDto,
  VerifyPaymentDto,
} from './dto/payments.dto';

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function generateOrderNumber(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `UTS-${stamp}-${rand}`;
}

function generateInvoiceNumber(): string {
  const year = new Date().getUTCFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-${year}-${rand}`;
}

@Injectable()
export class PaymentsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsService.name);
  private razorpayClient: Razorpay | null = null;
  private seeded = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async onModuleInit() {
    try {
      await this.ensurePricingSeeded();
    } catch (err) {
      this.logger.warn(
        `Pricing v2 seed deferred on startup: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  getPaymentsConfig() {
    const keyId = (this.config.get<string>('RAZORPAY_KEY_ID') || '').trim();
    const keySecret = (this.config.get<string>('RAZORPAY_KEY_SECRET') || '').trim();
    const webhookSecret = (this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') || '').trim();
    const environment = (this.config.get<string>('RAZORPAY_ENVIRONMENT') || 'test').trim();
    const paymentsEnabledRaw = (this.config.get<string>('PAYMENTS_ENABLED') || '').trim().toLowerCase();
    const sandboxFlagRaw = (this.config.get<string>('RAZORPAY_LOCAL_SANDBOX') || '').trim().toLowerCase();
    const gstEnabledRaw = (this.config.get<string>('GST_ENABLED') || '').trim().toLowerCase();
    const gstInclusiveRaw = (this.config.get<string>('GST_INCLUSIVE') || 'true').trim().toLowerCase();
    const gstRateRaw = Number(this.config.get<string>('GST_RATE_PERCENT') || '18');

    const paymentsEnabled =
      paymentsEnabledRaw === 'true' || paymentsEnabledRaw === '1' || paymentsEnabledRaw === 'yes';
    const isProduction = process.env.NODE_ENV === 'production';
    const razorpayConfigured = Boolean(keyId && keySecret);
    const sandboxRequested =
      sandboxFlagRaw === 'true' || sandboxFlagRaw === '1' || sandboxFlagRaw === 'yes';
    const sandboxMode =
      !isProduction &&
      environment !== 'live' &&
      paymentsEnabled &&
      sandboxRequested &&
      !razorpayConfigured;
    const gstEnabled = gstEnabledRaw === 'true' || gstEnabledRaw === '1' || gstEnabledRaw === 'yes';
    const gstInclusive = gstInclusiveRaw !== 'false' && gstInclusiveRaw !== '0' && gstInclusiveRaw !== 'no';
    const gstRatePercent = Number.isFinite(gstRateRaw) && gstRateRaw >= 0 ? gstRateRaw : 18;

    return {
      keyId,
      keySecret,
      webhookSecret,
      environment: environment === 'live' ? 'live' : 'test',
      paymentsEnabled,
      razorpayConfigured,
      sandboxMode,
      gstEnabled,
      gstInclusive,
      gstRatePercent,
    };
  }

  private getRazorpayClient(): Razorpay {
    const { keyId, keySecret } = this.getPaymentsConfig();
    if (!keyId || !keySecret) {
      throw new ServiceUnavailableException(
        'Razorpay payment gateway is not configured on this server yet. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
      );
    }
    if (!this.razorpayClient) {
      this.razorpayClient = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });
    }
    return this.razorpayClient;
  }

  async ensurePricingSeeded() {
    if (this.seeded) return;

    for (const plan of VERSIONED_PRICING_PLANS) {
      await this.prisma.pricingPlan.upsert({
        where: { code: plan.code },
        create: {
          code: plan.code,
          basePlanCode: plan.basePlanCode,
          version: plan.version,
          tier: plan.tier as PlanTier,
          displayName: plan.displayName,
          subtitle: plan.subtitle,
          description: plan.description,
          priceInr: plan.priceInr,
          currency: 'INR',
          billingType: plan.billingType,
          billingLabel: plan.billingLabel,
          validityDays: plan.validityDays,
          validityMonths: plan.validityMonths,
          maxActiveEvents: plan.maxActiveEvents,
          maxHouseholdsPerEvent: plan.maxHouseholdsPerEvent,
          maxCollaborators: plan.maxCollaborators,
          maxMediaStorageMb: plan.maxMediaStorageMb,
          allowPremiumThemes: plan.allowPremiumThemes,
          allowCustomSlug: plan.allowCustomSlug,
          allowAdvancedReports: plan.allowAdvancedReports,
          allowCustomBranding: plan.allowCustomBranding,
          allowSaveTheDate: plan.allowSaveTheDate,
          isRecommended: plan.isRecommended,
          isGrandfathered: plan.isGrandfathered,
          isPublic: plan.isPublic,
          isActive: plan.isActive,
          ctaLabel: plan.ctaLabel,
          features: plan.features as unknown as Prisma.InputJsonValue,
          sortOrder: plan.sortOrder,
        },
        update: {},
      });
    }

    for (const addon of PRICING_ADDONS_SEED) {
      await this.prisma.pricingAddon.upsert({
        where: { code: addon.code },
        create: {
          code: addon.code,
          displayName: addon.displayName,
          description: addon.description,
          priceInr: addon.priceInr,
          currency: 'INR',
          addonType: addon.addonType,
          grantAmount: addon.grantAmount,
          applicablePlans: addon.applicablePlans as unknown as Prisma.InputJsonValue,
          validityDays: addon.validityDays,
          isActive: addon.isActive,
          sortOrder: addon.sortOrder,
        },
        update: {},
      });
    }

    this.seeded = true;
  }

  async getPublicCatalogV2() {
    await this.ensurePricingSeeded();
    const cfg = this.getPaymentsConfig();
    const [plans, addons] = await Promise.all([
      this.prisma.pricingPlan.findMany({
        where: { isPublic: true, isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.pricingAddon.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
    ]);

    const mainPlans = plans.filter((p) => p.basePlanCode !== 'SINGLE_EVENT_PASS');
    const eventPass = plans.find((p) => p.basePlanCode === 'SINGLE_EVENT_PASS') || null;

    return {
      currency: 'INR',
      paymentsEnabled: cfg.paymentsEnabled && (cfg.razorpayConfigured || cfg.sandboxMode),
      razorpayConfigured: cfg.razorpayConfigured,
      sandboxMode: cfg.sandboxMode,
      environment: cfg.environment,
      gst: {
        enabled: cfg.gstEnabled,
        inclusive: cfg.gstInclusive,
        ratePercent: cfg.gstRatePercent,
      },
      mainPlans,
      eventPass,
      plans,
      addons,
    };
  }

  computeOrderExpiryDate(
    validityMonths: number | null,
    validityDays: number | null,
    fromDate: Date = new Date(),
  ): Date | null {
    if (validityMonths && validityMonths > 0) {
      const d = new Date(fromDate.getTime());
      const targetDay = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + validityMonths);
      const maxDays = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(targetDay, maxDays));
      return d;
    }
    if (validityDays && validityDays > 0) {
      return new Date(fromDate.getTime() + validityDays * 24 * 60 * 60 * 1000);
    }
    return null;
  }

  computeCheckoutSignature(razorpayOrderId: string, razorpayPaymentId: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
  }

  computeWebhookSignature(rawBody: Buffer | string, webhookSecret: string): string {
    return crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  }

  async createOrder(user: AuthUser, dto: CreatePaymentOrderDto) {
    await this.ensurePricingSeeded();
    const cfg = this.getPaymentsConfig();
    if (!cfg.paymentsEnabled) {
      throw new ServiceUnavailableException(
        'Online payments are currently disabled. Enable PAYMENTS_ENABLED=true after adding Razorpay credentials.',
      );
    }

    const quantity = dto.quantity ?? 1;
    let plan: PricingPlan | null = null;
    let addon: PricingAddon | null = null;
    let unitPriceInr = 0;
    let itemDescription = '';

    if (dto.itemType === 'PLAN') {
      if (!dto.planCode) {
        throw new BadRequestException('planCode is required for a plan order.');
      }
      plan = await this.prisma.pricingPlan.findFirst({
        where: {
          OR: [{ code: dto.planCode }, { basePlanCode: dto.planCode, isPublic: true }],
          isActive: true,
        },
        orderBy: { version: 'desc' },
      });
      if (!plan) throw new NotFoundException('Selected pricing plan not found or inactive.');
      if (plan.priceInr <= 0 || plan.billingType === 'FREE') {
        throw new BadRequestException('Free plan does not require a payment order.');
      }
      unitPriceInr = plan.priceInr;
      itemDescription = `${plan.displayName} (${plan.code})`;
    } else {
      if (!dto.addonCode) {
        throw new BadRequestException('addonCode is required for an add-on order.');
      }
      addon = await this.prisma.pricingAddon.findFirst({
        where: { code: dto.addonCode, isActive: true },
      });
      if (!addon) throw new NotFoundException('Selected add-on not found or inactive.');
      unitPriceInr = addon.priceInr;
      itemDescription = `${addon.displayName}${quantity > 1 ? ` × ${quantity}` : ''}`;
    }

    const breakdown = calculatePriceBreakdown({
      unitPriceInr,
      quantity: dto.itemType === 'PLAN' ? 1 : quantity,
      gstEnabled: cfg.gstEnabled,
      gstRatePercent: cfg.gstRatePercent,
      gstInclusive: cfg.gstInclusive,
    });

    const orderNumber = generateOrderNumber();

    const rzpOrder = cfg.sandboxMode
      ? { id: `order_sandbox_${crypto.randomBytes(6).toString('hex')}` }
      : await this.getRazorpayClient().orders.create({
          amount: breakdown.totalAmountPaise,
          currency: 'INR',
          receipt: orderNumber,
          notes: {
            orderNumber,
            userId: user.id,
            itemType: dto.itemType,
            planCode: plan?.code || '',
            addonCode: addon?.code || '',
          },
        });

    const dbOrder = await this.prisma.paymentOrder.create({
      data: {
        orderNumber,
        userId: user.id,
        itemType: dto.itemType,
        planId: plan?.id ?? null,
        planCode: plan?.code ?? null,
        addonId: addon?.id ?? null,
        addonCode: addon?.code ?? null,
        quantity: dto.itemType === 'PLAN' ? 1 : quantity,
        currency: 'INR',
        baseAmountPaise: breakdown.baseAmountPaise,
        taxableAmountPaise: breakdown.taxableAmountPaise,
        gstRatePercent: breakdown.gstRatePercent,
        gstAmountPaise: breakdown.gstAmountPaise,
        totalAmountPaise: breakdown.totalAmountPaise,
        gstInclusive: breakdown.gstInclusive,
        status: 'CREATED',
        razorpayOrderId: rzpOrder.id,
        razorpayEnvironment: cfg.environment,
        metadata: {
          itemDescription,
          billingName: dto.billingName || user.fullName || user.email,
          billingEmail: dto.billingEmail || user.email,
          billingPhone: dto.billingPhone || null,
          billingAddress: dto.billingAddress || null,
          gstin: dto.gstin || null,
        },
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'PAYMENT_ORDER_CREATED',
      entityType: 'PaymentOrder',
      entityId: dbOrder.id,
      metadata: {
        orderNumber,
        razorpayOrderId: rzpOrder.id,
        itemType: dto.itemType,
        planCode: plan?.code,
        addonCode: addon?.code,
        totalAmountPaise: breakdown.totalAmountPaise,
        environment: cfg.environment,
      },
    });

    return {
      orderId: dbOrder.id,
      orderNumber: dbOrder.orderNumber,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: cfg.sandboxMode ? 'rzp_local_sandbox' : cfg.keyId,
      sandboxMode: cfg.sandboxMode,
      environment: cfg.environment,
      currency: 'INR',
      amountPaise: breakdown.totalAmountPaise,
      breakdown,
      itemDescription,
      prefill: {
        name: dto.billingName || user.fullName || '',
        email: dto.billingEmail || user.email || '',
        contact: dto.billingPhone || '',
      },
    };
  }

  /**
   * Idempotent fulfilment executed inside a single DB transaction.
   * Ensures a single order can never activate a subscription or create duplicate invoices twice.
   */
  async fulfillCapturedOrder(params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    amountPaise: number;
    currency: string;
    method?: string | null;
    signatureVerified: boolean;
    rawSummary?: Record<string, unknown>;
    actorUserId?: string;
  }) {
    const {
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      amountPaise,
      currency,
      method,
      signatureVerified,
      rawSummary,
      actorUserId,
    } = params;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.paymentOrder.findUnique({
        where: { id: orderId },
        include: { plan: true, addon: true, user: true, invoice: true },
      });
      if (!order) throw new NotFoundException('Payment order not found.');

      if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
        throw new BadRequestException('Order ID mismatch.');
      }
      if (currency.toUpperCase() !== order.currency.toUpperCase()) {
        throw new BadRequestException('Payment currency does not match order currency.');
      }
      if (amountPaise !== order.totalAmountPaise) {
        throw new BadRequestException('Payment amount does not match order amount.');
      }

      // Record or update payment transaction (unique by razorpayPaymentId)
      await tx.paymentTransaction.upsert({
        where: { razorpayPaymentId },
        create: {
          orderId: order.id,
          userId: order.userId,
          razorpayOrderId,
          razorpayPaymentId,
          amountPaise,
          currency: currency.toUpperCase(),
          method: method || null,
          status: 'CAPTURED',
          signatureVerified,
          rawSummary: (rawSummary || {}) as unknown as Prisma.InputJsonValue,
          capturedAt: new Date(),
        },
        update: {
          status: 'CAPTURED',
          method: method || undefined,
          signatureVerified: signatureVerified || undefined,
          capturedAt: new Date(),
        },
      });

      // Idempotency guard: if order already captured, do NOT re-activate or double-grant
      if (order.status === 'CAPTURED') {
        return {
          alreadyFulfilled: true,
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: 'CAPTURED',
          invoice: order.invoice,
        };
      }

      const now = new Date();
      await tx.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: 'CAPTURED',
          paidAt: now,
        },
      });

      // Activate Plan OR Grant Add-on
      if (order.itemType === 'PLAN' && order.plan) {
        const plan = order.plan;
        const currentSub = await tx.userSubscription.findFirst({
          where: { userId: order.userId, status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
        });

        const isRenewalOfSamePlan =
          currentSub &&
          currentSub.basePlanCode === plan.basePlanCode &&
          currentSub.expiresAt &&
          currentSub.expiresAt.getTime() > now.getTime();

        const baseExpiryFrom = isRenewalOfSamePlan ? currentSub.expiresAt! : now;
        const expiresAt = this.computeOrderExpiryDate(
          plan.validityMonths,
          plan.validityDays,
          baseExpiryFrom,
        );

        // Preserve any previously purchased add-on bonuses when upgrading/renewing
        const extraEvents = currentSub?.extraEvents ?? 0;
        const extraHouseholdsPerEvent = currentSub?.extraHouseholdsPerEvent ?? 0;
        const extraCollaborators = currentSub?.extraCollaborators ?? 0;
        const extraStorageMb = currentSub?.extraStorageMb ?? 0;
        const purchasedAddons = currentSub?.purchasedAddons ?? [];

        if (currentSub) {
          await tx.userSubscription.update({
            where: { id: currentSub.id },
            data: { status: 'SUPERSEDED' },
          });
        }

        const newSub = await tx.userSubscription.create({
          data: {
            userId: order.userId,
            planId: plan.id,
            planCode: plan.code,
            basePlanCode: plan.basePlanCode,
            planVersion: plan.version,
            tier: plan.tier,
            status: 'ACTIVE',
            isGrandfathered: false,
            activatedAt: now,
            expiresAt,
            extraEvents,
            extraHouseholdsPerEvent,
            extraCollaborators,
            extraStorageMb,
            purchasedAddons: purchasedAddons as Prisma.InputJsonValue,
            sourceOrderId: order.id,
          },
        });

        // Keep legacy User columns synchronized for backward compatibility
        await tx.user.update({
          where: { id: order.userId },
          data: {
            planTier: plan.tier,
            subscriptionPlanCode: plan.basePlanCode,
            subscriptionStatus: 'ACTIVE',
            subscriptionActivatedAt: now,
            subscriptionExpiresAt: expiresAt,
            subscriptionAutoRenew: false,
          },
        });

        await tx.subscriptionHistory.create({
          data: {
            userId: order.userId,
            subscriptionId: newSub.id,
            action: isRenewalOfSamePlan ? 'RENEWED' : currentSub ? 'UPGRADED' : 'ACTIVATED',
            fromPlanCode: currentSub?.planCode || order.user.subscriptionPlanCode,
            toPlanCode: plan.code,
            fromStatus: currentSub?.status || order.user.subscriptionStatus,
            toStatus: 'ACTIVE',
            orderId: order.id,
            actorUserId: actorUserId || order.userId,
            note: `Fulfilled via Razorpay payment ${razorpayPaymentId}`,
          },
        });
      } else if (order.itemType === 'ADDON' && order.addon) {
        const addon = order.addon;
        const grantTotal = addon.grantAmount * order.quantity;
        let activeSub = await tx.userSubscription.findFirst({
          where: { userId: order.userId, status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
        });

        if (!activeSub) {
          const freePlan = await tx.pricingPlan.findUnique({ where: { code: 'free_v1' } });
          activeSub = await tx.userSubscription.create({
            data: {
              userId: order.userId,
              planId: freePlan?.id ?? null,
              planCode: 'free_v1',
              basePlanCode: order.user.subscriptionPlanCode || 'FREE',
              planVersion: 1,
              tier: order.user.planTier,
              status: 'ACTIVE',
              activatedAt: order.user.subscriptionActivatedAt || now,
              expiresAt: order.user.subscriptionExpiresAt,
            },
          });
        }

        const existingAddons = Array.isArray(activeSub.purchasedAddons)
          ? (activeSub.purchasedAddons as Array<Record<string, unknown>>)
          : [];
        existingAddons.push({
          code: addon.code,
          displayName: addon.displayName,
          quantity: order.quantity,
          grantTotal,
          orderId: order.id,
          purchasedAt: now.toISOString(),
        });

        await tx.userSubscription.update({
          where: { id: activeSub.id },
          data: {
            extraEvents:
              addon.addonType === 'EVENTS'
                ? { increment: grantTotal }
                : undefined,
            extraHouseholdsPerEvent:
              addon.addonType === 'HOUSEHOLDS'
                ? { increment: grantTotal }
                : undefined,
            extraCollaborators:
              addon.addonType === 'COLLABORATORS'
                ? { increment: grantTotal }
                : undefined,
            extraStorageMb:
              addon.addonType === 'STORAGE_MB'
                ? { increment: grantTotal }
                : undefined,
            purchasedAddons: existingAddons as unknown as Prisma.InputJsonValue,
          },
        });

        await tx.subscriptionHistory.create({
          data: {
            userId: order.userId,
            subscriptionId: activeSub.id,
            action: 'ADDON_ADDED',
            fromPlanCode: activeSub.planCode,
            toPlanCode: activeSub.planCode,
            fromStatus: activeSub.status,
            toStatus: activeSub.status,
            orderId: order.id,
            actorUserId: actorUserId || order.userId,
            note: `Added ${addon.displayName} (×${order.quantity}) via ${razorpayPaymentId}`,
          },
        });
      }

      // Generate immutable Invoice record if not already present
      const meta = (order.metadata || {}) as Record<string, unknown>;
      const invoice =
        order.invoice ||
        (await tx.invoice.create({
          data: {
            invoiceNumber: generateInvoiceNumber(),
            userId: order.userId,
            orderId: order.id,
            itemDescription: String(meta.itemDescription || order.plan?.displayName || order.addon?.displayName || 'Utsavly Purchase'),
            planCode: order.planCode || order.addonCode,
            planVersion: order.plan?.version ?? null,
            billingName: String(meta.billingName || order.user.fullName || order.user.email),
            billingEmail: String(meta.billingEmail || order.user.email),
            billingPhone: meta.billingPhone ? String(meta.billingPhone) : null,
            billingAddress: meta.billingAddress ? String(meta.billingAddress) : null,
            gstin: meta.gstin ? String(meta.gstin) : null,
            currency: order.currency,
            taxableAmountPaise: order.taxableAmountPaise,
            gstRatePercent: order.gstRatePercent,
            gstAmountPaise: order.gstAmountPaise,
            totalAmountPaise: order.totalAmountPaise,
            gstInclusive: order.gstInclusive,
            razorpayOrderId,
            razorpayPaymentId,
            status: 'PAID',
            issuedAt: now,
          },
        }));

      return {
        alreadyFulfilled: false,
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: 'CAPTURED',
        invoice,
      };
    });
  }

  /**
   * Strictly non-production local sandbox completion helper.
   * Refuses to execute in production, live mode, or when real Razorpay keys are configured.
   */
  async completeSandboxOrder(
    user: AuthUser,
    orderId: string,
    outcome: 'CAPTURED' | 'PENDING' | 'FAILED',
    method = 'upi',
  ) {
    const cfg = this.getPaymentsConfig();
    if (!cfg.sandboxMode) {
      throw new ForbiddenException(
        'Local sandbox mode is disabled. It is only available in non-production test mode without live keys.',
      );
    }

    const order = await this.prisma.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Payment order not found.');
    if (order.userId !== user.id) {
      throw new ForbiddenException('You do not own this payment order.');
    }

    if (outcome === 'FAILED') {
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: { status: 'FAILED', failureReason: 'Simulated failure in local sandbox' },
      });
      return {
        status: 'FAILED',
        orderId: order.id,
        orderNumber: order.orderNumber,
        message: 'Simulated payment failure. No charge was made; you can retry.',
      };
    }

    if (outcome === 'PENDING') {
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: { status: 'PENDING' },
      });
      return {
        status: 'PENDING',
        orderId: order.id,
        orderNumber: order.orderNumber,
        message: 'Simulated pending state. Verification is in progress.',
      };
    }

    const fakePaymentId = `pay_sandbox_${crypto.randomBytes(6).toString('hex')}`;
    const result = await this.fulfillCapturedOrder({
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId || `order_sandbox_${order.id.slice(0, 8)}`,
      razorpayPaymentId: fakePaymentId,
      amountPaise: order.totalAmountPaise,
      currency: order.currency,
      method,
      signatureVerified: true,
      rawSummary: { source: 'local_sandbox', outcome: 'CAPTURED', method },
      actorUserId: user.id,
    });

    return {
      ...result,
      status: 'CAPTURED',
      razorpayPaymentId: fakePaymentId,
      sandboxMode: true,
      message: 'Sandbox payment completed and plan activated (no real money charged).',
    };
  }

  async verifyCheckoutPayment(user: AuthUser, dto: VerifyPaymentDto) {
    const cfg = this.getPaymentsConfig();
    if (!cfg.keySecret) {
      throw new ServiceUnavailableException('Razorpay secret key is not configured.');
    }

    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: dto.orderId },
    });
    if (!order) throw new NotFoundException('Payment order not found.');
    if (order.userId !== user.id) {
      throw new ForbiddenException('You do not own this payment order.');
    }
    if (!order.razorpayOrderId || order.razorpayOrderId !== dto.razorpay_order_id) {
      throw new BadRequestException('Razorpay order ID does not match internal order.');
    }

    const expected = this.computeCheckoutSignature(
      order.razorpayOrderId,
      dto.razorpay_payment_id,
      cfg.keySecret,
    );
    if (!safeTimingEqual(expected, dto.razorpay_signature)) {
      await this.audit.log({
        actorUserId: user.id,
        action: 'PAYMENT_SIGNATURE_INVALID',
        entityType: 'PaymentOrder',
        entityId: order.id,
        metadata: {
          razorpayOrderId: order.razorpayOrderId,
          razorpayPaymentId: dto.razorpay_payment_id,
        },
      });
      throw new UnauthorizedException('Invalid Razorpay payment signature.');
    }

    // Fetch authoritative payment state from Razorpay Orders/Payments API before activating
    const razorpay = this.getRazorpayClient();
    const payment = await razorpay.payments.fetch(dto.razorpay_payment_id);
    if (payment.order_id !== order.razorpayOrderId) {
      throw new BadRequestException('Payment does not belong to this order.');
    }
    if (String(payment.currency).toUpperCase() !== order.currency.toUpperCase()) {
      throw new BadRequestException('Payment currency mismatch.');
    }
    if (Number(payment.amount) !== order.totalAmountPaise) {
      throw new BadRequestException('Payment amount mismatch.');
    }

    if (payment.status !== 'captured') {
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: { status: payment.status === 'failed' ? 'FAILED' : 'PENDING' },
      });
      return {
        status: payment.status === 'failed' ? 'FAILED' : 'PENDING',
        orderId: order.id,
        orderNumber: order.orderNumber,
        message:
          payment.status === 'failed'
            ? 'Payment failed. You can safely retry.'
            : 'Payment verification in progress. We will activate your plan once captured.',
      };
    }

    const result = await this.fulfillCapturedOrder({
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: dto.razorpay_payment_id,
      amountPaise: Number(payment.amount),
      currency: String(payment.currency),
      method: payment.method ? String(payment.method) : null,
      signatureVerified: true,
      rawSummary: { status: payment.status, method: payment.method, email: payment.email },
      actorUserId: user.id,
    });

    return {
      ...result,
      status: 'CAPTURED',
      message: 'Payment verified and plan activated.',
    };
  }

  async handleWebhook(params: {
    rawBody: Buffer;
    signature: string;
    eventId: string;
    payload: Record<string, any>;
  }) {
    const cfg = this.getPaymentsConfig();
    if (!cfg.webhookSecret) {
      throw new ServiceUnavailableException('Razorpay webhook secret is not configured.');
    }
    if (!params.signature || !params.eventId) {
      throw new BadRequestException('Missing required Razorpay webhook headers.');
    }

    const expected = this.computeWebhookSignature(params.rawBody, cfg.webhookSecret);
    if (!safeTimingEqual(expected, params.signature)) {
      this.logger.warn(`Rejected Razorpay webhook with invalid signature (eventId=${params.eventId})`);
      throw new UnauthorizedException('Invalid webhook signature.');
    }

    const eventType = String(params.payload?.event || 'unknown');

    // Deduplicate webhook events using unique event_id
    const existing = await this.prisma.paymentWebhookEvent.findUnique({
      where: { eventId: params.eventId },
    });
    if (existing) {
      return { received: true, duplicate: true, eventId: params.eventId };
    }

    await this.prisma.paymentWebhookEvent.create({
      data: {
        eventId: params.eventId,
        eventType,
        signatureValid: true,
        processingStatus: 'RECEIVED',
        payload: params.payload as Prisma.InputJsonValue,
      },
    });

    try {
      const paymentEntity = params.payload?.payload?.payment?.entity;
      const orderEntity = params.payload?.payload?.order?.entity;
      const refundEntity = params.payload?.payload?.refund?.entity;

      if ((eventType === 'payment.captured' || eventType === 'order.paid') && (paymentEntity || orderEntity)) {
        const rzpOrderId = String(paymentEntity?.order_id || orderEntity?.id || '');
        const rzpPaymentId = String(paymentEntity?.id || '');
        if (rzpOrderId && rzpPaymentId) {
          const order = await this.prisma.paymentOrder.findUnique({
            where: { razorpayOrderId: rzpOrderId },
          });
          if (order) {
            await this.fulfillCapturedOrder({
              orderId: order.id,
              razorpayOrderId: rzpOrderId,
              razorpayPaymentId: rzpPaymentId,
              amountPaise: Number(paymentEntity?.amount ?? order.totalAmountPaise),
              currency: String(paymentEntity?.currency ?? order.currency),
              method: paymentEntity?.method ? String(paymentEntity.method) : null,
              signatureVerified: true,
              rawSummary: { source: 'webhook', eventType },
            });
          }
        }
      } else if (eventType === 'payment.failed' && paymentEntity) {
        const rzpOrderId = String(paymentEntity.order_id || '');
        const rzpPaymentId = String(paymentEntity.id || '');
        const order = await this.prisma.paymentOrder.findUnique({
          where: { razorpayOrderId: rzpOrderId },
        });
        if (order && order.status !== 'CAPTURED') {
          await this.prisma.paymentOrder.update({
            where: { id: order.id },
            data: {
              status: 'FAILED',
              failureReason: paymentEntity.error_description || paymentEntity.error_code || 'Payment failed',
            },
          });
          if (rzpPaymentId) {
            await this.prisma.paymentTransaction.upsert({
              where: { razorpayPaymentId: rzpPaymentId },
              create: {
                orderId: order.id,
                userId: order.userId,
                razorpayOrderId: rzpOrderId,
                razorpayPaymentId: rzpPaymentId,
                amountPaise: Number(paymentEntity.amount ?? order.totalAmountPaise),
                currency: String(paymentEntity.currency ?? order.currency),
                method: paymentEntity.method ? String(paymentEntity.method) : null,
                status: 'FAILED',
                signatureVerified: true,
                failureCode: paymentEntity.error_code || null,
                failureDescription: paymentEntity.error_description || null,
                failedAt: new Date(),
              },
              update: {
                status: 'FAILED',
                failureCode: paymentEntity.error_code || null,
                failureDescription: paymentEntity.error_description || null,
                failedAt: new Date(),
              },
            });
          }
        }
      } else if (
        (eventType === 'refund.created' ||
          eventType === 'refund.processed' ||
          eventType === 'refund.failed') &&
        refundEntity
      ) {
        const rzpPaymentId = String(refundEntity.payment_id || '');
        const rzpRefundId = String(refundEntity.id || '');
        const txRecord = rzpPaymentId
          ? await this.prisma.paymentTransaction.findUnique({
              where: { razorpayPaymentId: rzpPaymentId },
              include: { order: true },
            })
          : null;
        if (txRecord && rzpRefundId) {
          const refundStatus =
            eventType === 'refund.processed'
              ? 'PROCESSED'
              : eventType === 'refund.failed'
                ? 'FAILED'
                : 'REQUESTED';
          await this.prisma.refundTransaction.upsert({
            where: { razorpayRefundId: rzpRefundId },
            create: {
              orderId: txRecord.orderId,
              transactionId: txRecord.id,
              userId: txRecord.userId,
              razorpayRefundId: rzpRefundId,
              amountPaise: Number(refundEntity.amount ?? 0),
              currency: String(refundEntity.currency ?? 'INR'),
              status: refundStatus,
              processedAt: refundStatus === 'PROCESSED' ? new Date() : null,
            },
            update: {
              status: refundStatus,
              processedAt: refundStatus === 'PROCESSED' ? new Date() : undefined,
            },
          });
          if (refundStatus === 'PROCESSED') {
            const isFull = Number(refundEntity.amount ?? 0) >= txRecord.order.totalAmountPaise;
            await this.prisma.paymentOrder.update({
              where: { id: txRecord.orderId },
              data: { status: isFull ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
            });
          }
        }
      }

      await this.prisma.paymentWebhookEvent.update({
        where: { eventId: params.eventId },
        data: { processingStatus: 'PROCESSED', processedAt: new Date() },
      });

      return { received: true, eventId: params.eventId, eventType };
    } catch (err) {
      await this.prisma.paymentWebhookEvent.update({
        where: { eventId: params.eventId },
        data: {
          processingStatus: 'FAILED',
          errorMessage: err instanceof Error ? err.message : String(err),
        },
      });
      throw err;
    }
  }

  async getOrderStatus(user: AuthUser, orderId: string) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: orderId },
      include: {
        invoice: true,
        transactions: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!order) throw new NotFoundException('Order not found.');
    if (order.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Not authorized to view this order.');
    }
    return order;
  }

  async getUserPaymentHistory(userId: string) {
    const [orders, invoices, history] = await Promise.all([
      this.prisma.paymentOrder.findMany({
        where: { userId },
        include: {
          plan: { select: { code: true, displayName: true, version: true } },
          addon: { select: { code: true, displayName: true } },
          invoice: true,
          refunds: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.invoice.findMany({
        where: { userId },
        orderBy: { issuedAt: 'desc' },
        take: 50,
      }),
      this.prisma.subscriptionHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return { orders, invoices, history };
  }

  // =========================================================================
  // ADMIN OPERATIONS (RBAC PROTECTED IN CONTROLLER)
  // =========================================================================

  async adminListPricing() {
    await this.ensurePricingSeeded();
    const [plans, addons] = await Promise.all([
      this.prisma.pricingPlan.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.pricingAddon.findMany({ orderBy: { sortOrder: 'asc' } }),
    ]);
    return { plans, addons };
  }

  async adminUpdatePlan(actor: AuthUser, planId: string, dto: AdminUpdatePricingPlanDto) {
    const updated = await this.prisma.pricingPlan.update({
      where: { id: planId },
      data: {
        ...dto,
        features: dto.features ? (dto.features as unknown as Prisma.InputJsonValue) : undefined,
      },
    });
    await this.audit.log({
      actorUserId: actor.id,
      action: 'ADMIN_PRICING_PLAN_UPDATED',
      entityType: 'PricingPlan',
      entityId: planId,
      metadata: { code: updated.code, priceInr: updated.priceInr, isActive: updated.isActive },
    });
    return updated;
  }

  async adminUpdateAddon(actor: AuthUser, addonId: string, dto: AdminUpdateAddonDto) {
    const updated = await this.prisma.pricingAddon.update({
      where: { id: addonId },
      data: dto,
    });
    await this.audit.log({
      actorUserId: actor.id,
      action: 'ADMIN_PRICING_ADDON_UPDATED',
      entityType: 'PricingAddon',
      entityId: addonId,
      metadata: { code: updated.code, priceInr: updated.priceInr, isActive: updated.isActive },
    });
    return updated;
  }

  async adminListTransactions(search?: string) {
    const where: Prisma.PaymentOrderWhereInput = search?.trim()
      ? {
          OR: [
            { orderNumber: { contains: search.trim(), mode: 'insensitive' } },
            { razorpayOrderId: { contains: search.trim(), mode: 'insensitive' } },
            { user: { email: { contains: search.trim(), mode: 'insensitive' } } },
            { user: { fullName: { contains: search.trim(), mode: 'insensitive' } } },
          ],
        }
      : {};

    const [orders, webhooks, refunds, capturedSum, planDist] = await Promise.all([
      this.prisma.paymentOrder.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, fullName: true } },
          plan: { select: { code: true, displayName: true, version: true } },
          addon: { select: { code: true, displayName: true } },
          transactions: { orderBy: { createdAt: 'desc' }, take: 3 },
          refunds: true,
          invoice: { select: { id: true, invoiceNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.paymentWebhookEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.refundTransaction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.paymentOrder.aggregate({
        where: { status: 'CAPTURED' },
        _sum: { totalAmountPaise: true },
        _count: { id: true },
      }),
      this.prisma.user.groupBy({
        by: ['subscriptionPlanCode'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
    ]);

    return {
      summary: {
        totalCapturedRevenuePaise: capturedSum._sum.totalAmountPaise || 0,
        totalCapturedOrders: capturedSum._count.id || 0,
        planDistribution: planDist.map((r) => ({
          planCode: r.subscriptionPlanCode,
          count: r._count.id,
        })),
      },
      orders,
      webhooks,
      refunds,
    };
  }

  async adminRefundOrder(actor: AuthUser, dto: AdminCreateRefundDto) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: dto.orderId },
      include: { transactions: { where: { status: 'CAPTURED' }, take: 1 } },
    });
    if (!order) throw new NotFoundException('Order not found.');
    if (order.status !== 'CAPTURED' && order.status !== 'PARTIALLY_REFUNDED') {
      throw new BadRequestException('Only captured orders can be refunded.');
    }

    const txRecord = order.transactions[0];
    const refundAmount = dto.amountPaise ?? order.totalAmountPaise;
    if (refundAmount > order.totalAmountPaise) {
      throw new BadRequestException('Refund amount exceeds captured order total.');
    }

    let rzpRefundId: string | null = null;
    const cfg = this.getPaymentsConfig();
    if (cfg.razorpayConfigured && txRecord?.razorpayPaymentId) {
      const razorpay = this.getRazorpayClient();
      const refund = await razorpay.payments.refund(txRecord.razorpayPaymentId, {
        amount: refundAmount,
        notes: { reason: dto.reason || 'Admin refund', orderNumber: order.orderNumber },
      });
      rzpRefundId = refund.id;
    }

    const isFull = refundAmount >= order.totalAmountPaise;
    const record = await this.prisma.$transaction(async (tx) => {
      const ref = await tx.refundTransaction.create({
        data: {
          orderId: order.id,
          transactionId: txRecord?.id ?? null,
          userId: order.userId,
          razorpayRefundId: rzpRefundId,
          amountPaise: refundAmount,
          currency: order.currency,
          status: rzpRefundId ? 'PROCESSED' : 'REQUESTED',
          reason: dto.reason || 'Authorized refund',
          initiatedByUserId: actor.id,
          processedAt: rzpRefundId ? new Date() : null,
        },
      });
      await tx.paymentOrder.update({
        where: { id: order.id },
        data: { status: isFull ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
      });
      if (dto.suspendSubscription && isFull) {
        await tx.userSubscription.updateMany({
          where: { sourceOrderId: order.id, status: 'ACTIVE' },
          data: { status: 'SUSPENDED' },
        });
        await tx.user.update({
          where: { id: order.userId },
          data: {
            planTier: PlanTier.FREE,
            subscriptionPlanCode: 'FREE',
            subscriptionStatus: 'EXPIRED',
          },
        });
        await tx.subscriptionHistory.create({
          data: {
            userId: order.userId,
            action: 'REFUND_SUSPENDED',
            fromPlanCode: order.planCode,
            toPlanCode: 'FREE',
            orderId: order.id,
            actorUserId: actor.id,
            note: dto.reason || 'Subscription suspended after full refund',
          },
        });
      }
      return ref;
    });

    await this.audit.log({
      actorUserId: actor.id,
      action: 'ADMIN_PAYMENT_REFUNDED',
      entityType: 'PaymentOrder',
      entityId: order.id,
      metadata: { refundAmount, rzpRefundId, reason: dto.reason },
    });

    return record;
  }

  async adminGrantEntitlement(actor: AuthUser, dto: AdminGrantEntitlementDto) {
    await this.ensurePricingSeeded();
    const plan = await this.prisma.pricingPlan.findFirst({
      where: {
        OR: [{ code: dto.planCode }, { basePlanCode: dto.planCode }],
      },
      orderBy: { version: 'desc' },
    });
    if (!plan) throw new NotFoundException('Pricing plan not found.');

    const now = new Date();
    const expiresAt = dto.validityDays
      ? new Date(now.getTime() + dto.validityDays * 86400000)
      : this.computeOrderExpiryDate(plan.validityMonths, plan.validityDays, now);

    const sub = await this.prisma.$transaction(async (tx) => {
      await tx.userSubscription.updateMany({
        where: { userId: dto.userId, status: 'ACTIVE' },
        data: { status: 'SUPERSEDED' },
      });
      const created = await tx.userSubscription.create({
        data: {
          userId: dto.userId,
          planId: plan.id,
          planCode: plan.code,
          basePlanCode: plan.basePlanCode,
          planVersion: plan.version,
          tier: plan.tier,
          status: 'ACTIVE',
          isGrandfathered: plan.isGrandfathered,
          activatedAt: now,
          expiresAt,
        },
      });
      await tx.user.update({
        where: { id: dto.userId },
        data: {
          planTier: plan.tier,
          subscriptionPlanCode: plan.basePlanCode,
          subscriptionStatus: 'ACTIVE',
          subscriptionActivatedAt: now,
          subscriptionExpiresAt: expiresAt,
        },
      });
      await tx.subscriptionHistory.create({
        data: {
          userId: dto.userId,
          subscriptionId: created.id,
          action: 'ADMIN_GRANT',
          toPlanCode: plan.code,
          toStatus: 'ACTIVE',
          actorUserId: actor.id,
          note: dto.note || 'Manually granted by administrator',
        },
      });
      return created;
    });

    await this.audit.log({
      actorUserId: actor.id,
      action: 'ADMIN_ENTITLEMENT_GRANTED',
      entityType: 'User',
      entityId: dto.userId,
      metadata: { planCode: plan.code, expiresAt: expiresAt?.toISOString() ?? null, note: dto.note },
    });

    return sub;
  }
}
