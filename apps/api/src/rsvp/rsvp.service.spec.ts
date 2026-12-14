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
      rSVP: { findUnique: jest.fn().mockResolvedValue(null), upsert: jest.fn() },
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

  it('accepts 5 adults and 2 children without artificial household maxAttendees cap', async () => {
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
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 5,
      childrenCount: 2,
    });

    const result = await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 5,
      childrenCount: 2,
    });

    expect(result.adultsCount).toBe(5);
    expect(result.childrenCount).toBe(2);
    expect(prisma.rSVP.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          adultsCount: 5,
          childrenCount: 2,
        }),
      }),
    );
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

  it('stores per-function headcounts and rejects function count exceeding household RSVP total', async () => {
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
    prisma.eventFunction.findMany.mockResolvedValue([
      { id: 'fn-haldi' },
      { id: 'fn-mehendi' },
    ]);
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 1,
    });

    await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 1,
      functionRsvps: [
        { functionId: 'fn-haldi', attending: true, adultsCount: 2, childrenCount: 1 },
        { functionId: 'fn-mehendi', attending: true, adultsCount: 2, childrenCount: 0 },
      ],
    });

    expect(prisma.functionRSVP.createMany).toHaveBeenCalledWith({
      data: [
        { rsvpId: 'rsvp-1', functionId: 'fn-haldi', attending: true, adultsCount: 2, childrenCount: 1 },
        { rsvpId: 'rsvp-1', functionId: 'fn-mehendi', attending: true, adultsCount: 2, childrenCount: 0 },
      ],
    });

    await expect(
      service.submitGuestRsvp('valid-token', {
        status: RsvpStatus.ACCEPTED,
        adultsCount: 2,
        childrenCount: 0,
        functionRsvps: [
          { functionId: 'fn-haldi', attending: true, adultsCount: 3, childrenCount: 0 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('persists arrival date, travel groups, accommodation, pickup, and departure details', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      maxAttendees: 4,
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Yash & Anjali Wedding',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        collectTravelDetails: true,
        collectAccommodation: true,
        collectPickupDrop: true,
        collectDepartureDetails: true,
        guestExperienceConfig: {
          rsvp: {
            collectTravelInfo: true,
            travelCollectionMode: 'detailed',
            collectArrivalDate: true,
            collectArrivalTime: true,
            collectTransportMode: true,
            allowedTransportModes: ['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'OTHER'],
            collectFlightDetails: true,
            collectTrainDetails: true,
            collectBusDetails: true,
            collectVehicleDetails: true,
            allowMultipleTravelGroups: true,
            collectGroupName: true,
            collectTravellerCount: true,
            collectHospitality: true,
            collectAccommodation: true,
            collectPickupRequired: true,
            collectSpecialRequests: true,
            collectDepartureDate: true,
            collectDepartureTime: true,
          },
        },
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

    await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 1,
      arrivalDate: '2027-01-17T00:00:00.000Z',
      arrivalTime: '17:30',
      arrivalUnconfirmed: false,
      needsAccommodation: true,
      needsPickup: true,
      specialArrangements: 'Ground floor room preferred',
      departureDate: '2027-01-20T00:00:00.000Z',
      departureTime: '11:00',
      departureMode: 'FLIGHT',
      travelGroups: [
        {
          id: 'grp-1',
          label: 'Parents',
          travellersCount: 2,
          transportMode: 'TRAIN',
          departureCity: 'Delhi',
          arrivalPoint: 'Udaipur City Station',
          carrierNumber: '12963',
          arrivalDate: '2027-01-17',
          arrivalTime: '17:30',
        },
        {
          id: 'grp-2',
          label: 'Brother',
          travellersCount: 1,
          transportMode: 'FLIGHT',
          departureCity: 'Mumbai',
          arrivalPoint: 'UDR Airport',
          carrierNumber: '6E-214',
          arrivalDate: '2027-01-18',
          arrivalTime: '09:15',
        },
      ],
    });

    expect(prisma.rSVP.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          arrivalTime: '17:30',
          arrivalUnconfirmed: false,
          needsAccommodation: true,
          needsPickup: true,
          specialArrangements: 'Ground floor room preferred',
          departureMode: 'FLIGHT',
          travelGroups: expect.arrayContaining([
            expect.objectContaining({ id: 'grp-1', transportMode: 'TRAIN' }),
            expect.objectContaining({ id: 'grp-2', transportMode: 'FLIGHT' }),
          ]),
        }),
      }),
    );
  });

  it('ignores disabled travel/hospitality fields while preserving existing private data', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      maxAttendees: 4,
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Simple Reception',
        eventType: 'WEDDING',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        collectTravelDetails: false,
        collectAccommodation: false,
        collectPickupDrop: false,
        collectDepartureDetails: false,
        guestExperienceConfig: {
          rsvp: {
            collectTravelInfo: false,
            collectHospitality: false,
          },
        },
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });
    prisma.rSVP.findUnique.mockResolvedValue({
      id: 'rsvp-1',
      arrivalTime: '17:30',
      needsAccommodation: true,
      needsPickup: true,
      needsDrop: true,
      pickupLocation: 'Udaipur Airport',
      travelGroups: [{ id: 'grp-1', transportMode: 'FLIGHT', travellersCount: 2 }],
    });
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 0,
    });

    await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 0,
      arrivalTime: '22:00',
      needsAccommodation: false,
      needsPickup: false,
      needsDrop: false,
      pickupLocation: 'Should Be Ignored',
      travelGroups: [{ id: 'grp-2', transportMode: 'BUS', travellersCount: 2 }],
    });

    expect(prisma.rSVP.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          arrivalTime: '17:30',
          needsAccommodation: true,
          needsPickup: true,
          needsDrop: true,
          pickupLocation: 'Udaipur Airport',
        }),
      }),
    );
  });

  it('creates household and RSVP with branded inviteSlug on direct event slug submission', async () => {
    const { service, prisma } = makeService();
    (prisma as any).event = {
      findUnique: jest.fn().mockResolvedValue({
        id: 'ev-yash',
        slug: 'yashanjali',
        title: 'Yash & Anjali Wedding',
        eventType: 'WEDDING',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        defaultMaxGuests: 4,
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com', fullName: 'Hosts' },
      }),
    };
    (prisma.guestHousehold as any).create = jest.fn().mockImplementation(async ({ data }: any) => ({
      id: 'hh-new-1',
      ...data,
      event: {
        id: 'ev-yash',
        slug: 'yashanjali',
        title: 'Yash & Anjali Wedding',
        eventType: 'WEDDING',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com', fullName: 'Hosts' },
      },
    }));
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-new-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 3,
      childrenCount: 1,
    });

    const result = await service.submitPublicEventRsvp('yashanjali', {
      householdName: 'Sharma Family',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 3,
      childrenCount: 1,
    });

    expect(result.householdName).toBe('Sharma Family');
    expect(result.inviteSlug).toMatch(/^sharma-family-[a-f0-9]{6}$/);
    expect(result.personalInviteUrl).toContain('/yashanjali/sharma-family-');
  });

  it('blocks DECLINED submission when showDeclineOption is disabled', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Wedding',
        eventType: 'WEDDING',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: false,
        guestExperienceConfig: {
          rsvp: { showDeclineOption: false },
        },
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });

    await expect(
      service.submitGuestRsvp('valid-token', {
        status: RsvpStatus.DECLINED,
        adultsCount: 0,
        childrenCount: 0,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.rSVP.upsert).not.toHaveBeenCalled();
  });

  it('persists arrivalDate and travelNote while preserving prior detailed travelGroups in arrival_date_note mode', async () => {
    const { service, prisma } = makeService();
    const existingGroups = [{ id: 'grp-1', transportMode: 'FLIGHT', travellersCount: 2 }];
    prisma.rSVP.findUnique.mockResolvedValue({
      id: 'rsvp-1',
      travelGroups: existingGroups,
      arrivalTime: '14:30',
    });
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Wedding',
        eventType: 'WEDDING',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        guestExperienceConfig: {
          sections: { showTravel: true },
          rsvp: {
            collectTravelInfo: true,
            travelCollectionMode: 'arrival_date_note',
          },
        },
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 0,
      travelNote: 'Arriving late evening by road',
    });

    await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 2,
      childrenCount: 0,
      arrivalDate: '2027-01-17T00:00:00.000Z',
      travelNote: 'Arriving late evening by road',
      travelGroups: [{ id: 'grp-ignore', transportMode: 'BUS', travellersCount: 2 }],
    });

    expect(prisma.rSVP.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          travelNote: 'Arriving late evening by road',
          travelGroups: existingGroups,
          arrivalTime: '14:30',
        }),
      }),
    );
  });

  it('strips disabled group fields and extra travel groups when simplified travel mode is active', async () => {
    const { service, prisma } = makeService();
    prisma.guestHousehold.findUnique.mockResolvedValue({
      id: 'hh-1',
      householdName: 'Sharma Family',
      deletedAt: null,
      tokenRevokedAt: null,
      tokenExpiresAt: null,
      event: {
        id: 'ev-1',
        title: 'Wedding',
        eventType: 'WEDDING',
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        rsvpEnabled: true,
        allowAdultsChildren: true,
        attendeeNamesOptional: true,
        maybeResponseEnabled: true,
        guestExperienceConfig: {
          sections: { showTravel: true },
          rsvp: {
            collectTravelInfo: true,
            travelCollectionMode: 'detailed',
            collectArrivalDate: true,
            collectArrivalTime: true,
            collectTransportMode: true,
            allowedTransportModes: ['FLIGHT', 'OTHER'],
            collectFlightDetails: false,
            collectAdditionalTravelDetails: false,
            collectGroupName: false,
            collectTravellerCount: false,
            allowMultipleTravelGroups: false,
          },
        },
        invitationDesign: { isPublished: true },
        owner: { email: 'host@example.com' },
      },
    });
    prisma.rSVP.upsert.mockResolvedValue({
      id: 'rsvp-1',
      status: RsvpStatus.ACCEPTED,
      adultsCount: 3,
      childrenCount: 1,
    });

    await service.submitGuestRsvp('valid-token', {
      status: RsvpStatus.ACCEPTED,
      adultsCount: 3,
      childrenCount: 1,
      travelNote: 'Should be ignored because disabled',
      travelGroups: [
        {
          id: 'grp-1',
          label: 'Stale Group Name',
          travellersCount: 99,
          transportMode: 'OTHER',
          notes: 'Should be ignored too',
        },
        {
          id: 'grp-2',
          label: 'Extra Group',
          travellersCount: 2,
          transportMode: 'FLIGHT',
        },
      ],
    });

    expect(prisma.rSVP.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          travelNote: null,
          travelGroups: [
            expect.objectContaining({
              id: 'grp-1',
              label: undefined,
              travellersCount: 4,
              transportMode: 'OTHER',
              notes: undefined,
            }),
          ],
        }),
      }),
    );
  });
});
