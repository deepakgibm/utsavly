import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SaveTheDateStatus } from '@prisma/client';
import {
  buildSaveTheDateMonthCalendar,
  filterAndSortSaveTheDateTemplates,
  normalizeSaveTheDateCustomization,
  SAVE_THE_DATE_CATEGORIES,
  SAVE_THE_DATE_TEMPLATES,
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

function makeMocks(enabled = true, catalogV2Enabled = true) {
  const mockTemplateRows = SAVE_THE_DATE_TEMPLATES.map((tpl) => ({
    id: TPL_ID,
    slug: tpl.slug,
    templateName: tpl.templateName,
    templateCategory: tpl.templateCategory,
    designStyle: tpl.designStyle,
    primaryColour: tpl.primaryColour,
    description: tpl.description,
    thumbnailUrl: null,
    previewImage: null,
    assetReferences: tpl.assetReferences ?? [],
    templateConfig: tpl.templateConfig,
    sampleData: tpl.sampleData,
    tags: tpl.tags,
    accentSwatch: tpl.accentSwatch,
    backgroundSwatch: tpl.backgroundSwatch,
    sortOrder: tpl.sortOrder,
    popularityScore: tpl.popularityScore,
    isFeatured: tpl.isFeatured,
    isPopular: tpl.isPopular,
    isTrending: tpl.isTrending,
    isActive: true,
    createdAt: new Date('2026-12-19T00:00:00.000Z'),
    updatedAt: new Date('2026-12-19T00:00:00.000Z'),
  }));

  const prisma = {
    saveTheDateTemplate: {
      count: jest.fn().mockResolvedValue(SAVE_THE_DATE_TEMPLATES.length),
      upsert: jest.fn().mockResolvedValue({}),
      findMany: jest.fn().mockResolvedValue(mockTemplateRows),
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
      if (key === 'SAVE_THE_DATE_CATALOG_V2_ENABLED') return catalogV2Enabled ? 'true' : 'false';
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

  it('provides 50+ distinct templates across all 6 required categories with all 8 legacy slugs preserved', () => {
    expect(SAVE_THE_DATE_TEMPLATES.length).toBeGreaterThanOrEqual(60);

    const uniqueSlugs = new Set(SAVE_THE_DATE_TEMPLATES.map((t) => t.slug));
    expect(uniqueSlugs.size).toBe(SAVE_THE_DATE_TEMPLATES.length);

    const legacySlugs = [
      'floral-romance',
      'royal-indian-wedding',
      'minimalist-elegance',
      'pastel-garden',
      'royal-mughal',
      'modern-luxury',
      'traditional-indian',
      'destination-wedding',
    ];
    for (const slug of legacySlugs) {
      expect(uniqueSlugs.has(slug)).toBe(true);
    }

    for (const cat of SAVE_THE_DATE_CATEGORIES) {
      const count = SAVE_THE_DATE_TEMPLATES.filter((t) => t.templateCategory === cat).length;
      expect(count).toBeGreaterThanOrEqual(10);
    }

    const compositions = new Set(
      SAVE_THE_DATE_TEMPLATES.map((t) => t.templateConfig.layout.composition),
    );
    expect(compositions.size).toBeGreaterThanOrEqual(15);

    for (const tpl of SAVE_THE_DATE_TEMPLATES) {
      const normalized = normalizeSaveTheDateCustomization(tpl.templateConfig, tpl.slug);
      expect(normalized.version).toBe(1);
    }
  });

  it('supports catalogue search, category, color, style, collection filters, sorting and pagination without Canva', async () => {
    const { service } = makeMocks(true, true);

    const status = service.getFeatureStatus();
    expect(status.catalogV2Enabled).toBe(true);
    expect(status.canvaRuntimeRequired).toBe(false);
    expect(status.templateCount).toBe(SAVE_THE_DATE_TEMPLATES.length);

    const catalogue = await service.browseCatalogue({
      category: 'Contemporary and Creative',
      sort: 'popular',
      limit: '5',
      offset: '0',
    });
    expect(catalogue.canvaRuntimeRequired).toBe(false);
    expect(catalogue.total).toBeGreaterThanOrEqual(10);
    expect(catalogue.items.length).toBe(5);
    expect(
      catalogue.items.every((item) => item.templateCategory === 'Contemporary and Creative'),
    ).toBe(true);

    const searched = await service.listTemplates({ search: 'newspaper' });
    expect(searched.some((item) => item.slug === 'newspaper-style')).toBe(true);

    const featured = filterAndSortSaveTheDateTemplates(SAVE_THE_DATE_TEMPLATES, {
      collection: 'Featured Designs',
    });
    expect(featured.length).toBeGreaterThanOrEqual(8);
    expect(featured.every((item) => item.isFeatured)).toBe(true);
  });

  it('safely rolls back to the 8 legacy templates when SAVE_THE_DATE_CATALOG_V2_ENABLED is false', async () => {
    const { service } = makeMocks(true, false);
    const status = service.getFeatureStatus();
    expect(status.catalogV2Enabled).toBe(false);
    expect(status.templateCount).toBe(8);

    const list = await service.listTemplates();
    expect(list.length).toBe(8);
  });

  it('computes dynamic monthly calendar grid accurately for Calendar Design template', () => {
    const feb2027 = buildSaveTheDateMonthCalendar('2027-02-14');
    expect(feb2027.monthLong).toBe('February');
    expect(feb2027.year).toBe(2027);
    expect(feb2027.selectedDay).toBe(14);
    expect(feb2027.daysInMonth).toBe(28);
    expect(feb2027.cells.filter((c) => c === 14).length).toBe(1);
    expect(feb2027.cells.length % 7).toBe(0);
  });
});
