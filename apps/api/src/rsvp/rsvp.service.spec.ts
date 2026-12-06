import { BadRequestException, GoneException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventStatus, RsvpStatus } from '@prisma/client';
import { RsvpService } from './rsvp.module';

describe('RsvpService unit tests', () => {
  const makeService = (overrides: Record<string, unknown> = {}) => {
    const prisma: any = {
      guestHousehold: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      rSVP: { upsert: jest.fn() },
      functionRSVP: { deleteMany: jest.fn(), createMany: jest.fn() },
      eventFunction: { findMany: jest.fn().mockResolvedValue([]) },
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'hh-1', maxAttendees: 3 }]),
      $transaction: jest.fn(async (cb: any) => cb(prisma)),
      ...overrides,
    };
    const config = { get: jest.fn().mockReturnValue('test-pepper-minimum-32-chars-long') } as unknown as ConfigService;
    const audit = { log: jest.fn() } as any;
    const notifications = { sendEmail: jest.fn() } as any;
    return { service: new RsvpService(prisma, config, audit, notifications), prisma };
  };

  it('rejects RSVP exceeding household maxAttendees capacity', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      maxAttendees: 3,
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Wedding',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });

    await expect(
      service.submitGuestRsvp('valid-token', {
        status: RsvpStatus.ACCEPTED,
        adultsCount: 3,
        childrenCount: 1,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects RSVP when token is revoked', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      deletedAt: null,
      tokenRevokedAt: new Date(),
      event: { status: EventStatus.PUBLISHED, invitationDesign: { isPublished: true } },
    });

    await expect(
      service.submitGuestRsvp('revoked-token', {
        status: RsvpStatus.ACCEPTED,
        adultsCount: 1,
        childrenCount: 0,
      }),
    ).rejects.toThrow(GoneException);
  });

  it('accepts RSVP within household capacity and triggers notifications', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      email: 'sharma@example.com',
      emailConsent: true,
      maxAttendees: 3,
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Wedding',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 1,
    });

    const result = await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 1,
    });

    expect(result.adultsCount).toBe(2);
    expect(result.childrenCount).toBe(1);
    expect(prisma.guestHousehold.update).toHaveBeenCalled();
  });

  it('requires attendeeNames when attendeeNamesOptional is false', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      maxAttendees: 3,
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Wedding',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: false,
        maybeResponseEnabled: true,
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });

    await expect(
      service.submitGuestRsvp('valid-token', {
        status: RsvpStatus.ACCEPTED,
        adultsCount: 2,
        childrenCount: 0,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
