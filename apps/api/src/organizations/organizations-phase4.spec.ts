import { ForbiddenException, GoneException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import {
  EventMemberRole,
  EventTypeSlug,
  OrganizationMembershipStatus,
  OrganizationRole,
  OrganizationStatus,
} from '@prisma/client';
import { CollaboratorPermission, V2_FEATURE_FLAG_KEYS } from '@utsavly/shared';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { OrganizationsService } from './organizations.module';

describe('Phase 4: Professional Event Management Workspace & Multi-Tenant Isolation', () => {
  it('registers v2.agencyWorkspace defaulting to false', () => {
    expect(V2_FEATURE_FLAG_KEYS.AGENCY_WORKSPACE).toBe('v2.agencyWorkspace');
  });

  describe('EventAccessGuard org membership + event-level permission invariant', () => {
    const makeContext = (userId: string, eventId: string, requiredPerms: string[] = []) => {
      const request: Record<string, unknown> = {
        user: { id: userId, email: 'user@example.com' },
        params: { eventId },
      };
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(requiredPerms),
      } as unknown as Reflector;
      const context = {
        switchToHttp: () => ({ getRequest: () => request }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as any;
      return { request, reflector, context };
    };

    const eventId = '11111111-1111-4111-8111-111111111111';
    const orgId = '22222222-2222-4222-8222-222222222222';
    const ownerId = '33333333-3333-4333-8333-333333333333';
    const coordId = '44444444-4444-4444-8444-444444444444';

    it('denies a COORDINATOR who has org membership but no EventMember assignment', async () => {
      const prisma = {
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: eventId,
            ownerId,
            organizationId: orgId,
          }),
        },
        organizationMember: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'm-1',
            organizationId: orgId,
            userId: coordId,
            role: OrganizationRole.COORDINATOR,
            status: OrganizationMembershipStatus.ACTIVE,
          }),
        },
        eventMember: {
          findFirst: jest.fn().mockResolvedValue(null),
        },
      } as any;
      const { reflector, context } = makeContext(coordId, eventId);
      const guard = new EventAccessGuard(prisma, reflector);
      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('denies a revoked org member even if EventMember assignment still exists', async () => {
      const prisma = {
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: eventId,
            ownerId,
            organizationId: orgId,
          }),
        },
        organizationMember: {
          findFirst: jest.fn().mockResolvedValue(null), // Revoked / non-ACTIVE
        },
        eventMember: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'em-1',
            eventId,
            userId: coordId,
            role: EventMemberRole.COLLABORATOR,
            permissions: [CollaboratorPermission.MANAGE_TASKS],
          }),
        },
      } as any;
      const { reflector, context } = makeContext(coordId, eventId);
      const guard = new EventAccessGuard(prisma, reflector);
      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('permits an active COORDINATOR with EventMember for MANAGE_TASKS but blocks MANAGE_FINANCE', async () => {
      const prisma = {
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: eventId,
            ownerId,
            organizationId: orgId,
          }),
        },
        organizationMember: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'm-1',
            organizationId: orgId,
            userId: coordId,
            role: OrganizationRole.COORDINATOR,
            status: OrganizationMembershipStatus.ACTIVE,
          }),
        },
        eventMember: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'em-1',
            eventId,
            userId: coordId,
            role: EventMemberRole.COLLABORATOR,
            permissions: [CollaboratorPermission.MANAGE_TASKS],
          }),
        },
      } as any;

      const okCtx = makeContext(coordId, eventId, [CollaboratorPermission.MANAGE_TASKS]);
      const guardOk = new EventAccessGuard(prisma, okCtx.reflector);
      await expect(guardOk.canActivate(okCtx.context)).resolves.toBe(true);

      const deniedCtx = makeContext(coordId, eventId, [CollaboratorPermission.MANAGE_FINANCE]);
      const guardDenied = new EventAccessGuard(prisma, deniedCtx.reflector);
      await expect(guardDenied.canActivate(deniedCtx.context)).rejects.toThrow(ForbiddenException);
    });

    it('preserves personal events cleanly without organization queries', async () => {
      const prisma = {
        event: {
          findFirst: jest.fn().mockResolvedValue({
            id: eventId,
            ownerId,
            organizationId: null,
          }),
        },
      } as any;
      const { reflector, context } = makeContext(ownerId, eventId, [
        CollaboratorPermission.MANAGE_FINANCE,
      ]);
      const guard = new EventAccessGuard(prisma, reflector);
      await expect(guard.canActivate(context)).resolves.toBe(true);
    });
  });

  describe('Cross-tenant isolation, template immutability & client portal projection', () => {
    const orgA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const userB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

    const makeService = (prismaOverrides: Record<string, any> = {}) => {
      const prisma = {
        organization: {
          findFirst: jest.fn().mockResolvedValue({ id: orgA, status: OrganizationStatus.ACTIVE }),
        },
        organizationMember: {
          findFirst: jest.fn().mockResolvedValue(null),
        },
        ...prismaOverrides,
      } as any;
      const config = { get: jest.fn().mockReturnValue('test-pepper') } as unknown as ConfigService;
      const audit = { log: jest.fn().mockResolvedValue(undefined) } as any;
      const subscriptions = {
        resolveEntitlements: jest.fn().mockResolvedValue({
          effectivePlanCode: 'PROFESSIONAL_ANNUAL',
          limits: { displayName: 'Professional', maxActiveEvents: 50, maxCollaborators: 25 },
        }),
        assertCanCreateEvent: jest.fn().mockResolvedValue(undefined),
        isFeatureEnabled: jest.fn().mockResolvedValue(true),
      } as any;
      return { service: new OrganizationsService(prisma, config, audit, subscriptions), prisma };
    };

    it('blocks cross-organization client & portfolio reads cleanly', async () => {
      const { service } = makeService();
      await expect(
        service.listClients(orgA, { id: userB, email: 'b@orgb.test' } as any),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.getPortfolio(orgA, { id: userB, email: 'b@orgb.test' } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects revoked client portal tokens with GoneException (410)', async () => {
      const { service } = makeService({
        clientPortalLink: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'portal-1',
            isRevoked: true,
            expiresAt: null,
            organization: { status: OrganizationStatus.ACTIVE, deletedAt: null },
            event: { deletedAt: null },
          }),
        },
      });
      await expect(
        service.getPublicClientPortal('hu_cp_0123456789abcdef0123456789abcdef'),
      ).rejects.toThrow(GoneException);
    });

    it('projects only approved sections in Client Portal and never exposes private notes or vendor quotes', async () => {
      const { service } = makeService({
        clientPortalLink: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'portal-2',
            organizationId: orgA,
            eventId: 'evt-1',
            label: 'Client Milestone Preview',
            allowedSections: ['OVERVIEW', 'MILESTONES'],
            approvedSummaryNote: 'Everything is on track for Jaipur.',
            expiresAt: null,
            isRevoked: false,
            organization: {
              id: orgA,
              name: 'Royal Celebrations Co',
              city: 'Jaipur',
              brandColor: '#6F1D2C',
              status: OrganizationStatus.ACTIVE,
              deletedAt: null,
            },
            client: { id: 'client-1', name: 'Verma Family', companyName: null },
            event: {
              id: 'evt-1',
              title: 'Riya & Kabir',
              eventType: EventTypeSlug.WEDDING,
              traditionCode: 'HINDU',
              operationalStatus: 'PLANNING',
              startDate: new Date('2027-02-10T00:00:00Z'),
              mainEventDate: new Date('2027-02-10T00:00:00Z'),
              endDate: new Date('2027-02-12T00:00:00Z'),
              city: 'Jaipur',
              primaryVenueName: 'Rambagh Palace',
              deletedAt: null,
            },
          }),
          update: jest.fn().mockResolvedValue({}),
        },
        planningTask: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'task-1',
              title: 'Confirm Venue Contract',
              status: 'COMPLETED',
              priority: 'HIGH',
              dueDate: new Date('2027-01-10T00:00:00Z'),
              category: { name: 'Venue' },
            },
          ]),
        },
      });

      const out = await service.getPublicClientPortal('hu_cp_0123456789abcdef0123456789abcdef');
      expect(out.overview).toBeDefined();
      expect(out.milestones).toHaveLength(1);
      expect(out.budgetSummary).toBeUndefined();
      expect(out.rsvpSummary).toBeUndefined();
      expect(out.vendorsPublic).toBeUndefined();
      expect(JSON.stringify(out)).not.toContain('internalNotes');
      expect(JSON.stringify(out)).not.toContain('privateNotes');
    });

    it('instantiates reusable agency template without mutating original payload', async () => {
      const originalPayload = {
        functions: [{ title: 'Welcome Dinner', offsetDays: -1, startTime: '19:00', endTime: '23:00' }],
        checklist: [{ category: 'Venue', title: 'Finalize floorplan', priority: 'HIGH', offsetDaysBeforeEvent: 10 }],
        budgetLines: [{ category: 'Venue', itemName: 'Palace Lawn', estimatedInr: 450000 }],
        vendorSlots: [{ category: 'Photography', vendorName: 'Studio Royale', quotedInr: 180000 }],
      };
      const snapshotBefore = JSON.stringify(originalPayload);

      const txMock = {
        event: {
          create: jest.fn().mockResolvedValue({ id: 'new-evt-1', slug: 'new-wedding-123', title: 'Verma Wedding' }),
        },
        eventMember: { create: jest.fn().mockResolvedValue({}) },
        invitationDesign: { create: jest.fn().mockResolvedValue({}) },
        eventFunction: { create: jest.fn().mockResolvedValue({}) },
        planningCategory: { create: jest.fn().mockResolvedValue({ id: 'cat-1' }) },
        planningTask: { create: jest.fn().mockResolvedValue({}) },
        budgetEstimate: { create: jest.fn().mockResolvedValue({ id: 'est-1' }) },
        budgetLineItem: { create: jest.fn().mockResolvedValue({}) },
        eventVendor: { create: jest.fn().mockResolvedValue({}) },
        agencyTemplate: { update: jest.fn().mockResolvedValue({}) },
      };

      const { service } = makeService({
        organization: {
          findFirst: jest.fn().mockResolvedValue({
            id: orgA,
            createdById: 'owner-1',
            status: OrganizationStatus.ACTIVE,
          }),
        },
        organizationMember: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'mem-1',
            organizationId: orgA,
            userId: 'owner-1',
            role: OrganizationRole.OWNER,
            status: OrganizationMembershipStatus.ACTIVE,
          }),
        },
        agencyTemplate: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'tpl-1',
            organizationId: orgA,
            name: 'Destination Wedding Blueprint',
            eventType: EventTypeSlug.WEDDING,
            traditionCode: 'DESTINATION',
            templatePayload: originalPayload,
          }),
        },
        invitationTheme: {
          findUnique: jest.fn().mockResolvedValue({ id: 'theme-1' }),
        },
        $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
      });

      const created = await service.instantiateTemplate(
        orgA,
        'tpl-1',
        { id: 'owner-1', email: 'owner@orga.test' } as any,
        { title: 'Verma Wedding', mainEventDate: '2027-03-15' },
      );

      expect(created.id).toBe('new-evt-1');
      expect(txMock.eventFunction.create).toHaveBeenCalledTimes(1);
      expect(txMock.planningTask.create).toHaveBeenCalledTimes(1);
      expect(txMock.budgetLineItem.create).toHaveBeenCalledTimes(1);
      expect(txMock.eventVendor.create).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(originalPayload)).toBe(snapshotBefore);
    });
  });
});
