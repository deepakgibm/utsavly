import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AiSuggestionStatus,
  AiSuggestionType,
  BackgroundJobStatus,
  BackgroundJobType,
  EventTypeSlug,
  NotificationChannel,
  ProviderVerificationStatus,
} from '@prisma/client';
import { sanitizeEventSummaryForAi, V2_FEATURE_FLAG_KEYS } from '@utsavly/shared';
import { AiAssistantService } from '../ai/ai-assistant.module';
import { AutomationService } from './automation.module';

describe('Phase 6: Automation Jobs, Opt-Out, AI Proposals & Cost Controls', () => {
  it('registers v2.automation and v2.aiAssistant feature flags & minimizes AI PII', () => {
    expect(V2_FEATURE_FLAG_KEYS.AUTOMATION).toBe('v2.automation');
    expect(V2_FEATURE_FLAG_KEYS.AI_ASSISTANT).toBe('v2.aiAssistant');
    const clean = sanitizeEventSummaryForAi({
      eventType: 'WEDDING',
      city: 'Jaipur',
      estimatedGuests: 200,
    });
    expect(JSON.stringify(clean)).not.toContain('@');
  });

  describe('AutomationService durable queue invariants', () => {
    const makeAuto = (overrides: Record<string, any> = {}) => {
      const prisma = {
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'evt-1',
            title: 'Wedding Gala',
            timezone: 'Asia/Kolkata',
            hostNames: 'Kapoor Family',
          }),
        },
        backgroundJob: {
          findUnique: jest.fn(),
          findMany: jest.fn(),
          findFirst: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
        },
        notificationPreference: { findUnique: jest.fn() },
        notification: { create: jest.fn().mockResolvedValue({ id: 'notif-1' }) },
        platformSetting: { findUnique: jest.fn() },
        aiUsageLog: { findMany: jest.fn() },
        ...overrides,
      } as any;
      const config = {
        get: jest.fn().mockImplementation((k: string) =>
          k === 'NOTIFICATION_OUTBOUND_MODE' ? 'DRY_RUN' : '',
        ),
      } as unknown as ConfigService;
      const audit = { log: jest.fn().mockResolvedValue(undefined) } as any;
      const notifications = {
        sendEmail: jest.fn(),
        getWhatsAppCapability: jest.fn().mockResolvedValue({ configured: false, mode: 'manual_deep_link' }),
      } as any;
      return { service: new AutomationService(prisma, config, audit, notifications), prisma, notifications };
    };

    it('deduplicates scheduled reminders on identical dedupeKey', async () => {
      const { service, prisma } = makeAuto();
      prisma.backgroundJob.findUnique.mockResolvedValue({
        id: 'job-existing',
        status: BackgroundJobStatus.QUEUED,
      });

      const out = await service.scheduleReminder('evt-1', 'user-1', {
        jobType: BackgroundJobType.RSVP_FOLLOWUP_REMINDER,
        recipient: 'host@example.com',
        targetInstant: new Date(Date.now() + 86400000).toISOString(),
        dedupeKey: 'rsvp-followup:evt-1',
        messageSummary: 'Please confirm RSVPs',
      });
      expect(out.deduplicated).toBe(true);
      expect(prisma.backgroundJob.create).not.toHaveBeenCalled();
    });

    it('suppresses opted-out recipients without calling transport & cancels cleanly', async () => {
      const { service, prisma, notifications } = makeAuto();
      prisma.backgroundJob.findMany.mockResolvedValue([
        {
          id: 'job-1',
          eventId: 'evt-1',
          createdById: 'user-1',
          channel: NotificationChannel.EMAIL,
          recipient: 'host@example.com',
          templateKey: 'task_deadline_alert_v1',
          attempts: 0,
          maxAttempts: 3,
          payload: { eventTitle: 'Wedding', messageSummary: 'Task due' },
        },
      ]);
      prisma.notificationPreference.findUnique.mockResolvedValue({
        userId: 'user-1',
        optedOutAll: true,
        emailEnabled: true,
        whatsappEnabled: true,
      });
      prisma.backgroundJob.update.mockResolvedValue({});

      const res = await service.processDueJobs({ forceDue: true });
      expect(res.suppressedOptOut).toBe(1);
      expect(notifications.sendEmail).not.toHaveBeenCalled();
      expect(prisma.backgroundJob.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BackgroundJobStatus.CANCELLED }),
        }),
      );
    });

    it('retries with backoff on provider outage and marks FAILED dead-letter when exhausted', async () => {
      const { service, prisma } = makeAuto();
      prisma.notificationPreference.findUnique.mockResolvedValue(null);
      prisma.backgroundJob.findMany.mockResolvedValue([
        {
          id: 'job-retry',
          eventId: 'evt-1',
          createdById: 'user-1',
          channel: NotificationChannel.EMAIL,
          recipient: 'host@example.com',
          templateKey: 'task_deadline_alert_v1',
          attempts: 2,
          maxAttempts: 3,
          nextRunAt: new Date(),
          payload: { eventTitle: 'Wedding', messageSummary: 'Outage test' },
        },
      ]);
      prisma.backgroundJob.update.mockResolvedValue({});

      const res = await service.processDueJobs({ forceDue: true, simulateProviderOutage: true });
      expect(res.failedDeadLetter).toBe(1);
      expect(prisma.backgroundJob.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BackgroundJobStatus.FAILED, attempts: 3 }),
        }),
      );
    });
  });

  describe('AiAssistantService review-before-apply, missing rate honesty & cost caps', () => {
    const makeAi = (overrides: Record<string, any> = {}) => {
      const prisma = {
        platformSetting: { findUnique: jest.fn().mockResolvedValue({ value: 25 }) },
        aiUsageLog: {
          count: jest.fn().mockResolvedValue(0),
          create: jest.fn().mockResolvedValue({}),
        },
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'evt-1',
            title: 'Jaipur Wedding',
            eventType: EventTypeSlug.WEDDING,
            traditionCode: 'HINDU',
            city: 'Jaipur',
            mainEventDate: new Date(Date.now() + 30 * 86400000),
            startDate: new Date(Date.now() + 30 * 86400000),
            estimatedGuests: 200,
            functions: [{ id: 'fn-1', title: 'Sangeet' }],
            planningTasks: [],
            vendors: [],
          }),
        },
        budgetRateCard: { findMany: jest.fn().mockResolvedValue([]) },
        serviceProvider: { findMany: jest.fn().mockResolvedValue([]) },
        aiSuggestionProposal: {
          create: jest.fn().mockImplementation(async (a: any) => a.data),
          findFirst: jest.fn(),
          update: jest.fn().mockImplementation(async (a: any) => a.data),
        },
        planningTask: { create: jest.fn() },
        $transaction: jest.fn(),
        ...overrides,
      } as any;
      const audit = { log: jest.fn().mockResolvedValue(undefined) } as any;
      return { service: new AiAssistantService(prisma, audit), prisma };
    };

    it('flags missing benchmark rate cards explicitly without fabricating prices or auto-mutating', async () => {
      const { service, prisma } = makeAi();
      const prop = (await service.generateProposal('evt-1', 'user-1', {
        suggestionType: AiSuggestionType.BUDGET_SCENARIO,
        categories: ['UnratedSpaceCategory'],
      })) as any;

      expect(prop.status).toBe(AiSuggestionStatus.PENDING_REVIEW);
      expect(prop.missingRateFlags).toHaveLength(1);
      expect(prop.proposalPayload.lines[0].rateSource).toBe('MISSING_RATE_CARD');
      expect(prop.proposalPayload.lines[0].estimatedTotalInr).toBeNull();
      expect(prisma.planningTask.create).not.toHaveBeenCalled();
    });

    it('enforces daily AI cost/quota limit per event & blocks unconfirmed/re-applied mutations', async () => {
      const { service, prisma } = makeAi();
      prisma.aiUsageLog.count.mockResolvedValue(25);
      await expect(
        service.generateProposal('evt-1', 'user-1', {
          suggestionType: AiSuggestionType.CHECKLIST,
        }),
      ).rejects.toThrow(ForbiddenException);

      prisma.aiSuggestionProposal.findFirst.mockResolvedValue({
        id: '11111111-1111-4111-8111-111111111111',
        status: AiSuggestionStatus.REJECTED,
      });
      await expect(
        service.applyProposal(
          'evt-1',
          '11111111-1111-4111-8111-111111111111',
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('returns empty vendor recommendations when no verified published provider matches city (zero fabrication)', async () => {
      const { service } = makeAi();
      const prop = (await service.generateProposal('evt-1', 'user-1', {
        suggestionType: AiSuggestionType.VENDOR_RECOMMENDATION,
      })) as any;
      expect(prop.proposalPayload.recommendations).toEqual([]);
      expect(prop.assumptions.join(' ')).toContain('never fabricates');
    });
  });
});
