import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PlanTier, TaskStatus } from '@prisma/client';
import { computeFunctionReadiness } from '@utsavly/shared';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';
import { VendorsService } from '../vendors/vendors.module';
import { PlanningService } from './planning.module';

describe('Phase 1B V2 Planning, Vendors, Readiness & Strict Entitlements', () => {
  describe('PlanningService DAG & Checklist Templates', () => {
    it('rejects circular M2M dependencies (A -> B -> C -> A) with ConflictException', async () => {
      const prisma: any = {
        planningTask: {
          findFirst: jest.fn().mockImplementation(({ where }: any) => {
            if (where?.id && where?.eventId === 'ev-1') {
              return Promise.resolve({ id: where.id, eventId: 'ev-1', deletedAt: null });
            }
            return Promise.resolve(null);
          }),
        },
        taskDependency: {
          findMany: jest.fn().mockResolvedValue([
            // Task B depends on A; Task C depends on B -> adding A depends on C closes cycle
            { taskId: 'task-b', dependsOnTaskId: 'task-a' },
            { taskId: 'task-c', dependsOnTaskId: 'task-b' },
          ]),
          create: jest.fn(),
        },
      };
      const service = new PlanningService(prisma);
      await expect(service.addDependency('ev-1', 'task-a', 'task-c')).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.taskDependency.create).not.toHaveBeenCalled();
    });

    it('rejects self-dependency and allows acyclic dependency creation', async () => {
      const prisma: any = {
        planningTask: {
          findFirst: jest.fn().mockResolvedValue({ id: 't1', eventId: 'ev-1', deletedAt: null }),
        },
        taskDependency: {
          findMany: jest.fn().mockResolvedValue([]),
          create: jest.fn().mockResolvedValue({
            id: 'dep-1',
            eventId: 'ev-1',
            taskId: 'task-b',
            dependsOnTaskId: 'task-a',
          }),
        },
      };
      const service = new PlanningService(prisma);
      await expect(service.addDependency('ev-1', 'task-a', 'task-a')).rejects.toThrow(
        BadRequestException,
      );
      const created = await service.addDependency('ev-1', 'task-b', 'task-a');
      expect(created.taskId).toBe('task-b');
      expect(prisma.taskDependency.create).toHaveBeenCalledTimes(1);
    });

    it('applies checklist template using TaskStatus.TODO and emits pastDueWarnings when event is soon', async () => {
      const tomorrow = new Date(Date.now() + 2 * 86400000); // triggers T-90 / T-60 past-due warnings
      const createdTasks: any[] = [];
      const prisma: any = {
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'ev-1',
            mainEventDate: tomorrow,
            startDate: tomorrow,
            functions: [{ id: 'fn-haldi', title: 'Haldi Ceremony' }],
            planningCategories: [{ id: 'cat-venue', name: 'Venue & Ambience' }],
            planningTasks: [],
          }),
        },
        checklistTemplate: {
          findUnique: jest.fn().mockResolvedValue(null),
        },
        planningCategory: {
          create: jest.fn().mockImplementation(({ data }: any) =>
            Promise.resolve({ id: `cat-${data.name}`, name: data.name }),
          ),
        },
        planningTask: {
          create: jest.fn().mockImplementation(({ data }: any) => {
            createdTasks.push(data);
            return Promise.resolve({ id: `t-${createdTasks.length}`, ...data });
          }),
        },
      };
      const service = new PlanningService(prisma);
      const res = await service.applyChecklistTemplate(
        'ev-1',
        'user-1',
        'multi-function-wedding-checklist',
      );
      expect(res.createdCount).toBeGreaterThan(0);
      expect(res.pastDueWarnings.length).toBeGreaterThan(0);
      expect(createdTasks.every((t) => t.status === TaskStatus.TODO)).toBe(true);
    });
  });

  describe('computeFunctionReadiness', () => {
    it('calculates deterministic readiness scores and blocked task counts', () => {
      const summary = computeFunctionReadiness({
        activeTasks: 4,
        completedTasks: 2,
        blockedTasks: 1,
        requiredItems: 2,
        arrangedRequiredItems: 1,
        confirmedVendors: 1,
      });
      // (0.5 * 2/4 + 0.5 * 1/2 - 0.15 blocked penalty) = 0.35 -> 35%
      expect(summary.readinessPercent).toBe(35);
      expect(summary.confirmedVendors).toBe(1);

      expect(
        computeFunctionReadiness({
          activeTasks: 0,
          completedTasks: 0,
          blockedTasks: 0,
          requiredItems: 0,
          arrangedRequiredItems: 0,
          confirmedVendors: 0,
        }).readinessPercent,
      ).toBe(0);
    });
  });

  describe('VendorsService cross-event isolation', () => {
    it('rejects linking a function from a different event and missing event vendor updates', async () => {
      const prisma: any = {
        eventFunction: {
          findFirst: jest.fn().mockResolvedValue(null),
        },
        eventVendor: {
          findFirst: jest.fn().mockResolvedValue(null),
        },
      };
      const audit: any = { log: jest.fn().mockResolvedValue(undefined) };
      const service = new VendorsService(prisma, audit);

      await expect(
        service.create('ev-1', 'user-1', {
          vendorName: 'Royal Florals',
          category: 'Decor & Florals',
          eventFunctionId: 'fn-other-event',
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.update('ev-1', 'vendor-from-ev-2', 'user-1', { vendorName: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('SubscriptionsService V2 feature flags & strict entitlements', () => {
    it('enforces custom slug and advanced export restrictions per plan entitlement', async () => {
      let strictEnabled = true;
      const prisma: any = {
        platformSetting: {
          findMany: jest.fn().mockResolvedValue([
            { key: 'v2.strictEntitlements', value: true },
            { key: 'v2.planningV2', value: false },
          ]),
          findUnique: jest.fn().mockImplementation(({ where }: any) => {
            if (where?.key === 'v2.strictEntitlements') {
              return Promise.resolve({ value: strictEnabled });
            }
            return Promise.resolve({ value: false });
          }),
        },
        user: {
          findUniqueOrThrow: jest.fn().mockResolvedValue({
            id: 'user-free',
            planTier: PlanTier.FREE,
            subscriptionPlanCode: 'FREE',
            subscriptionStatus: 'ACTIVE',
            subscriptionActivatedAt: null,
            subscriptionExpiresAt: null,
            subscriptionAutoRenew: false,
          }),
        },
        planConfig: { findMany: jest.fn().mockResolvedValue([]) },
        event: { count: jest.fn().mockResolvedValue(0) },
        guestHousehold: { groupBy: jest.fn().mockResolvedValue([]) },
        eventMember: { groupBy: jest.fn().mockResolvedValue([]) },
        mediaAsset: { aggregate: jest.fn().mockResolvedValue({ _sum: { sizeBytes: 0 } }) },
      };
      const audit: any = { log: jest.fn().mockResolvedValue(undefined) };
      const service = new SubscriptionsService(prisma, audit);

      const flags = await service.getV2FeatureFlags();
      expect(flags['v2.strictEntitlements']).toBe(true);
      expect(flags['v2.planningV2']).toBe(false);

      await expect(
        service.assertCanUseCustomSlug('user-free', 'yash-weds-anjali'),
      ).rejects.toThrow(ForbiddenException);

      await expect(service.assertCanExportAdvancedReports('user-free', 'xlsx')).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.assertCanExportAdvancedReports('user-free', 'pdf')).rejects.toThrow(
        ForbiddenException,
      );
      await expect(
        service.assertCanExportAdvancedReports('user-free', 'csv'),
      ).resolves.toBeUndefined();

      strictEnabled = false;
      await expect(
        service.assertCanUseCustomSlug('user-free', 'yash-weds-anjali'),
      ).resolves.toBeUndefined();
      await expect(
        service.assertCanExportAdvancedReports('user-free', 'xlsx'),
      ).resolves.toBeUndefined();
    });
  });
});
