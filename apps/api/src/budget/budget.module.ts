import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  BudgetServiceTier,
  EventTypeSlug,
  ExpenseStatus,
  FinancialScope,
  PaymentMethod,
  PaymentRecordStatus,
  PaymentRecordType,
  Prisma,
  RateUnitType,
  RsvpStatus,
} from '@prisma/client';
import {
  BudgetRateCardEntry,
  BudgetServiceTier as SharedTier,
  CALCULATOR_CATALOG_ITEMS,
  CollaboratorPermission,
  DEFAULT_BUDGET_RATE_CARDS,
  ExpenseStatus as SharedExpenseStatus,
  FinancialScope as SharedScope,
  PaymentRecordStatus as SharedPayStatus,
  PaymentRecordType as SharedPayType,
  RateUnitType as SharedUnitType,
  V2_FEATURE_FLAG_KEYS,
  calculateBudgetEstimate,
  computeExpenseReconciliation,
  fromMinorUnits,
  toMinorUnits,
} from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import * as crypto from 'crypto';
import { Request } from 'express';
import { AuditService } from '../audit/audit.service';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

class CalculatorFunctionDto {
  @IsUUID()
  @IsOptional()
  eventFunctionId?: string | null;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  @IsOptional()
  guestCount?: number | null;

  @IsBoolean()
  @IsOptional()
  mealsEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  venueEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  decorEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  entertainmentEnabled?: boolean;
}

class CalculatorOverrideDto {
  @IsString()
  @MaxLength(100)
  itemKey!: string;

  @IsUUID()
  @IsOptional()
  eventFunctionId?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  functionTitle?: string | null;

  @IsBoolean()
  @IsOptional()
  isIncluded?: boolean;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  customUnitRate?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  customQuantity?: number | null;
}

export class EstimateBudgetDto {
  @IsString()
  @MaxLength(60)
  @IsOptional()
  country?: string = 'IN';

  @IsString()
  @MaxLength(100)
  @IsOptional()
  state?: string | null;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string | null;

  @IsString()
  @MaxLength(3)
  @IsOptional()
  currency?: string = 'INR';

  @IsEnum(BudgetServiceTier)
  @IsOptional()
  serviceTier?: BudgetServiceTier = BudgetServiceTier.STANDARD;

  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  daysCount: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  guestCount: number = 150;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  @IsOptional()
  roomsCount?: number = 0;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60)
  @IsOptional()
  nightsCount?: number = 0;

  @IsBoolean()
  @IsOptional()
  includeAccommodation?: boolean = true;

  @IsBoolean()
  @IsOptional()
  includeTransport?: boolean = true;

  @IsBoolean()
  @IsOptional()
  includePhotoVideo?: boolean = true;

  @IsBoolean()
  @IsOptional()
  includeEventWideAttire?: boolean = true;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(50)
  @IsOptional()
  contingencyPercent?: number = 10;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(40)
  @IsOptional()
  taxPercent?: number = 0;

  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => CalculatorFunctionDto)
  @IsOptional()
  functions?: CalculatorFunctionDto[] = [];

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CalculatorOverrideDto)
  @IsOptional()
  overrides?: CalculatorOverrideDto[] = [];
}

export class SaveBudgetEstimateDto extends EstimateBudgetDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  scenarioName!: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean = true;
}

class UpdateBudgetEstimateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  scenarioName?: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @IsBoolean()
  @IsOptional()
  isLocked?: boolean;
}

class CreateRateCardDto {
  @IsString()
  @MaxLength(60)
  @IsOptional()
  country?: string = 'IN';

  @IsString()
  @MaxLength(100)
  @IsOptional()
  state?: string | null;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string | null;

  @IsString()
  @MaxLength(3)
  @IsOptional()
  currency?: string = 'INR';

  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug | null;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  itemKey!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  label!: string;

  @IsEnum(BudgetServiceTier)
  serviceTier!: BudgetServiceTier;

  @IsEnum(FinancialScope)
  scopeType!: FinancialScope;

  @IsEnum(RateUnitType)
  unitType!: RateUnitType;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minRate!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  typicalRate!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxRate!: number;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  sourceLabel?: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  notes?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}

class UpdateRateCardDto {
  @IsString()
  @MaxLength(100)
  @IsOptional()
  state?: string | null;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string | null;

  @IsString()
  @MaxLength(180)
  @IsOptional()
  label?: string;

  @IsEnum(BudgetServiceTier)
  @IsOptional()
  serviceTier?: BudgetServiceTier;

  @IsEnum(FinancialScope)
  @IsOptional()
  scopeType?: FinancialScope;

  @IsEnum(RateUnitType)
  @IsOptional()
  unitType?: RateUnitType;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  minRate?: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  typicalRate?: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  maxRate?: number;

  @IsString()
  @MaxLength(160)
  @IsOptional()
  sourceLabel?: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  notes?: string | null;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

class AttachmentRefDto {
  @IsUUID()
  mediaAssetId!: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  fileName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  mimeType?: string;
}

class AllocationSplitDto {
  @IsUUID()
  eventFunctionId!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  @IsOptional()
  allocatedPercent?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  allocatedAmount!: number;
}

export class CreateExpenseDto {
  @IsEnum(FinancialScope)
  @IsOptional()
  scope?: FinancialScope = FinancialScope.EVENT;

  @IsUUID()
  @IsOptional()
  eventFunctionId?: string | null;

  @IsUUID()
  @IsOptional()
  eventVendorId?: string | null;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @IsEnum(ExpenseStatus)
  @IsOptional()
  status?: ExpenseStatus = ExpenseStatus.PLANNED;

  @IsString()
  @MaxLength(3)
  @IsOptional()
  currency?: string = 'INR';

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  plannedAmount?: number = 0;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  estimatedAmount?: number = 0;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  quotedAmount?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  agreedAmount?: number | null;

  @IsDateString()
  @IsOptional()
  dueDate?: string | null;

  @IsString()
  @MaxLength(2000)
  @IsOptional()
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentRefDto)
  @IsOptional()
  attachments?: AttachmentRefDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AllocationSplitDto)
  @IsOptional()
  allocations?: AllocationSplitDto[];
}

export class UpdateExpenseDto {
  @IsEnum(FinancialScope)
  @IsOptional()
  scope?: FinancialScope;

  @IsUUID()
  @IsOptional()
  eventFunctionId?: string | null;

  @IsUUID()
  @IsOptional()
  eventVendorId?: string | null;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsOptional()
  category?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  @IsOptional()
  title?: string;

  @IsEnum(ExpenseStatus)
  @IsOptional()
  status?: ExpenseStatus;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  plannedAmount?: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  estimatedAmount?: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  quotedAmount?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  agreedAmount?: number | null;

  @IsDateString()
  @IsOptional()
  dueDate?: string | null;

  @IsString()
  @MaxLength(2000)
  @IsOptional()
  notes?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentRefDto)
  @IsOptional()
  attachments?: AttachmentRefDto[];
}

export class SetExpenseAllocationsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AllocationSplitDto)
  allocations!: AllocationSplitDto[];
}

export class RecordPaymentDto {
  @IsEnum(PaymentRecordType)
  paymentType!: PaymentRecordType;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number;

  @IsString()
  @MaxLength(3)
  @IsOptional()
  currency?: string;

  @IsDateString()
  paymentDate!: string;

  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod = PaymentMethod.UPI;

  @IsString()
  @MaxLength(120)
  @IsOptional()
  referenceNumber?: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentRefDto)
  @IsOptional()
  attachments?: AttachmentRefDto[];
}

export class VoidPaymentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(400)
  voidReason!: string;
}

@Injectable()
export class BudgetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private async assertCalculatorEnabled() {
    if (!this.subscriptions?.isFeatureEnabled) return;
    const enabled = await this.subscriptions.isFeatureEnabled(
      V2_FEATURE_FLAG_KEYS.BUDGET_CALCULATOR,
    );
    if (!enabled) {
      throw new ForbiddenException('Budget Calculator feature is currently disabled.');
    }
  }

  private async loadRateCardEntries(): Promise<BudgetRateCardEntry[]> {
    const dbCards = this.prisma.budgetRateCard?.findMany
      ? await this.prisma.budgetRateCard.findMany({
          where: { isActive: true },
          orderBy: [{ city: 'asc' }, { category: 'asc' }],
        })
      : [];
    if (dbCards.length === 0) {
      return DEFAULT_BUDGET_RATE_CARDS;
    }
    return dbCards.map((c) => ({
      id: c.id,
      country: c.country,
      state: c.state,
      city: c.city,
      currency: c.currency,
      eventType: c.eventType as any,
      category: c.category,
      itemKey: c.itemKey,
      label: c.label,
      serviceTier: c.serviceTier as unknown as SharedTier,
      scopeType: c.scopeType as unknown as SharedScope,
      unitType: c.unitType as unknown as SharedUnitType,
      minRate: Number(c.minRate),
      typicalRate: Number(c.typicalRate),
      maxRate: Number(c.maxRate),
      sourceLabel: c.sourceLabel,
      sourceUpdatedAt: c.sourceUpdatedAt,
      notes: c.notes,
      isActive: c.isActive,
    }));
  }

  async getPublicCatalog() {
    await this.assertCalculatorEnabled();
    const cards = await this.loadRateCardEntries();
    const citiesSet = new Set<string>();
    const currenciesSet = new Set<string>();
    for (const c of cards) {
      if (c.city) citiesSet.add(c.city);
      if (c.currency) currenciesSet.add(c.currency);
    }
    return {
      items: CALCULATOR_CATALOG_ITEMS,
      serviceTiers: Object.values(BudgetServiceTier),
      availableCities: Array.from(citiesSet).sort(),
      availableCurrencies: Array.from(currenciesSet).sort(),
    };
  }

  async estimatePublic(dto: EstimateBudgetDto) {
    await this.assertCalculatorEnabled();
    const cards = await this.loadRateCardEntries();
    return calculateBudgetEstimate(
      {
        country: dto.country || 'IN',
        state: dto.state,
        city: dto.city,
        currency: (dto.currency || 'INR').toUpperCase(),
        serviceTier: (dto.serviceTier || BudgetServiceTier.STANDARD) as unknown as SharedTier,
        eventType: dto.eventType as any,
        daysCount: dto.daysCount,
        guestCount: dto.guestCount,
        roomsCount: dto.roomsCount,
        nightsCount: dto.nightsCount,
        includeAccommodation: dto.includeAccommodation,
        includeTransport: dto.includeTransport,
        includePhotoVideo: dto.includePhotoVideo,
        includeEventWideAttire: dto.includeEventWideAttire,
        contingencyPercent: dto.contingencyPercent,
        taxPercent: dto.taxPercent,
        functions: dto.functions || [],
        overrides: dto.overrides || [],
      },
      cards,
    );
  }

  async listRateCards(filter?: { country?: string; city?: string; tier?: string }) {
    const rows = await this.prisma.budgetRateCard.findMany({
      where: {
        ...(filter?.country ? { country: filter.country } : {}),
        ...(filter?.city ? { city: filter.city } : {}),
        ...(filter?.tier ? { serviceTier: filter.tier as BudgetServiceTier } : {}),
      },
      orderBy: [{ isActive: 'desc' }, { country: 'asc' }, { city: 'asc' }, { category: 'asc' }],
    });
    return rows.map((r) => ({
      ...r,
      minRate: Number(r.minRate),
      typicalRate: Number(r.typicalRate),
      maxRate: Number(r.maxRate),
    }));
  }

  async createRateCard(actorUserId: string, dto: CreateRateCardDto, ipAddress?: string) {
    if (dto.minRate > dto.typicalRate || dto.typicalRate > dto.maxRate) {
      throw new BadRequestException('Rates must satisfy minRate <= typicalRate <= maxRate');
    }
    const created = await this.prisma.budgetRateCard.create({
      data: {
        id: crypto.randomUUID(),
        country: (dto.country || 'IN').trim(),
        state: dto.state?.trim() || null,
        city: dto.city?.trim() || null,
        currency: (dto.currency || 'INR').toUpperCase(),
        eventType: dto.eventType ?? null,
        category: dto.category.trim(),
        itemKey: dto.itemKey.trim(),
        label: dto.label.trim(),
        serviceTier: dto.serviceTier,
        scopeType: dto.scopeType,
        unitType: dto.unitType,
        minRate: new Prisma.Decimal(dto.minRate.toFixed(2)),
        typicalRate: new Prisma.Decimal(dto.typicalRate.toFixed(2)),
        maxRate: new Prisma.Decimal(dto.maxRate.toFixed(2)),
        sourceLabel: dto.sourceLabel?.trim() || 'Super Admin Curated Rate Card',
        sourceUpdatedAt: new Date(),
        notes: dto.notes?.trim() || null,
        isActive: dto.isActive ?? true,
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'BUDGET_RATE_CARD_CREATED',
      entityType: 'BudgetRateCard',
      entityId: created.id,
      ipAddress,
      metadata: { itemKey: created.itemKey, city: created.city, tier: created.serviceTier },
    });
    return {
      ...created,
      minRate: Number(created.minRate),
      typicalRate: Number(created.typicalRate),
      maxRate: Number(created.maxRate),
    };
  }

  async updateRateCard(
    actorUserId: string,
    id: string,
    dto: UpdateRateCardDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.budgetRateCard.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Rate card not found');
    const nextMin = dto.minRate ?? Number(existing.minRate);
    const nextTyp = dto.typicalRate ?? Number(existing.typicalRate);
    const nextMax = dto.maxRate ?? Number(existing.maxRate);
    if (nextMin > nextTyp || nextTyp > nextMax) {
      throw new BadRequestException('Rates must satisfy minRate <= typicalRate <= maxRate');
    }
    const updated = await this.prisma.budgetRateCard.update({
      where: { id },
      data: {
        ...(dto.state !== undefined ? { state: dto.state?.trim() || null } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
        ...(dto.serviceTier !== undefined ? { serviceTier: dto.serviceTier } : {}),
        ...(dto.scopeType !== undefined ? { scopeType: dto.scopeType } : {}),
        ...(dto.unitType !== undefined ? { unitType: dto.unitType } : {}),
        ...(dto.minRate !== undefined ? { minRate: new Prisma.Decimal(dto.minRate.toFixed(2)) } : {}),
        ...(dto.typicalRate !== undefined
          ? { typicalRate: new Prisma.Decimal(dto.typicalRate.toFixed(2)) }
          : {}),
        ...(dto.maxRate !== undefined ? { maxRate: new Prisma.Decimal(dto.maxRate.toFixed(2)) } : {}),
        ...(dto.sourceLabel !== undefined ? { sourceLabel: dto.sourceLabel.trim() } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        sourceUpdatedAt: new Date(),
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'BUDGET_RATE_CARD_UPDATED',
      entityType: 'BudgetRateCard',
      entityId: id,
      ipAddress,
    });
    return {
      ...updated,
      minRate: Number(updated.minRate),
      typicalRate: Number(updated.typicalRate),
      maxRate: Number(updated.maxRate),
    };
  }

  async deleteRateCard(actorUserId: string, id: string, ipAddress?: string) {
    const existing = await this.prisma.budgetRateCard.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Rate card not found');
    await this.prisma.budgetRateCard.delete({ where: { id } });
    await this.audit.log({
      actorUserId,
      action: 'BUDGET_RATE_CARD_DELETED',
      entityType: 'BudgetRateCard',
      entityId: id,
      ipAddress,
    });
    return { deleted: true };
  }

  private formatEstimate(e: any) {
    return {
      ...e,
      contingencyPercent: Number(e.contingencyPercent),
      taxPercent: Number(e.taxPercent),
      subtotalMin: Number(e.subtotalMin),
      subtotalTypical: Number(e.subtotalTypical),
      subtotalMax: Number(e.subtotalMax),
      contingencyAmount: Number(e.contingencyAmount),
      taxAmount: Number(e.taxAmount),
      totalMin: Number(e.totalMin),
      totalTypical: Number(e.totalTypical),
      totalMax: Number(e.totalMax),
      lineItems: (e.lineItems || []).map((li: any) => ({
        ...li,
        quantity: Number(li.quantity),
        unitRateMin: Number(li.unitRateMin),
        unitRateTypical: Number(li.unitRateTypical),
        unitRateMax: Number(li.unitRateMax),
        customUnitRate: li.customUnitRate !== null ? Number(li.customUnitRate) : null,
        lineTotalMin: Number(li.lineTotalMin),
        lineTotalTypical: Number(li.lineTotalTypical),
        lineTotalMax: Number(li.lineTotalMax),
      })),
    };
  }

  async listEstimates(eventId: string) {
    await this.assertCalculatorEnabled();
    const estimates = await this.prisma.budgetEstimate.findMany({
      where: { eventId, deletedAt: null },
      include: { lineItems: { orderBy: { sortOrder: 'asc' } } },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
    return estimates.map((e) => this.formatEstimate(e));
  }

  async saveEstimate(eventId: string, userId: string, dto: SaveBudgetEstimateDto, ipAddress?: string) {
    await this.assertCalculatorEnabled();
    if (this.subscriptions?.assertCanSaveBudgetEstimate) {
      await this.subscriptions.assertCanSaveBudgetEstimate(eventId, userId);
    }
    const fnIds = (dto.functions || [])
      .map((f) => f.eventFunctionId)
      .filter((id): id is string => Boolean(id));
    if (fnIds.length > 0) {
      const validFns = await this.prisma.eventFunction.count({
        where: { id: { in: fnIds }, eventId, deletedAt: null },
      });
      if (validFns !== fnIds.length) {
        throw new BadRequestException('All referenced functions must belong to this event');
      }
    }

    const calculated = await this.estimatePublic(dto);
    const estimateId = crypto.randomUUID();
    const makePrimary = dto.isPrimary !== false;

    const saved = await this.prisma.$transaction(async (tx) => {
      if (makePrimary) {
        await tx.budgetEstimate.updateMany({
          where: { eventId, deletedAt: null, isPrimary: true },
          data: { isPrimary: false },
        });
      }
      return tx.budgetEstimate.create({
        data: {
          id: estimateId,
          eventId,
          createdById: userId,
          scenarioName: dto.scenarioName.trim(),
          isPrimary: makePrimary,
          isLocked: false,
          country: calculated.country,
          state: calculated.state,
          city: calculated.city,
          currency: calculated.currency,
          serviceTier: calculated.serviceTier as unknown as BudgetServiceTier,
          daysCount: calculated.daysCount,
          guestCount: calculated.guestCount,
          roomsCount: calculated.roomsCount,
          nightsCount: calculated.nightsCount,
          contingencyPercent: new Prisma.Decimal(calculated.contingencyPercent.toFixed(2)),
          taxPercent: new Prisma.Decimal(calculated.taxPercent.toFixed(2)),
          subtotalMin: new Prisma.Decimal(calculated.subtotalMin.toFixed(2)),
          subtotalTypical: new Prisma.Decimal(calculated.subtotalTypical.toFixed(2)),
          subtotalMax: new Prisma.Decimal(calculated.subtotalMax.toFixed(2)),
          contingencyAmount: new Prisma.Decimal(calculated.contingencyAmount.toFixed(2)),
          taxAmount: new Prisma.Decimal(calculated.taxAmount.toFixed(2)),
          totalMin: new Prisma.Decimal(calculated.totalMin.toFixed(2)),
          totalTypical: new Prisma.Decimal(calculated.totalTypical.toFixed(2)),
          totalMax: new Prisma.Decimal(calculated.totalMax.toFixed(2)),
          inputsSnapshot: dto as unknown as Prisma.InputJsonValue,
          assumptionsUsed: calculated.assumptionsUsed as unknown as Prisma.InputJsonValue,
          lineItems: {
            create: calculated.lines.map((line, idx) => ({
              id: crypto.randomUUID(),
              rateCardId: line.rateCardId || null,
              eventFunctionId: line.eventFunctionId || null,
              scopeType: line.scopeType as unknown as FinancialScope,
              category: line.category,
              label: line.label,
              unitType: line.unitType as unknown as RateUnitType,
              quantity: new Prisma.Decimal(line.quantity.toFixed(2)),
              rateSourceKind: line.rateSourceKind,
              rateSourceLabel: line.rateSourceLabel || null,
              rateSnapshotAt: line.rateSnapshotAt ? new Date(line.rateSnapshotAt) : new Date(),
              unitRateMin: new Prisma.Decimal(line.unitRateMin.toFixed(2)),
              unitRateTypical: new Prisma.Decimal(line.unitRateTypical.toFixed(2)),
              unitRateMax: new Prisma.Decimal(line.unitRateMax.toFixed(2)),
              customUnitRate:
                line.customUnitRate !== null
                  ? new Prisma.Decimal(line.customUnitRate.toFixed(2))
                  : null,
              lineTotalMin: new Prisma.Decimal(line.lineTotalMin.toFixed(2)),
              lineTotalTypical: new Prisma.Decimal(line.lineTotalTypical.toFixed(2)),
              lineTotalMax: new Prisma.Decimal(line.lineTotalMax.toFixed(2)),
              isIncluded: line.isIncluded,
              sortOrder: idx + 1,
            })),
          },
        },
        include: { lineItems: { orderBy: { sortOrder: 'asc' } } },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'BUDGET_ESTIMATE_SAVED',
      entityType: 'BudgetEstimate',
      entityId: saved.id,
      ipAddress,
      metadata: {
        scenarioName: saved.scenarioName,
        totalTypical: Number(saved.totalTypical),
        currency: saved.currency,
      },
    });

    return this.formatEstimate(saved);
  }

  async updateEstimate(
    eventId: string,
    estimateId: string,
    userId: string,
    dto: UpdateBudgetEstimateDto,
  ) {
    await this.assertCalculatorEnabled();
    const existing = await this.prisma.budgetEstimate.findFirst({
      where: { id: estimateId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Budget scenario not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary === true) {
        await tx.budgetEstimate.updateMany({
          where: { eventId, deletedAt: null, isPrimary: true },
          data: { isPrimary: false },
        });
      }
      return tx.budgetEstimate.update({
        where: { id: estimateId },
        data: {
          ...(dto.scenarioName !== undefined ? { scenarioName: dto.scenarioName.trim() } : {}),
          ...(dto.isPrimary !== undefined ? { isPrimary: dto.isPrimary } : {}),
          ...(dto.isLocked !== undefined ? { isLocked: dto.isLocked } : {}),
        },
        include: { lineItems: { orderBy: { sortOrder: 'asc' } } },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'BUDGET_ESTIMATE_UPDATED',
      entityType: 'BudgetEstimate',
      entityId: estimateId,
      metadata: { ...dto },
    });

    return this.formatEstimate(updated);
  }

  async deleteEstimate(eventId: string, estimateId: string, userId: string) {
    await this.assertCalculatorEnabled();
    const existing = await this.prisma.budgetEstimate.findFirst({
      where: { id: estimateId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Budget scenario not found');
    await this.prisma.budgetEstimate.update({
      where: { id: estimateId },
      data: { deletedAt: new Date(), isPrimary: false },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'BUDGET_ESTIMATE_DELETED',
      entityType: 'BudgetEstimate',
      entityId: estimateId,
    });
    return { deleted: true };
  }
}

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private async assertLedgerEnabled() {
    if (!this.subscriptions?.isFeatureEnabled) return;
    const enabled = await this.subscriptions.isFeatureEnabled(
      V2_FEATURE_FLAG_KEYS.EXPENSE_LEDGER,
    );
    if (!enabled) {
      throw new ForbiddenException('Expense & Payment Ledger feature is currently disabled.');
    }
  }

  private async validateExpenseRefs(
    eventId: string,
    refs: {
      eventFunctionId?: string | null;
      eventVendorId?: string | null;
      allocations?: AllocationSplitDto[];
      attachments?: AttachmentRefDto[];
    },
  ) {
    if (refs.eventFunctionId) {
      const fn = await this.prisma.eventFunction.findFirst({
        where: { id: refs.eventFunctionId, eventId, deletedAt: null },
        select: { id: true },
      });
      if (!fn) throw new BadRequestException('Selected function does not belong to this event');
    }
    if (refs.eventVendorId) {
      const v = await this.prisma.eventVendor.findFirst({
        where: { id: refs.eventVendorId, eventId, deletedAt: null },
        select: { id: true },
      });
      if (!v) throw new BadRequestException('Selected vendor does not belong to this event');
    }
    if (refs.allocations && refs.allocations.length > 0) {
      const fnIds = Array.from(new Set(refs.allocations.map((a) => a.eventFunctionId)));
      if (fnIds.length !== refs.allocations.length) {
        throw new BadRequestException('Duplicate function IDs in expense allocations');
      }
      const validFns = await this.prisma.eventFunction.count({
        where: { id: { in: fnIds }, eventId, deletedAt: null },
      });
      if (validFns !== fnIds.length) {
        throw new BadRequestException('All allocated functions must belong to this event');
      }
    }
    if (refs.attachments && refs.attachments.length > 0) {
      const assetIds = refs.attachments.map((a) => a.mediaAssetId);
      const validAssets = await this.prisma.mediaAsset.count({
        where: { id: { in: assetIds }, eventId, deletedAt: null },
      });
      if (validAssets !== assetIds.length) {
        throw new BadRequestException('All attachments must belong to this event');
      }
    }
  }

  private enrichExpense(exp: any) {
    const rec = computeExpenseReconciliation({
      status: exp.status as SharedExpenseStatus,
      plannedAmount: Number(exp.plannedAmount),
      estimatedAmount: Number(exp.estimatedAmount),
      quotedAmount: exp.quotedAmount !== null ? Number(exp.quotedAmount) : null,
      agreedAmount: exp.agreedAmount !== null ? Number(exp.agreedAmount) : null,
      payments: (exp.payments || []).map((p: any) => ({
        paymentType: p.paymentType as SharedPayType,
        status: p.status as SharedPayStatus,
        amount: Number(p.amount),
      })),
    });

    return {
      ...exp,
      plannedAmount: Number(exp.plannedAmount),
      estimatedAmount: Number(exp.estimatedAmount),
      quotedAmount: exp.quotedAmount !== null ? Number(exp.quotedAmount) : null,
      agreedAmount: exp.agreedAmount !== null ? Number(exp.agreedAmount) : null,
      allocations: (exp.allocations || []).map((a: any) => ({
        ...a,
        allocatedPercent: a.allocatedPercent !== null ? Number(a.allocatedPercent) : null,
        allocatedAmount: Number(a.allocatedAmount),
      })),
      payments: (exp.payments || []).map((p: any) => ({
        ...p,
        amount: Number(p.amount),
      })),
      reconciliation: rec,
    };
  }

  async listExpenses(
    eventId: string,
    filter?: {
      status?: ExpenseStatus;
      category?: string;
      eventVendorId?: string;
      eventFunctionId?: string;
    },
  ) {
    await this.assertLedgerEnabled();
    const rows = await this.prisma.expense.findMany({
      where: {
        eventId,
        deletedAt: null,
        ...(filter?.status ? { status: filter.status } : {}),
        ...(filter?.category ? { category: filter.category } : {}),
        ...(filter?.eventVendorId ? { eventVendorId: filter.eventVendorId } : {}),
        ...(filter?.eventFunctionId
          ? {
              OR: [
                { eventFunctionId: filter.eventFunctionId },
                { allocations: { some: { eventFunctionId: filter.eventFunctionId } } },
              ],
            }
          : {}),
      },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
        eventFunction: { select: { id: true, title: true } },
        allocations: {
          include: { eventFunction: { select: { id: true, title: true } } },
        },
        payments: { orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }] },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
    return rows.map((r) => this.enrichExpense(r));
  }

  async getBudgetSummary(eventId: string) {
    // Allow summary when either budgetCalculator or expenseLedger is enabled
    const calcEnabled = this.subscriptions?.isFeatureEnabled
      ? await this.subscriptions.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.BUDGET_CALCULATOR)
      : true;
    const expEnabled = this.subscriptions?.isFeatureEnabled
      ? await this.subscriptions.isFeatureEnabled(V2_FEATURE_FLAG_KEYS.EXPENSE_LEDGER)
      : true;
    if (!calcEnabled && !expEnabled) {
      throw new ForbiddenException('Budget and Expense modules are currently disabled.');
    }

    const [primaryEstimate, expenses, functions, acceptedRsvps, confirmedVendors] =
      await Promise.all([
        this.prisma.budgetEstimate.findFirst({
          where: { eventId, deletedAt: null },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
        }),
        this.prisma.expense.findMany({
          where: { eventId, deletedAt: null },
          include: {
            eventFunction: { select: { id: true, title: true } },
            allocations: { include: { eventFunction: { select: { id: true, title: true } } } },
            payments: true,
          },
        }),
        this.prisma.eventFunction.findMany({
          where: { eventId, deletedAt: null },
          select: { id: true, title: true },
          orderBy: { sortOrder: 'asc' },
        }),
        this.prisma.rSVP.findMany({
          where: { eventId, status: RsvpStatus.ACCEPTED },
          select: { adultsCount: true, childrenCount: true },
        }),
        this.prisma.eventVendor.count({
          where: { eventId, deletedAt: null, status: 'CONFIRMED' },
        }),
      ]);

    const primaryCurrency = primaryEstimate?.currency || expenses[0]?.currency || 'INR';
    const enriched = expenses.map((e) => this.enrichExpense(e));

    // Group strictly per currency; never mix currencies silently
    const byCurrencyMap = new Map<
      string,
      {
        currency: string;
        plannedExpensesMinor: number;
        estimatedMinor: number;
        committedMinor: number;
        netPaidMinor: number;
        outstandingMinor: number;
        overpaidMinor: number;
        sunkPaidMinor: number;
      }
    >();

    const categoryTotalsMap = new Map<
      string,
      { category: string; planned: number; committed: number; paid: number; outstanding: number }
    >();

    const fnTotalsMap = new Map<
      string,
      { functionId: string | null; title: string; committedMinor: number; estimatedMinor: number }
    >();
    for (const f of functions) {
      fnTotalsMap.set(f.id, { functionId: f.id, title: f.title, committedMinor: 0, estimatedMinor: 0 });
    }
    const SHARED_KEY = '__SHARED__';
    fnTotalsMap.set(SHARED_KEY, {
      functionId: null,
      title: 'Shared Event-Wide Services',
      committedMinor: 0,
      estimatedMinor: 0,
    });

    const now = new Date();
    let overdueCommitmentsCount = 0;

    for (const item of enriched) {
      const cur = item.currency || 'INR';
      const bucket = byCurrencyMap.get(cur) || {
        currency: cur,
        plannedExpensesMinor: 0,
        estimatedMinor: 0,
        committedMinor: 0,
        netPaidMinor: 0,
        outstandingMinor: 0,
        overpaidMinor: 0,
        sunkPaidMinor: 0,
      };

      const isCancelled = item.status === ExpenseStatus.CANCELLED;
      if (!isCancelled) {
        bucket.plannedExpensesMinor += toMinorUnits(item.plannedAmount);
        bucket.estimatedMinor += toMinorUnits(item.estimatedAmount);
        bucket.committedMinor += toMinorUnits(item.reconciliation.committedAmount);
        bucket.netPaidMinor += toMinorUnits(item.reconciliation.netPaid);
        bucket.outstandingMinor += toMinorUnits(item.reconciliation.outstanding);
        bucket.overpaidMinor += toMinorUnits(item.reconciliation.overpaidAmount);
        if (item.reconciliation.outstanding > 0 && item.dueDate && new Date(item.dueDate) < now) {
          overdueCommitmentsCount += 1;
        }
      } else {
        bucket.sunkPaidMinor += toMinorUnits(item.reconciliation.sunkPaidOnCancelled);
      }
      byCurrencyMap.set(cur, bucket);

      if (cur === primaryCurrency && !isCancelled) {
        const cat = categoryTotalsMap.get(item.category) || {
          category: item.category,
          planned: 0,
          committed: 0,
          paid: 0,
          outstanding: 0,
        };
        cat.planned += item.plannedAmount;
        cat.committed += item.reconciliation.committedAmount;
        cat.paid += item.reconciliation.netPaid;
        cat.outstanding += item.reconciliation.outstanding;
        categoryTotalsMap.set(item.category, cat);

        // Function breakdown: never double-count shared items!
        const commMinor = toMinorUnits(item.reconciliation.committedAmount);
        const estMinor = toMinorUnits(item.estimatedAmount);
        if (item.scope === FinancialScope.FUNCTION && item.eventFunctionId) {
          const slot = fnTotalsMap.get(item.eventFunctionId);
          if (slot) {
            slot.committedMinor += commMinor;
            slot.estimatedMinor += estMinor;
          }
        } else if (item.allocations && item.allocations.length > 0) {
          let allocSumMinor = 0;
          for (const alloc of item.allocations) {
            const allocM = toMinorUnits(alloc.allocatedAmount);
            allocSumMinor += allocM;
            const slot = fnTotalsMap.get(alloc.eventFunctionId);
            if (slot) {
              slot.committedMinor += allocM;
            }
          }
          const remainder = Math.max(0, commMinor - allocSumMinor);
          if (remainder > 0) {
            fnTotalsMap.get(SHARED_KEY)!.committedMinor += remainder;
          }
          fnTotalsMap.get(SHARED_KEY)!.estimatedMinor += estMinor;
        } else {
          fnTotalsMap.get(SHARED_KEY)!.committedMinor += commMinor;
          fnTotalsMap.get(SHARED_KEY)!.estimatedMinor += estMinor;
        }
      }
    }

    const primaryBucket = byCurrencyMap.get(primaryCurrency) || {
      currency: primaryCurrency,
      plannedExpensesMinor: 0,
      estimatedMinor: 0,
      committedMinor: 0,
      netPaidMinor: 0,
      outstandingMinor: 0,
      overpaidMinor: 0,
      sunkPaidMinor: 0,
    };

    const plannedBudgetMinor = primaryEstimate
      ? toMinorUnits(Number(primaryEstimate.totalTypical))
      : primaryBucket.plannedExpensesMinor;

    const remainingUncommittedMinor = plannedBudgetMinor - primaryBucket.committedMinor;
    const varianceMinor = primaryBucket.committedMinor - plannedBudgetMinor;

    const rsvpAttendingTotal = acceptedRsvps.reduce(
      (sum, r) => sum + r.adultsCount + r.childrenCount,
      0,
    );

    const rsvpSuggestion =
      primaryEstimate &&
      rsvpAttendingTotal > 0 &&
      rsvpAttendingTotal !== primaryEstimate.guestCount
        ? {
            currentEstimateGuestCount: primaryEstimate.guestCount,
            confirmedRsvpHeadcount: rsvpAttendingTotal,
            message: `Confirmed RSVP headcount (${rsvpAttendingTotal}) differs from your active budget scenario (${primaryEstimate.guestCount} guests). Preview an updated estimate without changing locked commitments.`,
          }
        : null;

    return {
      primaryCurrency,
      hasPrimaryEstimate: Boolean(primaryEstimate),
      primaryEstimateId: primaryEstimate?.id || null,
      primaryEstimateName: primaryEstimate?.scenarioName || null,
      plannedBudget: fromMinorUnits(plannedBudgetMinor),
      totalEstimated: fromMinorUnits(primaryBucket.estimatedMinor),
      totalCommitted: fromMinorUnits(primaryBucket.committedMinor),
      totalNetPaid: fromMinorUnits(primaryBucket.netPaidMinor),
      totalOutstanding: fromMinorUnits(primaryBucket.outstandingMinor),
      overpaidTotal: fromMinorUnits(primaryBucket.overpaidMinor),
      sunkPaidOnCancelled: fromMinorUnits(primaryBucket.sunkPaidMinor),
      remainingUncommitted: fromMinorUnits(remainingUncommittedMinor),
      variance: fromMinorUnits(varianceMinor),
      overdueCommitmentsCount,
      confirmedVendorsCount: confirmedVendors,
      byCurrency: Array.from(byCurrencyMap.values()).map((b) => ({
        currency: b.currency,
        plannedExpenses: fromMinorUnits(b.plannedExpensesMinor),
        estimated: fromMinorUnits(b.estimatedMinor),
        committed: fromMinorUnits(b.committedMinor),
        netPaid: fromMinorUnits(b.netPaidMinor),
        outstanding: fromMinorUnits(b.outstandingMinor),
        overpaid: fromMinorUnits(b.overpaidMinor),
        sunkPaidOnCancelled: fromMinorUnits(b.sunkPaidMinor),
      })),
      categoryBreakdown: Array.from(categoryTotalsMap.values()),
      functionBreakdown: Array.from(fnTotalsMap.values()).map((f) => ({
        functionId: f.functionId,
        title: f.title,
        committed: fromMinorUnits(f.committedMinor),
        estimated: fromMinorUnits(f.estimatedMinor),
      })),
      rsvpSuggestion,
    };
  }

  private assertAllocationInvariant(
    targetMinor: number,
    allocations?: AllocationSplitDto[],
  ) {
    if (!allocations || allocations.length === 0) return;
    const sumMinor = allocations.reduce((s, a) => s + toMinorUnits(a.allocatedAmount), 0);
    if (targetMinor > 0 && sumMinor > targetMinor) {
      throw new BadRequestException(
        `Allocated function splits (${fromMinorUnits(sumMinor)}) cannot exceed total expense amount (${fromMinorUnits(targetMinor)}).`,
      );
    }
  }

  async createExpense(eventId: string, userId: string, dto: CreateExpenseDto, ipAddress?: string) {
    await this.assertLedgerEnabled();
    if (this.subscriptions?.assertCanCreateExpense) {
      await this.subscriptions.assertCanCreateExpense(eventId, userId);
    }
    await this.validateExpenseRefs(eventId, {
      eventFunctionId: dto.eventFunctionId,
      eventVendorId: dto.eventVendorId,
      allocations: dto.allocations,
      attachments: dto.attachments,
    });

    if (dto.scope === FinancialScope.FUNCTION && !dto.eventFunctionId) {
      throw new BadRequestException('Function-scoped expenses must reference an eventFunctionId');
    }

    const targetAmt =
      dto.agreedAmount ?? dto.quotedAmount ?? dto.estimatedAmount ?? dto.plannedAmount ?? 0;
    this.assertAllocationInvariant(toMinorUnits(targetAmt), dto.allocations);

    const expId = crypto.randomUUID();
    const created = await this.prisma.expense.create({
      data: {
        id: expId,
        eventId,
        createdById: userId,
        eventVendorId: dto.eventVendorId || null,
        eventFunctionId: dto.scope === FinancialScope.FUNCTION ? dto.eventFunctionId || null : null,
        scope: dto.scope ?? FinancialScope.EVENT,
        category: dto.category.trim(),
        title: dto.title.trim(),
        status: dto.status ?? ExpenseStatus.PLANNED,
        currency: (dto.currency || 'INR').toUpperCase(),
        plannedAmount: new Prisma.Decimal((dto.plannedAmount ?? 0).toFixed(2)),
        estimatedAmount: new Prisma.Decimal((dto.estimatedAmount ?? 0).toFixed(2)),
        quotedAmount:
          dto.quotedAmount !== undefined && dto.quotedAmount !== null
            ? new Prisma.Decimal(dto.quotedAmount.toFixed(2))
            : null,
        agreedAmount:
          dto.agreedAmount !== undefined && dto.agreedAmount !== null
            ? new Prisma.Decimal(dto.agreedAmount.toFixed(2))
            : null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        notes: dto.notes?.trim() || null,
        attachments: (dto.attachments || []) as unknown as Prisma.InputJsonValue,
        ...(dto.allocations && dto.allocations.length > 0
          ? {
              allocations: {
                create: dto.allocations.map((a) => ({
                  id: crypto.randomUUID(),
                  eventId,
                  eventFunctionId: a.eventFunctionId,
                  allocatedPercent:
                    a.allocatedPercent !== undefined && a.allocatedPercent !== null
                      ? new Prisma.Decimal(a.allocatedPercent.toFixed(2))
                      : null,
                  allocatedAmount: new Prisma.Decimal(a.allocatedAmount.toFixed(2)),
                })),
              },
            }
          : {}),
      },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
        eventFunction: { select: { id: true, title: true } },
        allocations: { include: { eventFunction: { select: { id: true, title: true } } } },
        payments: true,
      },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EXPENSE_CREATED',
      entityType: 'Expense',
      entityId: created.id,
      ipAddress,
      metadata: {
        title: created.title,
        category: created.category,
        status: created.status,
        agreedAmount: created.agreedAmount ? Number(created.agreedAmount) : null,
      },
    });

    return this.enrichExpense(created);
  }

  async updateExpense(
    eventId: string,
    expenseId: string,
    userId: string,
    dto: UpdateExpenseDto,
    ipAddress?: string,
  ) {
    await this.assertLedgerEnabled();
    const existing = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId, deletedAt: null },
      include: { payments: true, allocations: true },
    });
    if (!existing) throw new NotFoundException('Expense not found');

    await this.validateExpenseRefs(eventId, {
      eventFunctionId: dto.eventFunctionId,
      eventVendorId: dto.eventVendorId,
      attachments: dto.attachments,
    });

    const nextScope = dto.scope ?? existing.scope;
    const nextFnId =
      nextScope === FinancialScope.FUNCTION
        ? dto.eventFunctionId !== undefined
          ? dto.eventFunctionId
          : existing.eventFunctionId
        : null;
    if (nextScope === FinancialScope.FUNCTION && !nextFnId) {
      throw new BadRequestException('Function-scoped expenses must reference an eventFunctionId');
    }

    const updated = await this.prisma.expense.update({
      where: { id: expenseId },
      data: {
        ...(dto.scope !== undefined ? { scope: dto.scope } : {}),
        ...(dto.scope !== undefined || dto.eventFunctionId !== undefined
          ? { eventFunctionId: nextFnId }
          : {}),
        ...(dto.eventVendorId !== undefined ? { eventVendorId: dto.eventVendorId } : {}),
        ...(dto.category !== undefined ? { category: dto.category.trim() } : {}),
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.plannedAmount !== undefined
          ? { plannedAmount: new Prisma.Decimal(dto.plannedAmount.toFixed(2)) }
          : {}),
        ...(dto.estimatedAmount !== undefined
          ? { estimatedAmount: new Prisma.Decimal(dto.estimatedAmount.toFixed(2)) }
          : {}),
        ...(dto.quotedAmount !== undefined
          ? {
              quotedAmount:
                dto.quotedAmount !== null ? new Prisma.Decimal(dto.quotedAmount.toFixed(2)) : null,
            }
          : {}),
        ...(dto.agreedAmount !== undefined
          ? {
              agreedAmount:
                dto.agreedAmount !== null ? new Prisma.Decimal(dto.agreedAmount.toFixed(2)) : null,
            }
          : {}),
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate ? new Date(dto.dueDate) : null } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
        ...(dto.attachments !== undefined
          ? { attachments: dto.attachments as unknown as Prisma.InputJsonValue }
          : {}),
      },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
        eventFunction: { select: { id: true, title: true } },
        allocations: { include: { eventFunction: { select: { id: true, title: true } } } },
        payments: { orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }] },
      },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EXPENSE_UPDATED',
      entityType: 'Expense',
      entityId: expenseId,
      ipAddress,
      metadata: {
        before: {
          status: existing.status,
          agreedAmount: existing.agreedAmount ? Number(existing.agreedAmount) : null,
        },
        after: {
          status: updated.status,
          agreedAmount: updated.agreedAmount ? Number(updated.agreedAmount) : null,
        },
      },
    });

    return this.enrichExpense(updated);
  }

  async setAllocations(
    eventId: string,
    expenseId: string,
    userId: string,
    dto: SetExpenseAllocationsDto,
    ipAddress?: string,
  ) {
    await this.assertLedgerEnabled();
    const existing = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Expense not found');

    await this.validateExpenseRefs(eventId, { allocations: dto.allocations });
    const targetMinor = toMinorUnits(
      existing.agreedAmount !== null
        ? Number(existing.agreedAmount)
        : existing.quotedAmount !== null
          ? Number(existing.quotedAmount)
          : Number(existing.estimatedAmount),
    );
    this.assertAllocationInvariant(targetMinor, dto.allocations);

    await this.prisma.$transaction(async (tx) => {
      await tx.expenseFunctionAllocation.deleteMany({ where: { expenseId, eventId } });
      if (dto.allocations.length > 0) {
        await tx.expenseFunctionAllocation.createMany({
          data: dto.allocations.map((a) => ({
            id: crypto.randomUUID(),
            eventId,
            expenseId,
            eventFunctionId: a.eventFunctionId,
            allocatedPercent:
              a.allocatedPercent !== undefined && a.allocatedPercent !== null
                ? new Prisma.Decimal(a.allocatedPercent.toFixed(2))
                : null,
            allocatedAmount: new Prisma.Decimal(a.allocatedAmount.toFixed(2)),
          })),
        });
      }
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EXPENSE_ALLOCATIONS_UPDATED',
      entityType: 'Expense',
      entityId: expenseId,
      ipAddress,
      metadata: { count: dto.allocations.length },
    });

    const refreshed = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
        eventFunction: { select: { id: true, title: true } },
        allocations: { include: { eventFunction: { select: { id: true, title: true } } } },
        payments: { orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }] },
      },
    });
    return this.enrichExpense(refreshed);
  }

  async deleteExpense(eventId: string, expenseId: string, userId: string, ipAddress?: string) {
    await this.assertLedgerEnabled();
    const existing = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Expense not found');
    await this.prisma.expense.update({
      where: { id: expenseId },
      data: { deletedAt: new Date() },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EXPENSE_DELETED',
      entityType: 'Expense',
      entityId: expenseId,
      ipAddress,
    });
    return { deleted: true };
  }

  async recordPayment(
    eventId: string,
    expenseId: string,
    userId: string,
    dto: RecordPaymentDto,
    ipAddress?: string,
  ) {
    await this.assertLedgerEnabled();
    const existing = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId, deletedAt: null },
      include: { payments: true },
    });
    if (!existing) throw new NotFoundException('Expense not found');

    const payCurrency = (dto.currency || existing.currency).toUpperCase();
    if (payCurrency !== existing.currency) {
      throw new BadRequestException(
        `Payment currency (${payCurrency}) must match expense currency (${existing.currency})`,
      );
    }

    await this.validateExpenseRefs(eventId, { attachments: dto.attachments });

    const createdPayment = await this.prisma.paymentRecord.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        expenseId,
        recordedById: userId,
        paymentType: dto.paymentType,
        status: PaymentRecordStatus.RECORDED,
        amount: new Prisma.Decimal(dto.amount.toFixed(2)),
        currency: payCurrency,
        paymentDate: new Date(dto.paymentDate),
        paymentMethod: dto.paymentMethod ?? PaymentMethod.UPI,
        referenceNumber: dto.referenceNumber?.trim() || null,
        notes: dto.notes?.trim() || null,
        attachments: (dto.attachments || []) as unknown as Prisma.InputJsonValue,
      },
    });

    const nextPayments = [...existing.payments, createdPayment];
    const rec = computeExpenseReconciliation({
      status: existing.status as SharedExpenseStatus,
      plannedAmount: Number(existing.plannedAmount),
      estimatedAmount: Number(existing.estimatedAmount),
      quotedAmount: existing.quotedAmount !== null ? Number(existing.quotedAmount) : null,
      agreedAmount: existing.agreedAmount !== null ? Number(existing.agreedAmount) : null,
      payments: nextPayments.map((p) => ({
        paymentType: p.paymentType as SharedPayType,
        status: p.status as SharedPayStatus,
        amount: Number(p.amount),
      })),
    });

    if (
      existing.status !== ExpenseStatus.CANCELLED &&
      rec.suggestedStatus !== (existing.status as unknown as SharedExpenseStatus)
    ) {
      await this.prisma.expense.update({
        where: { id: expenseId },
        data: { status: rec.suggestedStatus as unknown as ExpenseStatus },
      });
    }

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'PAYMENT_RECORDED',
      entityType: 'PaymentRecord',
      entityId: createdPayment.id,
      ipAddress,
      metadata: {
        expenseId,
        paymentType: createdPayment.paymentType,
        amount: Number(createdPayment.amount),
        currency: createdPayment.currency,
      },
    });

    const refreshed = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
        eventFunction: { select: { id: true, title: true } },
        allocations: { include: { eventFunction: { select: { id: true, title: true } } } },
        payments: { orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }] },
      },
    });
    return this.enrichExpense(refreshed);
  }

  async voidPayment(
    eventId: string,
    expenseId: string,
    paymentId: string,
    userId: string,
    dto: VoidPaymentDto,
    ipAddress?: string,
  ) {
    await this.assertLedgerEnabled();
    const payment = await this.prisma.paymentRecord.findFirst({
      where: { id: paymentId, expenseId, eventId },
    });
    if (!payment) throw new NotFoundException('Payment record not found');
    if (payment.status === PaymentRecordStatus.VOIDED) {
      throw new BadRequestException('Payment record is already voided');
    }

    await this.prisma.paymentRecord.update({
      where: { id: paymentId },
      data: {
        status: PaymentRecordStatus.VOIDED,
        voidReason: dto.voidReason.trim(),
        voidedAt: new Date(),
      },
    });

    const existing = await this.prisma.expense.findFirst({
      where: { id: expenseId, eventId, deletedAt: null },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
        eventFunction: { select: { id: true, title: true } },
        allocations: { include: { eventFunction: { select: { id: true, title: true } } } },
        payments: { orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }] },
      },
    });
    if (!existing) throw new NotFoundException('Expense not found');

    const enriched = this.enrichExpense(existing);
    if (
      existing.status !== ExpenseStatus.CANCELLED &&
      enriched.reconciliation.suggestedStatus !== (existing.status as unknown as SharedExpenseStatus)
    ) {
      await this.prisma.expense.update({
        where: { id: expenseId },
        data: { status: enriched.reconciliation.suggestedStatus as unknown as ExpenseStatus },
      });
      enriched.status = enriched.reconciliation.suggestedStatus as unknown as ExpenseStatus;
    }

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'PAYMENT_VOIDED',
      entityType: 'PaymentRecord',
      entityId: paymentId,
      ipAddress,
      metadata: { expenseId, voidReason: dto.voidReason.trim(), amount: Number(payment.amount) },
    });

    return enriched;
  }
}

@ApiTags('Public Budget Calculator')
@Controller('public/budget')
export class PublicBudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'List public budget calculator items, tiers, and available cities' })
  getCatalog() {
    return this.budgetService.getPublicCatalog();
  }

  @Post('estimate')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Calculate a stateless celebration budget estimate without login' })
  estimate(@Body() dto: EstimateBudgetDto) {
    return this.budgetService.estimatePublic(dto);
  }
}

@ApiTags('Super Admin Rate Cards')
@Controller('super-admin/rate-cards')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
@ApiBearerAuth()
export class SuperAdminRateCardsController {
  constructor(private readonly budgetService: BudgetService) {}

  @Get()
  @ApiOperation({ summary: 'List benchmark budget rate cards for administration' })
  list(
    @Query('country') country?: string,
    @Query('city') city?: string,
    @Query('tier') tier?: string,
  ) {
    return this.budgetService.listRateCards({ country, city, tier });
  }

  @Post()
  @ApiOperation({ summary: 'Create a benchmark budget rate card' })
  create(
    @CurrentUser() actor: AuthUser,
    @Body() dto: CreateRateCardDto,
    @Req() req: Request,
  ) {
    return this.budgetService.createRateCard(actor.id, dto, req.ip);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a benchmark budget rate card' })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateRateCardDto,
    @Req() req: Request,
  ) {
    return this.budgetService.updateRateCard(actor.id, id, dto, req.ip);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a benchmark budget rate card' })
  remove(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.budgetService.deleteRateCard(actor.id, id, req.ip);
  }
}

@ApiTags('Event Budget')
@Controller('events/:eventId/budget')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@RequireEventPermissions(CollaboratorPermission.MANAGE_FINANCE)
@ApiBearerAuth()
export class EventBudgetController {
  constructor(
    private readonly budgetService: BudgetService,
    private readonly expensesService: ExpensesService,
  ) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get event budget & financial ledger rollup summary (owner/MANAGE_FINANCE)' })
  getSummary(@Param('eventId') eventId: string) {
    return this.expensesService.getBudgetSummary(eventId);
  }

  @Get('estimates')
  @ApiOperation({ summary: 'List saved budget scenarios with immutable line snapshots' })
  listEstimates(@Param('eventId') eventId: string) {
    return this.budgetService.listEstimates(eventId);
  }

  @Post('save')
  @ApiOperation({ summary: 'Save a budget scenario snapshot onto an event' })
  saveEstimate(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SaveBudgetEstimateDto,
    @Req() req: Request,
  ) {
    return this.budgetService.saveEstimate(eventId, user.id, dto, req.ip);
  }

  @Patch('estimates/:estimateId')
  @ApiOperation({ summary: 'Rename, lock/unlock, or mark primary a saved budget scenario' })
  updateEstimate(
    @Param('eventId') eventId: string,
    @Param('estimateId') estimateId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateBudgetEstimateDto,
  ) {
    return this.budgetService.updateEstimate(eventId, estimateId, user.id, dto);
  }

  @Delete('estimates/:estimateId')
  @ApiOperation({ summary: 'Delete a saved budget scenario' })
  deleteEstimate(
    @Param('eventId') eventId: string,
    @Param('estimateId') estimateId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.budgetService.deleteEstimate(eventId, estimateId, user.id);
  }
}

@ApiTags('Event Expenses & Payments')
@Controller('events/:eventId/expenses')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@RequireEventPermissions(CollaboratorPermission.MANAGE_FINANCE)
@ApiBearerAuth()
export class EventExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'List event expenses with allocations and payment reconciliations' })
  list(
    @Param('eventId') eventId: string,
    @Query('status') status?: ExpenseStatus,
    @Query('category') category?: string,
    @Query('eventVendorId') eventVendorId?: string,
    @Query('eventFunctionId') eventFunctionId?: string,
  ) {
    return this.expensesService.listExpenses(eventId, {
      status,
      category,
      eventVendorId,
      eventFunctionId,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Create an event or shared multi-function expense item' })
  create(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateExpenseDto,
    @Req() req: Request,
  ) {
    return this.expensesService.createExpense(eventId, user.id, dto, req.ip);
  }

  @Patch(':expenseId')
  @ApiOperation({ summary: 'Update an expense commitment or amount (writes audit log diff)' })
  update(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateExpenseDto,
    @Req() req: Request,
  ) {
    return this.expensesService.updateExpense(eventId, expenseId, user.id, dto, req.ip);
  }

  @Put(':expenseId/allocations')
  @ApiOperation({ summary: 'Set shared expense function allocations without exceeding agreed total' })
  setAllocations(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SetExpenseAllocationsDto,
    @Req() req: Request,
  ) {
    return this.expensesService.setAllocations(eventId, expenseId, user.id, dto, req.ip);
  }

  @Delete(':expenseId')
  @ApiOperation({ summary: 'Soft-delete an expense item' })
  remove(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.expensesService.deleteExpense(eventId, expenseId, user.id, req.ip);
  }

  @Post(':expenseId/payments')
  @ApiOperation({ summary: 'Record a deposit, milestone, balance, refund, or adjustment ledger entry' })
  recordPayment(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RecordPaymentDto,
    @Req() req: Request,
  ) {
    return this.expensesService.recordPayment(eventId, expenseId, user.id, dto, req.ip);
  }

  @Post(':expenseId/payments/:paymentId/void')
  @ApiOperation({ summary: 'Void a recorded payment ledger entry with mandatory audit reason' })
  voidPayment(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @Param('paymentId') paymentId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: VoidPaymentDto,
    @Req() req: Request,
  ) {
    return this.expensesService.voidPayment(eventId, expenseId, paymentId, user.id, dto, req.ip);
  }
}

@Module({
  controllers: [
    PublicBudgetController,
    SuperAdminRateCardsController,
    EventBudgetController,
    EventExpensesController,
  ],
  providers: [BudgetService, ExpensesService],
  exports: [BudgetService, ExpensesService],
})
export class BudgetModule {}
