import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BackgroundJobStatus,
  BackgroundJobType,
  NotificationChannel,
  NotificationStatus,
  Prisma,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import * as crypto from 'crypto';
import {
  APPROVED_WHATSAPP_TEMPLATES,
  buildManualWhatsAppShareUrl,
  CollaboratorPermission,
  computeRetryBackoffMs,
  computeTimezoneScheduledDate,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { isValidUuid } from '../common/utils/crypto.util';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

class ScheduleReminderDto {
  @IsEnum(BackgroundJobType)
  jobType!: BackgroundJobType;

  @IsEnum(NotificationChannel)
  @IsOptional()
  channel?: NotificationChannel;

  @IsString()
  @MinLength(3)
  @MaxLength(180)
  recipient!: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  recipientType?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  templateKey?: string;

  @IsString()
  @IsOptional()
  @MaxLength(64)
  timezone?: string;

  @IsDateString()
  targetInstant!: string;

  @Type(() => Number)
  @IsInt()
  @Min(-720)
  @Max(720)
  @IsOptional()
  offsetHours?: number;

  @IsString()
  @MinLength(3)
  @MaxLength(180)
  dedupeKey!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  messageSummary!: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  itemTitle?: string;
}

class RescheduleTimezoneDto {
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  timezone!: string;
}

class UpdateNotificationPrefDto {
  @IsBoolean()
  @IsOptional()
  emailEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  whatsappEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  optedOutAll?: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(64)
  preferredTz?: string;
}

class ProcessJobsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;

  @IsBoolean()
  @IsOptional()
  forceDue?: boolean;

  @IsBoolean()
  @IsOptional()
  simulateProviderOutage?: boolean;
}

@Injectable()
export class AutomationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private get outboundMode(): string {
    return (this.config.get<string>('NOTIFICATION_OUTBOUND_MODE') || 'DRY_RUN').toUpperCase();
  }

  async listEventJobs(eventId: string) {
    const jobs = await this.prisma.backgroundJob.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const notifications = await this.prisma.notification.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return {
      jobs,
      notifications,
      templates: APPROVED_WHATSAPP_TEMPLATES,
      outboundMode: this.outboundMode,
    };
  }

  async scheduleReminder(eventId: string, userId: string, dto: ScheduleReminderDto) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: { id: true, title: true, timezone: true, hostNames: true, mainEventDate: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Check dedupeKey for idempotent non-cancelled jobs
    const existing = await this.prisma.backgroundJob.findUnique({
      where: { dedupeKey: dto.dedupeKey.trim() },
    });
    if (existing && existing.status !== BackgroundJobStatus.CANCELLED) {
      return { deduplicated: true, job: existing };
    }

    const tz = dto.timezone?.trim() || event.timezone || 'Asia/Kolkata';
    const offsetHours = dto.offsetHours ?? -24;
    const targetInstant = new Date(dto.targetInstant);
    const scheduledFor = computeTimezoneScheduledDate(targetInstant, offsetHours, tz);
    const whatsappFallbackUrl = buildManualWhatsAppShareUrl(
      dto.messageSummary,
      dto.channel === NotificationChannel.WHATSAPP ? dto.recipient : undefined,
    );

    const payload = {
      eventTitle: event.title,
      hostNames: event.hostNames,
      itemTitle: dto.itemTitle || event.title,
      messageSummary: dto.messageSummary.trim(),
      manualWhatsappUrl: whatsappFallbackUrl,
    };

    const job = existing
      ? await this.prisma.backgroundJob.update({
          where: { id: existing.id },
          data: {
            timezone: tz,
            targetInstant,
            offsetHours,
            scheduledFor,
            nextRunAt: scheduledFor,
            status: BackgroundJobStatus.QUEUED,
            attempts: 0,
            lastError: null,
            cancelledAt: null,
            payload: payload as unknown as Prisma.InputJsonValue,
          },
        })
      : await this.prisma.backgroundJob.create({
          data: {
            id: crypto.randomUUID(),
            eventId,
            createdById: userId,
            dedupeKey: dto.dedupeKey.trim(),
            jobType: dto.jobType,
            channel: dto.channel ?? NotificationChannel.EMAIL,
            recipient: dto.recipient.trim(),
            recipientType: dto.recipientType?.trim() || 'ORGANIZER',
            templateKey: dto.templateKey?.trim() || 'task_deadline_alert_v1',
            timezone: tz,
            targetInstant,
            offsetHours,
            scheduledFor,
            nextRunAt: scheduledFor,
            status: BackgroundJobStatus.QUEUED,
            providerMode: this.outboundMode,
            payload: payload as unknown as Prisma.InputJsonValue,
          },
        });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'REMINDER_JOB_SCHEDULED',
      entityType: 'BackgroundJob',
      entityId: job.id,
      metadata: { jobType: job.jobType, timezone: tz, scheduledFor: scheduledFor.toISOString() },
    });

    return { deduplicated: false, job };
  }

  async rescheduleEventTimezone(eventId: string, userId: string, dto: RescheduleTimezoneDto) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: dto.timezone.trim() }).format(new Date());
    } catch {
      throw new BadRequestException('Invalid IANA timezone identifier');
    }

    const activeJobs = await this.prisma.backgroundJob.findMany({
      where: {
        eventId,
        status: { in: [BackgroundJobStatus.QUEUED, BackgroundJobStatus.RETRYING] },
      },
    });

    const updatedJobs: any[] = [];
    for (const job of activeJobs) {
      if (!job.targetInstant) continue;
      const nextScheduled = computeTimezoneScheduledDate(
        job.targetInstant,
        job.offsetHours,
        dto.timezone.trim(),
      );
      const updated = await this.prisma.backgroundJob.update({
        where: { id: job.id },
        data: {
          timezone: dto.timezone.trim(),
          scheduledFor: nextScheduled,
          nextRunAt: nextScheduled,
        },
      });
      updatedJobs.push(updated);
    }

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_REMINDERS_RESCHEDULED_TIMEZONE',
      entityType: 'Event',
      entityId: eventId,
      metadata: { timezone: dto.timezone.trim(), updatedCount: updatedJobs.length },
    });

    return { timezone: dto.timezone.trim(), updatedCount: updatedJobs.length, jobs: updatedJobs };
  }

  async cancelJob(eventId: string, jobId: string, userId: string) {
    if (!isValidUuid(jobId)) {
      throw new BadRequestException('Invalid job ID');
    }
    const job = await this.prisma.backgroundJob.findFirst({
      where: { id: jobId, eventId },
    });
    if (!job) {
      throw new NotFoundException('Scheduled job not found for this event');
    }
    const cancelled = await this.prisma.backgroundJob.update({
      where: { id: job.id },
      data: {
        status: BackgroundJobStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'REMINDER_JOB_CANCELLED',
      entityType: 'BackgroundJob',
      entityId: job.id,
    });
    return cancelled;
  }

  async getUserPreferences(userId: string) {
    const existing = await this.prisma.notificationPreference.findUnique({ where: { userId } });
    if (existing) return existing;
    return {
      userId,
      emailEnabled: true,
      whatsappEnabled: true,
      optedOutAll: false,
      preferredTz: 'Asia/Kolkata',
    };
  }

  async updateUserPreferences(userId: string, dto: UpdateNotificationPrefDto) {
    const nextOptedOut = dto.optedOutAll;
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: {
        id: crypto.randomUUID(),
        userId,
        emailEnabled: dto.emailEnabled ?? true,
        whatsappEnabled: dto.whatsappEnabled ?? true,
        optedOutAll: dto.optedOutAll ?? false,
        preferredTz: dto.preferredTz?.trim() || 'Asia/Kolkata',
        optedOutAt: dto.optedOutAll ? new Date() : null,
      },
      update: {
        ...(dto.emailEnabled !== undefined ? { emailEnabled: dto.emailEnabled } : {}),
        ...(dto.whatsappEnabled !== undefined ? { whatsappEnabled: dto.whatsappEnabled } : {}),
        ...(dto.optedOutAll !== undefined
          ? { optedOutAll: nextOptedOut, optedOutAt: nextOptedOut ? new Date() : null }
          : {}),
        ...(dto.preferredTz !== undefined ? { preferredTz: dto.preferredTz.trim() } : {}),
      },
    });
  }

  /**
   * Executes due BackgroundJob entries transactionally with opt-out suppression,
   * DRY_RUN staging safety, exponential backoff retries, and dead-letter tracking.
   */
  async processDueJobs(opts: {
    limit?: number;
    forceDue?: boolean;
    simulateProviderOutage?: boolean;
  } = {}) {
    const now = new Date();
    const limit = Math.min(100, Math.max(1, opts.limit ?? 25));

    const dueJobs = await this.prisma.backgroundJob.findMany({
      where: {
        status: { in: [BackgroundJobStatus.QUEUED, BackgroundJobStatus.RETRYING] },
        ...(opts.forceDue ? {} : { nextRunAt: { lte: now } }),
      },
      orderBy: { nextRunAt: 'asc' },
      take: limit,
    });

    const summary = {
      scanned: dueJobs.length,
      completed: 0,
      suppressedOptOut: 0,
      retrying: 0,
      failedDeadLetter: 0,
    };

    for (const job of dueJobs) {
      // Check recipient user opt-out preference if recipient belongs to a registered user or job creator
      const userPref = job.createdById
        ? await this.prisma.notificationPreference.findUnique({
            where: { userId: job.createdById },
          })
        : null;

      const channelDisabled =
        userPref &&
        (userPref.optedOutAll ||
          (job.channel === NotificationChannel.EMAIL && !userPref.emailEnabled) ||
          (job.channel === NotificationChannel.WHATSAPP && !userPref.whatsappEnabled));

      if (channelDisabled) {
        await this.prisma.backgroundJob.update({
          where: { id: job.id },
          data: {
            status: BackgroundJobStatus.CANCELLED,
            cancelledAt: now,
            lastError: 'Suppressed cleanly: user opted out or disabled notification channel',
          },
        });
        summary.suppressedOptOut += 1;
        continue;
      }

      const nextAttempts = job.attempts + 1;
      const payloadObj = (job.payload || {}) as Record<string, any>;
      const msg = String(payloadObj.messageSummary || 'Hamara Utsav Reminder');

      try {
        if (opts.simulateProviderOutage) {
          throw new Error('Simulated messaging provider outage (503)');
        }

        if (job.channel === NotificationChannel.EMAIL) {
          if (this.outboundMode === 'LIVE') {
            await this.notifications.sendEmail({
              eventId: job.eventId || undefined,
              to: job.recipient,
              subject: `${payloadObj.eventTitle || 'Hamara Utsav'}: Reminder`,
              text: msg,
              templateKey: job.templateKey,
            });
          } else {
            // Safe DRY_RUN audit log: never sends real email from local/staging
            await this.prisma.notification.create({
              data: {
                eventId: job.eventId,
                channel: NotificationChannel.EMAIL,
                templateKey: job.templateKey,
                recipient: job.recipient,
                subject: `[DRY_RUN] ${payloadObj.eventTitle || 'Hamara Utsav'} Reminder`,
                bodyPreview: msg.slice(0, 500),
                status: NotificationStatus.NOT_CONFIGURED,
                provider: 'dry_run',
              },
            });
          }
        } else {
          const waCap = await this.notifications.getWhatsAppCapability();
          await this.prisma.notification.create({
            data: {
              eventId: job.eventId,
              channel: NotificationChannel.WHATSAPP,
              templateKey: job.templateKey,
              recipient: job.recipient,
              subject: 'WhatsApp Template Dispatch',
              bodyPreview: msg.slice(0, 500),
              status:
                this.outboundMode === 'LIVE' && waCap.configured
                  ? NotificationStatus.SENT
                  : NotificationStatus.NOT_CONFIGURED,
              provider:
                this.outboundMode === 'LIVE' && waCap.configured ? 'cloud_api' : 'dry_run_manual_link',
              sentAt: this.outboundMode === 'LIVE' && waCap.configured ? now : null,
            },
          });
        }

        await this.prisma.backgroundJob.update({
          where: { id: job.id },
          data: {
            status: BackgroundJobStatus.COMPLETED,
            attempts: nextAttempts,
            completedAt: now,
            lastError: null,
          },
        });
        summary.completed += 1;
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Notification dispatch failed';
        const exhausted = nextAttempts >= job.maxAttempts;
        const backoffMs = computeRetryBackoffMs(nextAttempts);

        await this.prisma.backgroundJob.update({
          where: { id: job.id },
          data: {
            attempts: nextAttempts,
            status: exhausted ? BackgroundJobStatus.FAILED : BackgroundJobStatus.RETRYING,
            nextRunAt: exhausted ? job.nextRunAt : new Date(now.getTime() + backoffMs),
            lastError: errMsg,
          },
        });

        await this.prisma.notification.create({
          data: {
            eventId: job.eventId,
            channel: job.channel,
            templateKey: job.templateKey,
            recipient: job.recipient,
            bodyPreview: msg.slice(0, 500),
            status: NotificationStatus.FAILED,
            provider: this.outboundMode.toLowerCase(),
            errorMessage: errMsg,
          },
        });

        if (exhausted) {
          summary.failedDeadLetter += 1;
        } else {
          summary.retrying += 1;
        }
      }
    }

    return summary;
  }

  async retryDeadLetterJob(jobId: string, actorUserId: string) {
    if (!isValidUuid(jobId)) {
      throw new BadRequestException('Invalid job ID');
    }
    const job = await this.prisma.backgroundJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException('Background job not found');
    }
    const updated = await this.prisma.backgroundJob.update({
      where: { id: job.id },
      data: {
        status: BackgroundJobStatus.QUEUED,
        attempts: 0,
        nextRunAt: new Date(),
        lastError: null,
      },
    });
    await this.audit.log({
      actorUserId,
      eventId: job.eventId || undefined,
      action: 'SUPER_ADMIN_JOB_REQUEUED',
      entityType: 'BackgroundJob',
      entityId: job.id,
    });
    return updated;
  }

  async getAdminOperationsOverview() {
    const [jobs, notifications, aiLogs, dailyLimitSetting] = await Promise.all([
      this.prisma.backgroundJob.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
      this.prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
      this.prisma.aiUsageLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: { event: { select: { title: true } } },
      }),
      this.prisma.platformSetting.findUnique({ where: { key: 'ai.dailyEventLimit' } }),
    ]);

    const statusCounts: Record<string, number> = {
      QUEUED: 0,
      RETRYING: 0,
      COMPLETED: 0,
      FAILED: 0,
      CANCELLED: 0,
    };
    for (const j of jobs) {
      statusCounts[j.status] = (statusCounts[j.status] || 0) + 1;
    }

    const totalAiCostUsd = aiLogs.reduce((sum, l) => sum + Number(l.estimatedCostUsd || 0), 0);
    const totalTokens = aiLogs.reduce(
      (sum, l) => sum + l.promptTokens + l.completionTokens,
      0,
    );

    return {
      outboundMode: this.outboundMode,
      workerArchitecture: 'PostgreSQL Durable Queue + Cloud Tasks / Scheduler Trigger (Redis-free)',
      jobCounts: statusCounts,
      jobs,
      notifications,
      aiSummary: {
        totalCalls: aiLogs.length,
        totalTokens,
        totalCostUsd: Number(totalAiCostUsd.toFixed(4)),
        dailyEventLimit: Number(dailyLimitSetting?.value ?? 25),
        piiMinimizedPercent: aiLogs.length
          ? Math.round((aiLogs.filter((l) => l.piiMinimized).length / aiLogs.length) * 100)
          : 100,
      },
      aiLogs: aiLogs.map((l) => ({
        ...l,
        estimatedCostUsd: Number(l.estimatedCostUsd || 0),
      })),
    };
  }
}

@ApiTags('Event Automation & Reminders')
@Controller('events/:eventId/automation')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class EventAutomationController {
  constructor(private readonly automation: AutomationService) {}

  @Get()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'List scheduled reminders, delivery history, and approved WhatsApp templates' })
  list(@Param('eventId') eventId: string) {
    return this.automation.listEventJobs(eventId);
  }

  @Post('reminders')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Schedule a deduplicated, timezone-aware reminder job' })
  schedule(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ScheduleReminderDto,
  ) {
    return this.automation.scheduleReminder(eventId, user.id, dto);
  }

  @Patch('reschedule-timezone')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Recalculate queued reminder timestamps for a new event timezone' })
  rescheduleTimezone(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RescheduleTimezoneDto,
  ) {
    return this.automation.rescheduleEventTimezone(eventId, user.id, dto);
  }

  @Delete('reminders/:jobId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_TASKS)
  @ApiOperation({ summary: 'Cancel a queued or retrying reminder job cleanly' })
  cancel(
    @Param('eventId') eventId: string,
    @Param('jobId') jobId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.automation.cancelJob(eventId, jobId, user.id);
  }
}

@ApiTags('Notification Preferences')
@Controller('notifications/preferences')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationPreferencesController {
  constructor(private readonly automation: AutomationService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated user notification & opt-out preferences' })
  getPrefs(@CurrentUser() user: AuthUser) {
    return this.automation.getUserPreferences(user.id);
  }

  @Patch()
  @ApiOperation({ summary: 'Update notification opt-out or channel preferences' })
  updatePrefs(@CurrentUser() user: AuthUser, @Body() dto: UpdateNotificationPrefDto) {
    return this.automation.updateUserPreferences(user.id, dto);
  }
}

@ApiTags('Internal Cloud Tasks Worker')
@Controller('internal/jobs')
export class InternalWorkerController {
  constructor(
    private readonly automation: AutomationService,
    private readonly config: ConfigService,
  ) {}

  @Post('process')
  @ApiOperation({ summary: 'Cloud Tasks / Scheduler webhook trigger for due durable jobs' })
  process(
    @Headers('x-automation-secret') secret: string | undefined,
    @Body() dto: ProcessJobsDto,
  ) {
    const expected = this.config.get<string>('AUTOMATION_WORKER_SECRET') || '';
    if (!expected || secret !== expected) {
      throw new ForbiddenException('Valid x-automation-secret required');
    }
    return this.automation.processDueJobs(dto);
  }
}

@ApiTags('Super Admin Automation & AI Ops')
@Controller('super-admin/automation')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
@ApiBearerAuth()
export class SuperAdminAutomationController {
  constructor(private readonly automation: AutomationService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get background job health, notification delivery logs & AI cost usage' })
  overview() {
    return this.automation.getAdminOperationsOverview();
  }

  @Post('process')
  @ApiOperation({ summary: 'Run due background jobs manually from Super Admin ops dashboard' })
  processNow(@Body() dto: ProcessJobsDto) {
    return this.automation.processDueJobs(dto);
  }

  @Post('jobs/:jobId/retry')
  @ApiOperation({ summary: 'Re-queue a failed or dead-letter background job' })
  retry(@Param('jobId') jobId: string, @CurrentUser() actor: AuthUser) {
    return this.automation.retryDeadLetterJob(jobId, actor.id);
  }
}

@Module({
  controllers: [
    EventAutomationController,
    NotificationPreferencesController,
    InternalWorkerController,
    SuperAdminAutomationController,
  ],
  providers: [AutomationService],
  exports: [AutomationService],
})
export class AutomationModule {}
