import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SaveTheDateStatus } from '@prisma/client';
import {
  buildSaveTheDateCalendarLinks,
  resolveOrderedCoupleNames,
  resolveSaveTheDateDimensions,
  toggleCoupleNameOrder,
} from '@utsavly/shared';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { MediaService } from '../media/media.module';
import { PrismaService } from '../prisma/prisma.service';
import { SaveTheDateService } from './save-the-date.service';

const MOCK_USER: AuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'host@example.com',
  fullName: 'Aarav Sharma',
  role: 'USER',
  planTier: 'FREE',
};

const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const STD_ID = '33333333-3333-4333-8333-333333333333';
const TPL_ID = '44444444-4444-4444-8444-444444444444';

function makeMocks(enabled = true) {
  const prisma = {
    saveTheDateTemplate: {
      count: jest.fn().mockResolvedValue(8),
      upsert: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue({
        id: TPL_ID,
        slug: 'floral-romance',
        templateName: 'Floral Romance',
        templateConfig: {},
      }),
    },
    saveTheDate: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    event: {
      findFirst: jest.fn(),
    },
    invitationDesign: {
      update: jest.fn(),
      delete: jest.fn(),
    },
    rSVP: {
      update: jest.fn(),
      delete: jest.fn(),
    },
    saveTheDateRsvp: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      upsert: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    guestHousehold: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
    },
  } as unknown as PrismaService;

  const config = {
    get: jest.fn((key: string) => {
      if (key === 'SAVE_THE_DATE_ENABLED') return enabled ? 'true' : 'false';
      if (key === 'PUBLIC_APP_URL') return 'http://localhost:3005';
      return undefined;
    }),
  } as unknown as ConfigService;

  const media = {
    uploadImage: jest.fn().mockResolvedValue({ publicUrl: '/uploads/test.png' }),
  } as unknown as MediaService;

  return { prisma, config, media, service: new SaveTheDateService(prisma, config, media) };
}

describe('SaveTheDateService', () => {
  it('reports disabled status and blocks access when feature flag is off', async () => {
    const { service } = makeMocks(false);
    expect(service.getFeatureStatus().enabled).toBe(false);
    await expect(service.listForUser(MOCK_USER)).rejects.toThrow(NotFoundException);
    await expect(service.listTemplates()).rejects.toThrow(NotFoundException);
    await expect(service.getPublicBySlug('aarav-meera')).rejects.toThrow(NotFoundException);
  });

  it('rejects reading or deleting a card owned by another user', async () => {
    const { prisma, service } = makeMocks(true);
    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: OTHER_USER_ID,
      deletedAt: null,
      selectedTemplate: { slug: 'floral-romance' },
    });

    await expect(service.getById(MOCK_USER, STD_ID)).rejects.toThrow(ForbiddenException);
    await expect(service.remove(MOCK_USER, STD_ID)).rejects.toThrow(ForbiddenException);
  });

  it('requires at least one couple name and a wedding date before publishing', async () => {
    const { prisma, service } = makeMocks(true);
    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      groomName: null,
      brideName: null,
      weddingDate: null,
      deletedAt: null,
      selectedTemplate: { slug: 'floral-romance' },
    });

    await expect(service.publish(MOCK_USER, STD_ID)).rejects.toThrow(BadRequestException);

    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      groomName: 'Aarav',
      brideName: 'Meera',
      weddingDate: null,
      deletedAt: null,
      selectedTemplate: { slug: 'floral-romance' },
    });

    await expect(service.publish(MOCK_USER, STD_ID)).rejects.toThrow(BadRequestException);
  });

  it('publishes with a unique public URL without touching invitationDesign or RSVP', async () => {
    const { prisma, service } = makeMocks(true);
    const weddingDate = new Date('2027-02-14T12:00:00.000Z');
    (prisma.saveTheDate.findFirst as jest.Mock)
      .mockResolvedValueOnce({
        id: STD_ID,
        userId: MOCK_USER.id,
        groomName: 'Aarav',
        brideName: 'Meera',
        weddingDate,
        slug: null,
        customizationConfig: {},
        status: SaveTheDateStatus.DRAFT,
        deletedAt: null,
        selectedTemplate: { slug: 'floral-romance', templateName: 'Floral Romance' },
      })
      .mockResolvedValueOnce(null);

    (prisma.saveTheDate.update as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      groomName: 'Aarav',
      brideName: 'Meera',
      weddingDate,
      slug: 'aarav-meera',
      publishedUrl: 'http://localhost:3005/save-the-date/aarav-meera',
      status: SaveTheDateStatus.PUBLISHED,
      customizationConfig: {},
      selectedTemplate: { slug: 'floral-romance', templateName: 'Floral Romance' },
    });

    const result = await service.publish(MOCK_USER, STD_ID);
    expect(result.status).toBe(SaveTheDateStatus.PUBLISHED);
    expect(result.publishedUrl).toBe('http://localhost:3005/save-the-date/aarav-meera');
    expect((prisma.invitationDesign.update as jest.Mock)).not.toHaveBeenCalled();
    expect((prisma.rSVP.update as jest.Mock)).not.toHaveBeenCalled();
  });

  it('soft deletes only SaveTheDate record without touching Event or InvitationDesign', async () => {
    const { prisma, service } = makeMocks(true);
    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      deletedAt: null,
      selectedTemplate: { slug: 'floral-romance' },
    });
    (prisma.saveTheDate.update as jest.Mock).mockResolvedValue({ id: STD_ID });

    const res = await service.remove(MOCK_USER, STD_ID);
    expect(res).toEqual({ deleted: true, id: STD_ID });
    expect((prisma.invitationDesign.delete as jest.Mock)).not.toHaveBeenCalled();
    expect((prisma.rSVP.delete as jest.Mock)).not.toHaveBeenCalled();
  });

  it('orders bride & groom names per hostSide while preserving untouched legacy invitations', () => {
    const brideSide = resolveOrderedCoupleNames({
      brideName: 'Anjali',
      groomName: 'Yash',
      hostSide: 'BRIDE_FAMILY',
    });
    expect(brideSide.firstName).toBe('Anjali');
    expect(brideSide.secondName).toBe('Yash');
    expect(brideSide.combined).toBe('Anjali & Yash');

    const groomSide = resolveOrderedCoupleNames({
      brideName: 'Anjali',
      groomName: 'Yash',
      hostSide: 'GROOM_FAMILY',
    });
    expect(groomSide.firstName).toBe('Yash');
    expect(groomSide.secondName).toBe('Anjali');
    expect(groomSide.combined).toBe('Yash & Anjali');

    const toggled = toggleCoupleNameOrder(brideSide.effectiveOrder);
    expect(toggled).toBe('GROOM_FIRST');

    const legacy = resolveOrderedCoupleNames({
      brideName: 'Anjali',
      groomName: 'Yash',
      hostSide: null,
      coupleNameOrder: null,
      fallbackCombined: 'Yash weds Anjali',
      preserveLegacyWhenUnset: true,
    });
    expect(legacy.combined).toBe('Yash weds Anjali');
  });

  it('builds Google, Outlook, and ICS calendar links with timed and all-day fallback', () => {
    const timed = buildSaveTheDateCalendarLinks({
      title: 'Save the Date: Anjali & Yash',
      weddingDate: '2027-02-14',
      weddingTime: '6:30 PM onwards',
      showTime: true,
      timezone: 'Asia/Kolkata',
      venueName: 'Rambagh Palace',
      city: 'Jaipur',
    });
    expect(timed).not.toBeNull();
    expect(timed!.isAllDay).toBe(false);
    expect(timed!.googleCalendarUrl).toContain('20270214T183000');
    expect(timed!.icsContent).toContain('DTSTART;TZID=Asia/Kolkata:20270214T183000');

    const allDay = buildSaveTheDateCalendarLinks({
      title: 'Save the Date: Anjali & Yash',
      weddingDate: '2027-02-14',
      weddingTime: '',
      showTime: false,
      timezone: 'Asia/Kolkata',
    });
    expect(allDay!.isAllDay).toBe(true);
    expect(allDay!.icsContent).toContain('DTSTART;VALUE=DATE:20270214');
  });

  it('resolves supported social, print, and custom card dimensions', () => {
    expect(resolveSaveTheDateDimensions({ orientation: 'portrait' })).toMatchObject({
      canvasWidth: 420,
      canvasHeight: 588,
      exportWidth: 1080,
      exportHeight: 1512,
    });
    expect(resolveSaveTheDateDimensions({ orientation: 'square' })).toMatchObject({
      canvasWidth: 420,
      canvasHeight: 420,
      exportWidth: 1080,
      exportHeight: 1080,
    });
    expect(resolveSaveTheDateDimensions({ orientation: 'landscape' })).toMatchObject({
      canvasWidth: 640,
      canvasHeight: 360,
      exportWidth: 1920,
      exportHeight: 1080,
      isLandscape: true,
    });
    expect(
      resolveSaveTheDateDimensions({ orientation: 'custom', customWidth: 1200, customHeight: 1600 }),
    ).toMatchObject({ exportWidth: 1200, exportHeight: 1600, isLandscape: false });
  });

  it('stores early Save the Date RSVP in SaveTheDateRsvp without touching authoritative RSVP and isolates generic PII', async () => {
    const { prisma, service } = makeMocks(true);
    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      eventId: null,
      slug: 'anjali-yash',
      groomName: 'Yash',
      brideName: 'Anjali',
      hostSide: 'BRIDE_FAMILY',
      coupleNameOrder: 'BRIDE_FIRST',
      weddingDate: new Date('2027-02-14T12:00:00.000Z'),
      status: SaveTheDateStatus.PUBLISHED,
      deletedAt: null,
      rsvpEnabled: true,
      rsvpConfig: { mode: 'COUNT', allowPublicSubmissions: true },
      customizationConfig: {},
      publishedSnapshot: null,
      selectedTemplate: { slug: 'floral-romance', templateName: 'Floral Romance' },
    });

    (prisma.saveTheDateRsvp.create as jest.Mock).mockResolvedValue({
      id: '99999999-9999-4999-8999-999999999999',
      responseStatus: 'PLANNING_TO_ATTEND',
      adultsCount: 3,
      childrenCount: 1,
      matchedStatus: 'PENDING_REVIEW',
      respondedAt: new Date(),
    });

    const submitted = await service.submitPublicRsvp('anjali-yash', {
      respondentName: 'Sharma Family',
      responseStatus: 'PLANNING_TO_ATTEND',
      adultsCount: 3,
      childrenCount: 1,
    });
    expect(submitted.rsvpStage).toBe('SAVE_THE_DATE');
    expect(submitted.matchedStatus).toBe('PENDING_REVIEW');
    expect((prisma.rSVP.update as jest.Mock)).not.toHaveBeenCalled();

    const pub = await service.getPublicBySlug('anjali-yash');
    expect(pub.household).toBeNull();
    expect(pub.earlyRsvp).toBeNull();
  });

  it('zeroes attendance fields and custom answers when Save the Date guest selects UNABLE_TO_ATTEND', async () => {
    const { prisma, service } = makeMocks(true);
    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      eventId: null,
      slug: 'anjali-yash',
      groomName: 'Yash',
      brideName: 'Anjali',
      hostSide: 'BRIDE_FAMILY',
      coupleNameOrder: 'BRIDE_FIRST',
      weddingDate: new Date('2027-02-14T12:00:00.000Z'),
      status: SaveTheDateStatus.PUBLISHED,
      deletedAt: null,
      rsvpEnabled: true,
      rsvpConfig: { mode: 'CUSTOM', allowPublicSubmissions: true, hideDeclineOption: false },
      customizationConfig: {},
      publishedSnapshot: null,
      selectedTemplate: { slug: 'floral-romance', templateName: 'Floral Romance' },
    });

    (prisma.saveTheDateRsvp.create as jest.Mock).mockImplementation(async ({ data }) => ({
      id: '99999999-9999-4999-8999-999999999998',
      ...data,
      respondedAt: new Date(),
    }));

    const declined = await service.submitPublicRsvp('anjali-yash', {
      respondentName: 'Mehta Family',
      responseStatus: 'UNABLE_TO_ATTEND',
      adultsCount: 4,
      childrenCount: 2,
      expectedArrivalDate: '2027-02-13',
      guestMessage: 'Sending warm blessings from afar!',
      customAnswers: [{ questionId: 'q1', answer: 'Yes' }],
    });

    expect(declined.adultsCount).toBe(0);
    expect(declined.childrenCount).toBe(0);
    expect((prisma.saveTheDateRsvp.create as jest.Mock)).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          responseStatus: 'UNABLE_TO_ATTEND',
          adultsCount: 0,
          childrenCount: 0,
          expectedArrivalDate: null,
          customAnswers: [],
          guestMessage: 'Sending warm blessings from afar!',
        }),
      }),
    );
  });

  it('preserves publishedSnapshot during draft update() on a PUBLISHED card and keeps groomName/brideName intact across order swaps', async () => {
    const { prisma, service } = makeMocks(true);
    const frozenSnapshot = {
      id: STD_ID,
      slug: 'meera-aarav',
      groomName: 'Aarav',
      brideName: 'Meera',
      hostSide: 'BRIDE_FAMILY',
      coupleNameOrder: 'BRIDE_FIRST',
      orderedCoupleNames: {
        firstName: 'Meera',
        secondName: 'Aarav',
        combined: 'Meera & Aarav',
        effectiveOrder: 'BRIDE_FIRST',
        hostSide: 'BRIDE_FAMILY',
      },
      selectedTemplateSlug: 'floral-romance',
      selectedTemplateName: 'Floral Romance',
      customizationConfig: {},
    };

    (prisma.saveTheDate.findFirst as jest.Mock).mockResolvedValue({
      id: STD_ID,
      userId: MOCK_USER.id,
      eventId: null,
      slug: 'meera-aarav',
      groomName: 'Aarav',
      brideName: 'Meera',
      hostSide: 'BRIDE_FAMILY',
      coupleNameOrder: 'BRIDE_FIRST',
      weddingDate: new Date('2027-11-18T12:00:00.000Z'),
      status: SaveTheDateStatus.PUBLISHED,
      deletedAt: null,
      customizationConfig: {},
      publishedSnapshot: frozenSnapshot,
      selectedTemplateId: TPL_ID,
      selectedTemplate: { id: TPL_ID, slug: 'floral-romance', templateName: 'Floral Romance' },
    });

    (prisma.saveTheDate.update as jest.Mock).mockImplementation(async ({ data }) => ({
      id: STD_ID,
      userId: MOCK_USER.id,
      slug: data.slug || 'meera-aarav',
      groomName: data.groomName ?? 'Aarav',
      brideName: data.brideName ?? 'Meera',
      hostSide: data.hostSide ?? 'GROOM_FAMILY',
      coupleNameOrder: data.coupleNameOrder ?? 'GROOM_FIRST',
      weddingDate: new Date('2027-11-18T12:00:00.000Z'),
      status: SaveTheDateStatus.PUBLISHED,
      deletedAt: null,
      customizationConfig: data.customizationConfig || {},
      publishedSnapshot: frozenSnapshot,
      selectedTemplate: { id: TPL_ID, slug: 'floral-romance', templateName: 'Floral Romance' },
    }));

    const updated = await service.update(MOCK_USER, STD_ID, {
      hostSide: 'GROOM_FAMILY',
      coupleNameOrder: 'GROOM_FIRST',
      isAutosave: true,
    });

    expect((prisma.saveTheDate.update as jest.Mock)).toHaveBeenCalledTimes(1);
    expect(updated.groomName).toBe('Aarav');
    expect(updated.brideName).toBe('Meera');
    expect(updated.orderedCoupleNames.combined).toBe('Aarav & Meera');
    expect(updated.publishedSnapshot).toEqual(frozenSnapshot);
  });
});
