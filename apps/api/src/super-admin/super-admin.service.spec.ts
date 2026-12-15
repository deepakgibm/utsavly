jest.mock('./super-admin-firebase.service', () => ({
  SuperAdminFirebaseService: class {},
}));

import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventStatus, PlatformRole, RsvpStatus } from '@prisma/client';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { SuperAdminService } from './super-admin.service';

describe('SuperAdminGuard & SuperAdminService unit tests', () => {
  const makeContext = (req: Record<string, unknown>): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    }) as unknown as ExecutionContext;

  describe('SuperAdminGuard', () => {
    const guard = new SuperAdminGuard();

    it('rejects regular USER and regular ADMIN roles', () => {
      expect(() => guard.canActivate(makeContext({ user: { role: PlatformRole.USER, isSuspended: false, accountStatus: 'ACTIVE' } }))).toThrow(
        ForbiddenException,
      );
      expect(() => guard.canActivate(makeContext({ user: { role: PlatformRole.ADMIN, isSuspended: false, accountStatus: 'ACTIVE' } }))).toThrow(
        ForbiddenException,
      );
    });

    it('rejects suspended SUPER_ADMIN accounts', () => {
      expect(() =>
        guard.canActivate(
          makeContext({
            user: {
              role: PlatformRole.SUPER_ADMIN,
              isSuspended: true,
              accountStatus: 'SUSPENDED',
            },
          }),
        ),
      ).toThrow(ForbiddenException);
    });

    it('allows active SUPER_ADMIN accounts', () => {
      expect(
        guard.canActivate(
          makeContext({
            user: {
              role: PlatformRole.SUPER_ADMIN,
              isSuspended: false,
              accountStatus: 'ACTIVE',
            },
          }),
        ),
      ).toBe(true);
    });

    it('enforces Firebase custom claim when SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM=true', () => {
      const prev = process.env.SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM;
      process.env.SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM = 'true';
      try {
        expect(() =>
          guard.canActivate(
            makeContext({
              user: { role: PlatformRole.SUPER_ADMIN, isSuspended: false, accountStatus: 'ACTIVE' },
              firebaseClaims: { uid: 'fb-1' },
            }),
          ),
        ).toThrow(ForbiddenException);

        expect(
          guard.canActivate(
            makeContext({
              user: { role: PlatformRole.SUPER_ADMIN, isSuspended: false, accountStatus: 'ACTIVE' },
              firebaseClaims: { uid: 'fb-1', superAdmin: true },
            }),
          ),
        ).toBe(true);
      } finally {
        process.env.SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM = prev;
      }
    });
  });

  describe('SuperAdminService', () => {
    const makeService = () => {
      const prisma: any = {
        user: {
          findUnique: jest.fn(),
          findFirst: jest.fn(),
          findMany: jest.fn().mockResolvedValue([]),
          count: jest.fn().mockResolvedValue(4),
          update: jest.fn().mockResolvedValue({ id: 'u-2', isSuspended: true }),
          create: jest.fn(),
        },
        refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
        event: {
          findUnique: jest.fn(),
          findMany: jest.fn().mockResolvedValue([]),
          count: jest.fn().mockResolvedValue(2),
          groupBy: jest.fn().mockResolvedValue([]),
          update: jest.fn(),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
        guestHousehold: { count: jest.fn().mockResolvedValue(10) },
        guestMember: { count: jest.fn().mockResolvedValue(26) },
        invitationDelivery: { count: jest.fn().mockResolvedValue(8) },
        rSVP: {
          findMany: jest.fn().mockResolvedValue([
            {
              status: RsvpStatus.ACCEPTED,
              adultsCount: 4,
              childrenCount: 2,
              arrivalDate: new Date(),
              needsAccommodation: true,
              needsPickup: true,
              needsDrop: false,
              respondedAt: new Date(),
            },
          ]),
          count: jest.fn().mockResolvedValue(1),
        },
        auditLog: { findMany: jest.fn().mockResolvedValue([]) },
        $transaction: jest.fn(async (cb: any) => (typeof cb === 'function' ? cb(prisma) : cb)),
      };
      const config = { get: jest.fn().mockReturnValue('http://localhost:3000') } as unknown as ConfigService;
      const audit = { log: jest.fn() } as any;
      const notifications = { sendEmail: jest.fn() } as any;
      const firebaseSync = {
        syncUserEmailAndStatus: jest.fn().mockResolvedValue({ synced: true }),
        deleteFirebaseUser: jest.fn().mockResolvedValue({ synced: true }),
        createUser: jest.fn().mockResolvedValue({ synced: false }),
      } as any;
      const eventsService = { checkSlugAvailability: jest.fn() } as any;
      const functionsService = { create: jest.fn(), update: jest.fn(), remove: jest.fn() } as any;
      const householdsService = {} as any;
      const invitationsService = { publish: jest.fn(), unpublish: jest.fn() } as any;

      const service = new SuperAdminService(
        prisma,
        config,
        audit,
        notifications,
        firebaseSync,
        eventsService,
        functionsService,
        householdsService,
        invitationsService,
      );

      return { service, prisma, firebaseSync, audit };
    };

    it('prevents self-suspension and preserves events unless unpublishEvents is true', async () => {
      const { service, prisma } = makeService();
      await expect(
        service.suspendUser('sa-1', 'sa-1', { suspend: true }),
      ).rejects.toThrow('cannot suspend your own');

      prisma.user.findUnique.mockResolvedValue({ id: 'u-2', firebaseUid: null });
      await service.suspendUser('sa-1', 'u-2', { suspend: true, unpublishEvents: false });
      expect(prisma.event.updateMany).not.toHaveBeenCalled();

      await service.suspendUser('sa-1', 'u-2', { suspend: true, unpublishEvents: true });
      expect(prisma.event.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: EventStatus.DRAFT },
        }),
      );
    });

    it('keeps Firebase Auth account unless deleteFirebaseAccount=true', async () => {
      const { service, prisma, firebaseSync } = makeService();
      prisma.user.findUnique.mockResolvedValue({ id: 'u-2', firebaseUid: 'fb-2' });

      await service.softDeleteUser('sa-1', 'u-2', {
        archiveOwnedEvents: false,
        deleteFirebaseAccount: false,
      });
      expect(firebaseSync.deleteFirebaseUser).not.toHaveBeenCalled();
      expect(firebaseSync.syncUserEmailAndStatus).toHaveBeenCalledWith({
        firebaseUid: 'fb-2',
        disabled: true,
      });
    });

    it('preserves event ownership on normal edit', async () => {
      const { service, prisma } = makeService();
      prisma.event.findUnique.mockResolvedValue({
        id: 'ev-1',
        ownerId: 'owner-1',
        slug: 'yashanjali',
        eventType: 'WEDDING',
        metadata: {},
      });
      prisma.event.update.mockResolvedValue({ id: 'ev-1', ownerId: 'owner-1' });

      await service.updateEvent('sa-1', 'ev-1', { title: 'Updated Wedding' });
      const updateArg = prisma.event.update.mock.calls[0][0];
      expect(updateArg.data.owner).toBeUndefined();
      expect(updateArg.data.ownerId).toBeUndefined();
    });

    it('distinguishes households, named guests, issued invitations, and expected attendees on dashboard', async () => {
      const { service } = makeService();
      const res = await service.getDashboardStats({ preset: '30d' });
      expect(res.kpis.invitations.totalInvitedHouseholds).toBe(10);
      expect(res.kpis.invitations.totalInvitedIndividuals).toBe(26);
      expect(res.kpis.rsvps.expectedAttendees).toBe(6);
      expect(res.kpis.rsvps.adultAttendees).toBe(4);
      expect(res.kpis.rsvps.childAttendees).toBe(2);
    });
  });
});
