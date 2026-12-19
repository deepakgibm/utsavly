import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SaveTheDateStatus } from '@prisma/client';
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
});
