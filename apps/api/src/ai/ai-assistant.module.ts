import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AiSuggestionStatus,
  AiSuggestionType,
  BudgetServiceTier,
  Prisma,
  ProviderVerificationStatus,
  RateUnitType,
  RsvpStatus,
  TaskPriority,
  TaskStatus,
} from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import * as crypto from 'crypto';
import {
  AiSuggestionType as SharedAiType,
  CollaboratorPermission,
  EXTENDED_TASK_CATEGORIES,
  sanitizeEventSummaryForAi,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { isValidUuid } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';

class GenerateAiProposalDto {
  @IsEnum(AiSuggestionType)
  suggestionType!: AiSuggestionType;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  categories?: string[];

  @IsEnum(BudgetServiceTier)
  @IsOptional()
  serviceTier?: BudgetServiceTier;
}

class UpdateAiProposalDto {
  @IsObject()
  editedPayload!: Record<string, unknown>;
}

class RejectAiProposalDto {
  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string;
}

@Injectable()
export class AiAssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async assertWithinDailyQuota(eventId: string) {
    const setting = await this.prisma.platformSetting.findUnique({
      where: { key: 'ai.dailyEventLimit' },
      select: { value: true },
    });
    const dailyLimit = Math.max(1, Number(setting?.value ?? 25) || 25);
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const usedToday = await this.prisma.aiUsageLog.count({
      where: { eventId, createdAt: { gte: startOfDay } },
    });
    if (usedToday >= dailyLimit) {
      throw new ForbiddenException(
        `Daily AI proposal limit reached for this event (${usedToday}/${dailyLimit}). Please review existing proposals or ask an admin to raise the quota.`,
      );
    }
  }

  async listProposals(eventId: string) {
    return this.prisma.aiSuggestionProposal.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async generateProposal(eventId: string, userId: string, dto: GenerateAiProposalDto) {
    await this.assertWithinDailyQuota(eventId);

    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      include: {
        functions: { where: { deletedAt: null }, select: { id: true, title: true } },
        planningTasks: {
          where: { deletedAt: null },
          select: { id: true, title: true, status: true, dueDate: true },
        },
        vendors: {
          where: { deletedAt: null },
          select: { id: true, status: true, category: true },
        },
      },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const baseDate = event.mainEventDate || event.startDate;
    const daysUntilEvent = Math.max(
      0,
      Math.round((baseDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000)),
    );

    // Strictly minimize PII before any AI processing (no guest names, phones, emails, or client secrets)
    const minimizedContext = sanitizeEventSummaryForAi({
      eventType: event.eventType,
      traditionCode: event.traditionCode,
      city: event.city,
      daysUntilEvent,
      estimatedGuests: event.estimatedGuests,
      existingTaskTitles: event.planningTasks.map((t) => t.title),
      functionTitles: event.functions.map((f) => f.title),
    });

    const assumptions: string[] = [
      `Suggestion generated from authorized event metadata (${minimizedContext.eventType}, ${minimizedContext.traditionCode}, city: ${minimizedContext.city}) with zero guest PII.`,
      'Suggestions never mutate tasks, budgets, vendors, or bookings until you review and click Approve & Apply.',
    ];
    const missingRateFlags: string[] = [];
    let title = 'AI Planning Proposal';
    let proposalPayload: Record<string, unknown> = {};

    if (dto.suggestionType === AiSuggestionType.CHECKLIST) {
      title = `Checklist Suggestions for ${event.title}`;
      const existingLower = new Set(event.planningTasks.map((t) => t.title.toLowerCase()));
      const candidates = [
        {
          category: 'Venue',
          title: 'Confirm power backup, green rooms & valet flow with venue manager',
          priority: TaskPriority.HIGH,
          offsetDaysBefore: Math.min(daysUntilEvent, 21),
        },
        {
          category: 'Hospitality',
          title: 'Prepare rooming allocation & airport welcome desk manifest',
          priority: TaskPriority.MEDIUM,
          offsetDaysBefore: Math.min(daysUntilEvent, 14),
        },
        {
          category: 'Technical Arrangements',
          title: 'Schedule lighting & acoustic soundcheck rehearsal',
          priority: TaskPriority.HIGH,
          offsetDaysBefore: Math.min(daysUntilEvent, 2),
        },
        {
          category: 'General Operations',
          title: 'Distribute finalized run-of-show contact sheet to lead coordinators',
          priority: TaskPriority.URGENT,
          offsetDaysBefore: Math.min(daysUntilEvent, 3),
        },
      ].filter((c) => !existingLower.has(c.title.toLowerCase()));

      assumptions.push(
        `Checklist gap analysis compared against ${event.planningTasks.length} existing tasks.`,
      );
      proposalPayload = { tasks: candidates };
    } else if (dto.suggestionType === AiSuggestionType.BUDGET_SCENARIO) {
      title = `Rate-Sourced Budget Scenario (${dto.serviceTier || BudgetServiceTier.STANDARD})`;
      const targetCategories =
        dto.categories && dto.categories.length > 0
          ? dto.categories
          : [EXTENDED_TASK_CATEGORIES[2], EXTENDED_TASK_CATEGORIES[1], EXTENDED_TASK_CATEGORIES[3], 'MissingCustomCategory'];
      const tier = dto.serviceTier || BudgetServiceTier.STANDARD;
      const guestCount = event.estimatedGuests || 150;

      const rateCards = await this.prisma.budgetRateCard.findMany({
        where: {
          isActive: true,
          serviceTier: tier,
          ...(event.city ? { OR: [{ city: event.city }, { city: null }] } : {}),
        },
      });

      const lines: Array<{
        category: string;
        label: string;
        rateSource: 'VERIFIED_RATE_CARD' | 'MISSING_RATE_CARD';
        rateCardId: string | null;
        unitType: RateUnitType;
        quantity: number;
        unitRateTypical: number | null;
        estimatedTotalInr: number | null;
      }> = [];

      for (const cat of targetCategories) {
        const cityMatch = event.city
          ? rateCards.find(
              (rc) =>
                rc.category.toLowerCase() === cat.toLowerCase() &&
                rc.city?.toLowerCase() === event.city?.toLowerCase(),
            )
          : undefined;
        const fallbackCard =
          cityMatch ||
          rateCards.find((rc) => rc.category.toLowerCase() === cat.toLowerCase());

        if (!fallbackCard) {
          // Strictly identify missing rate data rather than fabricating numbers!
          missingRateFlags.push(
            `Missing verified benchmark rate card for "${cat}" (${event.city || 'Any City'}, tier ${tier}) — organizer manual quote required.`,
          );
          lines.push({
            category: cat,
            label: `${cat} (Rate Card Unavailable)`,
            rateSource: 'MISSING_RATE_CARD',
            rateCardId: null,
            unitType: RateUnitType.FLAT_EVENT,
            quantity: 1,
            unitRateTypical: null,
            estimatedTotalInr: null,
          });
        } else {
          const qty =
            fallbackCard.unitType === RateUnitType.PER_GUEST
              ? guestCount
              : fallbackCard.unitType === RateUnitType.PER_FUNCTION
                ? Math.max(1, event.functions.length)
                : 1;
          const unitRate = Number(fallbackCard.typicalRate);
          lines.push({
            category: fallbackCard.category,
            label: fallbackCard.label,
            rateSource: 'VERIFIED_RATE_CARD',
            rateCardId: fallbackCard.id,
            unitType: fallbackCard.unitType,
            quantity: qty,
            unitRateTypical: unitRate,
            estimatedTotalInr: Number((unitRate * qty).toFixed(2)),
          });
        }
      }

      assumptions.push(
        `Calculations use verified Admin Rate Cards for ${guestCount} estimated guests; unverified categories are flagged explicitly as MISSING_RATE_CARD.`,
      );
      proposalPayload = {
        serviceTier: tier,
        guestCount,
        lines,
      };
    } else if (dto.suggestionType === AiSuggestionType.READINESS_INSIGHT) {
      title = `Readiness & Risk Insights (${daysUntilEvent} days to event)`;
      const totalTasks = event.planningTasks.length;
      const doneTasks = event.planningTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
      const blockedTasks = event.planningTasks.filter((t) => t.status === TaskStatus.BLOCKED).length;
      const pendingRsvps = await this.prisma.rSVP.count({
        where: { eventId, status: RsvpStatus.PENDING },
      });
      const unconfirmedVendors = event.vendors.filter((v) => v.status !== 'CONFIRMED').length;

      const insights: string[] = [];
      if (blockedTasks > 0) {
        insights.push(`${blockedTasks} checklist task(s) are currently BLOCKED and need coordinator unblocking.`);
      }
      if (unconfirmedVendors > 0) {
        insights.push(`${unconfirmedVendors} linked vendor(s) are not yet CONFIRMED.`);
      }
      if (pendingRsvps > 0) {
        insights.push(`${pendingRsvps} RSVP record(s) remain PENDING — schedule an RSVP follow-up reminder.`);
      }
      if (insights.length === 0) {
        insights.push('Execution indicators look healthy across functions, tasks, and vendor status.');
      }

      proposalPayload = {
        daysUntilEvent,
        tasksCompleted: doneTasks,
        tasksTotal: totalTasks,
        blockedTasks,
        unconfirmedVendors,
        insights,
      };
    } else {
      title = `Marketplace Provider Recommendations (${event.city || 'Verified Catalog'})`;
      const publishedVerified = await this.prisma.serviceProvider.findMany({
        where: {
          deletedAt: null,
          isPublished: true,
          verificationStatus: ProviderVerificationStatus.VERIFIED,
          ...(event.city
            ? {
                OR: [
                  { primaryCity: { equals: event.city, mode: 'insensitive' } },
                  { serviceCities: { has: event.city } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          businessName: true,
          slug: true,
          primaryCity: true,
          categories: true,
          minBudgetInr: true,
        },
        take: 6,
      });

      if (publishedVerified.length === 0) {
        assumptions.push(
          `No verified published Marketplace providers currently found for ${event.city || 'this city'}; Hamara Utsav never fabricates placeholder vendors.`,
        );
      }
      proposalPayload = {
        recommendations: publishedVerified.map((p) => ({
          id: p.id,
          businessName: p.businessName,
          slug: p.slug,
          city: p.primaryCity,
          categories: p.categories,
          minBudgetInr: p.minBudgetInr !== null ? Number(p.minBudgetInr) : null,
        })),
      };
    }

    const proposal = await this.prisma.aiSuggestionProposal.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        createdById: userId,
        suggestionType: dto.suggestionType,
        status: AiSuggestionStatus.PENDING_REVIEW,
        title,
        assumptions: assumptions as unknown as Prisma.InputJsonValue,
        missingRateFlags: missingRateFlags as unknown as Prisma.InputJsonValue,
        proposalPayload: proposalPayload as unknown as Prisma.InputJsonValue,
        providerUsed: 'DETERMINISTIC',
      },
    });

    await this.prisma.aiUsageLog.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        userId,
        suggestionType: dto.suggestionType,
        provider: 'DETERMINISTIC',
        model: 'rule-engine-v2',
        promptTokens: 120,
        completionTokens: 180,
        estimatedCostUsd: new Prisma.Decimal('0.0000'),
        piiMinimized: true,
      },
    });

    return proposal;
  }

  async updateProposal(
    eventId: string,
    proposalId: string,
    dto: UpdateAiProposalDto,
  ) {
    if (!isValidUuid(proposalId)) {
      throw new BadRequestException('Invalid proposal ID');
    }
    const proposal = await this.prisma.aiSuggestionProposal.findFirst({
      where: { id: proposalId, eventId },
    });
    if (!proposal) {
      throw new NotFoundException('AI suggestion proposal not found');
    }
    if (proposal.status !== AiSuggestionStatus.PENDING_REVIEW) {
      throw new BadRequestException('Only PENDING_REVIEW proposals can be edited');
    }
    return this.prisma.aiSuggestionProposal.update({
      where: { id: proposal.id },
      data: {
        editedPayload: dto.editedPayload as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async applyProposal(eventId: string, proposalId: string, userId: string) {
    if (!isValidUuid(proposalId)) {
      throw new BadRequestException('Invalid proposal ID');
    }
    const proposal = await this.prisma.aiSuggestionProposal.findFirst({
      where: { id: proposalId, eventId },
    });
    if (!proposal) {
      throw new NotFoundException('AI suggestion proposal not found');
    }
    if (proposal.status !== AiSuggestionStatus.PENDING_REVIEW) {
      throw new BadRequestException(`Proposal is already ${proposal.status}`);
    }

    const effectivePayload = (proposal.editedPayload ||
      proposal.proposalPayload) as Record<string, any>;

    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: { id: true, mainEventDate: true, startDate: true, city: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    const baseMs = (event.mainEventDate || event.startDate).getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    let appliedSummary: Record<string, unknown> = {};

    await this.prisma.$transaction(async (tx) => {
      if (proposal.suggestionType === AiSuggestionType.CHECKLIST) {
        const tasks = Array.isArray(effectivePayload.tasks) ? effectivePayload.tasks : [];
        let createdTasks = 0;
        for (const t of tasks) {
          if (!t?.title) continue;
          const catName = String(t.category || 'General Operations').trim();
          let cat = await tx.planningCategory.findFirst({
            where: { eventId, name: catName },
          });
          if (!cat) {
            const cnt = await tx.planningCategory.count({ where: { eventId } });
            cat = await tx.planningCategory.create({
              data: { eventId, name: catName, sortOrder: cnt + 1 },
            });
          }
          await tx.planningTask.create({
            data: {
              eventId,
              categoryId: cat.id,
              createdById: userId,
              title: String(t.title).slice(0, 200),
              priority: (t.priority as TaskPriority) || TaskPriority.MEDIUM,
              status: TaskStatus.TODO,
              dueDate: new Date(
                baseMs - Math.max(0, Number(t.offsetDaysBefore || 7)) * dayMs,
              ),
            },
          });
          createdTasks += 1;
        }
        appliedSummary = { createdTasks };
      } else if (proposal.suggestionType === AiSuggestionType.BUDGET_SCENARIO) {
        const lines = (Array.isArray(effectivePayload.lines) ? effectivePayload.lines : []).filter(
          (l: any) => l && l.rateSource === 'VERIFIED_RATE_CARD' && Number(l.estimatedTotalInr) > 0,
        );
        if (lines.length > 0) {
          const total = lines.reduce((sum: number, l: any) => sum + Number(l.estimatedTotalInr), 0);
          const totalDec = new Prisma.Decimal(total.toFixed(2));
          const zeroDec = new Prisma.Decimal('0.00');
          const est = await tx.budgetEstimate.create({
            data: {
              eventId,
              createdById: userId,
              scenarioName: `${proposal.title} (Approved Draft)`,
              city: event.city,
              serviceTier:
                (effectivePayload.serviceTier as BudgetServiceTier) || BudgetServiceTier.STANDARD,
              guestCount: Number(effectivePayload.guestCount || 150),
              subtotalMin: totalDec,
              subtotalTypical: totalDec,
              subtotalMax: totalDec,
              contingencyAmount: zeroDec,
              taxAmount: zeroDec,
              totalMin: totalDec,
              totalTypical: totalDec,
              totalMax: totalDec,
              isPrimary: false,
            },
          });
          for (let i = 0; i < lines.length; i++) {
            const li = lines[i];
            const rateDec = new Prisma.Decimal(Number(li.unitRateTypical || 0).toFixed(2));
            const lineDec = new Prisma.Decimal(Number(li.estimatedTotalInr || 0).toFixed(2));
            await tx.budgetLineItem.create({
              data: {
                estimateId: est.id,
                rateCardId: li.rateCardId || null,
                category: li.category,
                label: li.label,
                unitType: (li.unitType as RateUnitType) || RateUnitType.FLAT_EVENT,
                quantity: new Prisma.Decimal(Number(li.quantity || 1).toFixed(2)),
                unitRateMin: rateDec,
                unitRateTypical: rateDec,
                unitRateMax: rateDec,
                lineTotalMin: lineDec,
                lineTotalTypical: lineDec,
                lineTotalMax: lineDec,
                sortOrder: i + 1,
              },
            });
          }
          appliedSummary = { createdBudgetEstimateId: est.id, appliedLineCount: lines.length };
        }
      }

      await tx.aiSuggestionProposal.update({
        where: { id: proposal.id },
        data: {
          status: AiSuggestionStatus.APPLIED,
          appliedAt: new Date(),
        },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'AI_PROPOSAL_APPROVED_AND_APPLIED',
      entityType: 'AiSuggestionProposal',
      entityId: proposal.id,
      metadata: appliedSummary,
    });

    return { applied: true, proposalId: proposal.id, ...appliedSummary };
  }

  async rejectProposal(
    eventId: string,
    proposalId: string,
    userId: string,
    dto: RejectAiProposalDto,
  ) {
    if (!isValidUuid(proposalId)) {
      throw new BadRequestException('Invalid proposal ID');
    }
    const proposal = await this.prisma.aiSuggestionProposal.findFirst({
      where: { id: proposalId, eventId },
    });
    if (!proposal) {
      throw new NotFoundException('AI suggestion proposal not found');
    }
    if (proposal.status !== AiSuggestionStatus.PENDING_REVIEW) {
      throw new BadRequestException(`Proposal is already ${proposal.status}`);
    }
    const updated = await this.prisma.aiSuggestionProposal.update({
      where: { id: proposal.id },
      data: {
        status: AiSuggestionStatus.REJECTED,
        rejectedAt: new Date(),
        rejectionReason: dto.reason?.trim() || 'Dismissed by organizer',
      },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'AI_PROPOSAL_REJECTED',
      entityType: 'AiSuggestionProposal',
      entityId: proposal.id,
    });
    return updated;
  }
}

@ApiTags('AI Assistant (Review-Before-Apply)')
@Controller('events/:eventId/ai')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class EventAiController {
  constructor(private readonly ai: AiAssistantService) {}

  @Get('proposals')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'List AI suggestion proposals for an event' })
  list(@Param('eventId') eventId: string) {
    return this.ai.listProposals(eventId);
  }

  @Post('proposals')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Generate a PII-minimized AI suggestion proposal (no mutations until approved)' })
  generate(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: GenerateAiProposalDto,
  ) {
    return this.ai.generateProposal(eventId, user.id, dto);
  }

  @Patch('proposals/:proposalId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Edit a pending AI suggestion proposal prior to applying' })
  update(
    @Param('eventId') eventId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: UpdateAiProposalDto,
  ) {
    return this.ai.updateProposal(eventId, proposalId, dto);
  }

  @Post('proposals/:proposalId/apply')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Explicitly approve and apply an AI suggestion proposal' })
  apply(
    @Param('eventId') eventId: string,
    @Param('proposalId') proposalId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ai.applyProposal(eventId, proposalId, user.id);
  }

  @Post('proposals/:proposalId/reject')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Reject an AI suggestion proposal without mutating event data' })
  reject(
    @Param('eventId') eventId: string,
    @Param('proposalId') proposalId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RejectAiProposalDto,
  ) {
    return this.ai.rejectProposal(eventId, proposalId, user.id, dto);
  }
}

@Module({
  controllers: [EventAiController],
  providers: [AiAssistantService],
  exports: [AiAssistantService],
})
export class AiAssistantModule {}
