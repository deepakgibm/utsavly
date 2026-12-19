import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, SaveTheDateStatus } from '@prisma/client';
import {
  filterAndSortSaveTheDateTemplates,
  getSaveTheDateTemplateBySlug,
  isValidSaveTheDateSlug,
  normalizeSaveTheDateCustomization,
  SAVE_THE_DATE_CATEGORIES,
  SAVE_THE_DATE_COLLECTIONS,
  SAVE_THE_DATE_COLOR_FAMILIES,
  SAVE_THE_DATE_DESIGN_STYLES,
  SAVE_THE_DATE_TEMPLATES,
  suggestSaveTheDateSlug,
} from '@utsavly/shared';
import * as crypto from 'crypto';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { isValidUuid } from '../common/utils/crypto.util';
import { MediaService } from '../media/media.module';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSaveTheDateDto,
  PublishSaveTheDateDto,
  SaveTheDateTemplateQueryDto,
  UpdateSaveTheDateDto,
} from './dto/save-the-date.dto';

const LEGACY_TEMPLATE_SLUGS = new Set([
  'floral-romance',
  'royal-indian-wedding',
  'minimalist-elegance',
  'pastel-garden',
  'royal-mughal',
  'modern-luxury',
  'traditional-indian',
  'destination-wedding',
]);

function parseWeddingDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const parsed = ymd
    ? new Date(Date.UTC(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 12, 0, 0))
    : new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid wedding date format');
  }
  return parsed;
}

function cleanOptionalString(val: unknown, maxLen: number): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = String(val).trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function sanitizePublicOrigin(raw?: string | null): string {
  const origin = (raw || 'http://localhost:3005').trim().replace(/\/$/, '');
  return /^https?:\/\//i.test(origin) ? origin : 'http://localhost:3005';
}

@Injectable()
export class SaveTheDateService {
  private templatesSeeded = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly mediaService: MediaService,
  ) {}

  isEnabled(): boolean {
    const raw = (this.config.get<string>('SAVE_THE_DATE_ENABLED') || '').trim().toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'yes';
  }

  assertEnabled(): void {
    if (!this.isEnabled()) {
      throw new NotFoundException('Save the Date feature is currently disabled.');
    }
  }

  isCatalogV2Enabled(): boolean {
    const raw = (this.config.get<string>('SAVE_THE_DATE_CATALOG_V2_ENABLED') || '').trim().toLowerCase();
    if (raw === 'false' || raw === '0' || raw === 'no') return false;
    return true;
  }

  getFeatureStatus() {
    const catalogV2Enabled = this.isCatalogV2Enabled();
    return {
      enabled: this.isEnabled(),
      catalogV2Enabled,
      templateCount: catalogV2Enabled ? SAVE_THE_DATE_TEMPLATES.length : LEGACY_TEMPLATE_SLUGS.size,
      canvaRuntimeRequired: false,
    };
  }

  private async ensureTemplatesSeeded(): Promise<void> {
    if (this.templatesSeeded) {
      const existingCount = await this.prisma.saveTheDateTemplate.count();
      if (existingCount >= SAVE_THE_DATE_TEMPLATES.length) return;
    }

    for (const tpl of SAVE_THE_DATE_TEMPLATES) {
      await this.prisma.saveTheDateTemplate.upsert({
        where: { slug: tpl.slug },
        create: {
          slug: tpl.slug,
          templateName: tpl.templateName,
          templateCategory: tpl.templateCategory,
          designStyle: tpl.designStyle,
          primaryColour: tpl.primaryColour,
          description: tpl.description,
          thumbnailUrl: tpl.previewImageUrl ?? null,
          previewImage: tpl.previewImageUrl ?? null,
          assetReferences: (tpl.assetReferences ?? []) as unknown as Prisma.InputJsonValue,
          templateConfig: tpl.templateConfig as unknown as Prisma.InputJsonValue,
          sampleData: tpl.sampleData as unknown as Prisma.InputJsonValue,
          tags: tpl.tags,
          accentSwatch: tpl.accentSwatch,
          backgroundSwatch: tpl.backgroundSwatch,
          sortOrder: tpl.sortOrder,
          popularityScore: tpl.popularityScore,
          isFeatured: tpl.isFeatured,
          isPopular: tpl.isPopular,
          isTrending: tpl.isTrending,
          isActive: true,
        },
        update: {
          templateName: tpl.templateName,
          templateCategory: tpl.templateCategory,
          designStyle: tpl.designStyle,
          primaryColour: tpl.primaryColour,
          description: tpl.description,
          assetReferences: (tpl.assetReferences ?? []) as unknown as Prisma.InputJsonValue,
          templateConfig: tpl.templateConfig as unknown as Prisma.InputJsonValue,
          sampleData: tpl.sampleData as unknown as Prisma.InputJsonValue,
          tags: tpl.tags,
          accentSwatch: tpl.accentSwatch,
          backgroundSwatch: tpl.backgroundSwatch,
          sortOrder: tpl.sortOrder,
          popularityScore: tpl.popularityScore,
          isFeatured: tpl.isFeatured,
          isPopular: tpl.isPopular,
          isTrending: tpl.isTrending,
          isActive: true,
        },
      });
    }
    this.templatesSeeded = true;
  }

  private enrichTemplateRow(row: {
    id: string;
    slug: string;
    templateName: string;
    templateCategory: string;
    description: string | null;
    thumbnailUrl: string | null;
    templateConfig: unknown;
    sortOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    designStyle?: string | null;
    primaryColour?: string | null;
    previewImage?: string | null;
    assetReferences?: unknown;
    sampleData?: unknown;
    tags?: string[];
    accentSwatch?: string | null;
    backgroundSwatch?: string | null;
    popularityScore?: number;
    isFeatured?: boolean;
    isPopular?: boolean;
    isTrending?: boolean;
  }) {
    const meta = getSaveTheDateTemplateBySlug(row.slug);
    const hasMetaMatch = meta.slug === row.slug;
    const rawTags = Array.isArray(row.tags) && row.tags.length > 0 ? row.tags : meta.tags;
    const rawAssets = Array.isArray(row.assetReferences) && row.assetReferences.length > 0
      ? row.assetReferences
      : (meta.assetReferences ?? []);
    const rawSample =
      row.sampleData && typeof row.sampleData === 'object'
        ? row.sampleData
        : meta.sampleData;

    return {
      id: row.id,
      slug: row.slug,
      templateName: row.templateName,
      templateCategory: row.templateCategory,
      designStyle: row.designStyle || (hasMetaMatch ? meta.designStyle : 'Classic'),
      primaryColour: row.primaryColour || (hasMetaMatch ? meta.primaryColour : 'Ivory & White'),
      description: row.description,
      thumbnailUrl: row.thumbnailUrl,
      previewImageUrl: row.previewImage || row.thumbnailUrl || meta.previewImageUrl || null,
      assetReferences: rawAssets,
      tags: rawTags,
      accentSwatch: row.accentSwatch || meta.accentSwatch,
      backgroundSwatch: row.backgroundSwatch || meta.backgroundSwatch,
      sortOrder: row.sortOrder,
      popularityScore: row.popularityScore || meta.popularityScore,
      isFeatured: row.isFeatured ?? meta.isFeatured,
      isPopular: row.isPopular ?? meta.isPopular,
      isTrending: row.isTrending ?? meta.isTrending,
      addedAt: meta.addedAt,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      sampleData: rawSample,
      templateConfig: normalizeSaveTheDateCustomization(row.templateConfig, row.slug),
    };
  }

  private async fetchEnrichedTemplates(query?: SaveTheDateTemplateQueryDto) {
    this.assertEnabled();
    await this.ensureTemplatesSeeded();
    const rows = await this.prisma.saveTheDateTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const v2Enabled = this.isCatalogV2Enabled();
    const scopedRows = v2Enabled
      ? rows
      : rows.filter((r) => LEGACY_TEMPLATE_SLUGS.has(r.slug));

    const enriched = scopedRows.map((row) => this.enrichTemplateRow(row));
    const filtered = filterAndSortSaveTheDateTemplates(enriched, {
      search: query?.search,
      category: query?.category,
      style: query?.style,
      color: query?.color,
      collection: query?.collection,
      sort: query?.sort,
    });

    const total = filtered.length;
    const parsedOffset = query?.offset ? Math.max(0, Number.parseInt(query.offset, 10) || 0) : 0;
    const parsedLimit = query?.limit ? Math.max(1, Math.min(100, Number.parseInt(query.limit, 10) || 100)) : undefined;
    const items = parsedLimit !== undefined
      ? filtered.slice(parsedOffset, parsedOffset + parsedLimit)
      : filtered.slice(parsedOffset);

    return { items, total, catalogV2Enabled: v2Enabled };
  }

  async listTemplates(query?: SaveTheDateTemplateQueryDto) {
    const { items } = await this.fetchEnrichedTemplates(query);
    return items;
  }

  async browseCatalogue(query?: SaveTheDateTemplateQueryDto) {
    const { items, total, catalogV2Enabled } = await this.fetchEnrichedTemplates(query);
    return {
      items,
      total,
      catalogV2Enabled,
      canvaRuntimeRequired: false,
      categories: SAVE_THE_DATE_CATEGORIES,
      styles: SAVE_THE_DATE_DESIGN_STYLES,
      colors: SAVE_THE_DATE_COLOR_FAMILIES,
      collections: SAVE_THE_DATE_COLLECTIONS,
    };
  }

  private async resolveTemplate(templateId?: string, templateSlug?: string) {
    await this.ensureTemplatesSeeded();
    if (templateId) {
      if (!isValidUuid(templateId)) {
        throw new BadRequestException('Invalid template ID format');
      }
      const byId = await this.prisma.saveTheDateTemplate.findFirst({
        where: { id: templateId, isActive: true },
      });
      if (!byId) {
        throw new BadRequestException('Selected Save the Date template was not found');
      }
      return byId;
    }
    if (templateSlug) {
      const bySlug = await this.prisma.saveTheDateTemplate.findFirst({
        where: { slug: templateSlug, isActive: true },
      });
      if (bySlug) return bySlug;
    }
    return this.prisma.saveTheDateTemplate.findFirst({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  private async verifyOptionalEventOwnership(userId: string, eventId?: string | null) {
    if (!eventId) return null;
    if (!isValidUuid(eventId)) {
      throw new BadRequestException('Invalid eventId format');
    }
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, ownerId: userId, deletedAt: null },
      select: { id: true },
    });
    if (!event) {
      throw new ForbiddenException('Linked wedding event not found or not owned by you');
    }
    return event.id;
  }

  private serializeRecord(
    row: Prisma.SaveTheDateGetPayload<{ include: { selectedTemplate: true } }>,
  ) {
    const templateSlug = row.selectedTemplate?.slug || 'floral-romance';
    return {
      ...row,
      selectedTemplateSlug: templateSlug,
      customizationConfig: normalizeSaveTheDateCustomization(
        row.customizationConfig,
        templateSlug,
      ),
    };
  }

  private async getOwnedRecordOrThrow(id: string, userId: string) {
    if (!isValidUuid(id)) {
      throw new BadRequestException('Invalid Save the Date ID');
    }
    const row = await this.prisma.saveTheDate.findFirst({
      where: { id, deletedAt: null },
      include: { selectedTemplate: true },
    });
    if (!row) {
      throw new NotFoundException('Save the Date card not found');
    }
    if (row.userId !== userId) {
      throw new ForbiddenException('You do not have access to this Save the Date card');
    }
    return row;
  }

  async create(user: AuthUser, dto: CreateSaveTheDateDto) {
    this.assertEnabled();
    const template = await this.resolveTemplate(
      dto.selectedTemplateId,
      dto.selectedTemplateSlug,
    );
    const linkedEventId = await this.verifyOptionalEventOwnership(user.id, dto.eventId);
    const customizationConfig = normalizeSaveTheDateCustomization(
      dto.customizationConfig || template?.templateConfig,
      template?.slug,
    );

    const created = await this.prisma.saveTheDate.create({
      data: {
        userId: user.id,
        eventId: linkedEventId,
        groomName: cleanOptionalString(dto.groomName, 80) ?? null,
        brideName: cleanOptionalString(dto.brideName, 80) ?? null,
        introMessage: cleanOptionalString(dto.introMessage, 160) ?? null,
        weddingDate: parseWeddingDate(dto.weddingDate),
        weddingTime: cleanOptionalString(dto.weddingTime, 80) ?? null,
        showTime: typeof dto.showTime === 'boolean' ? dto.showTime : true,
        venueName: cleanOptionalString(dto.venueName, 140) ?? null,
        venueAddress: cleanOptionalString(dto.venueAddress, 240) ?? null,
        city: cleanOptionalString(dto.city, 80) ?? null,
        state: cleanOptionalString(dto.state, 80) ?? null,
        pinCode: cleanOptionalString(dto.pinCode, 16) ?? null,
        message: cleanOptionalString(dto.message, 400) ?? null,
        familyNames: cleanOptionalString(dto.familyNames, 200) ?? null,
        contactDetails: cleanOptionalString(dto.contactDetails, 180) ?? null,
        backgroundMusicUrl: cleanOptionalString(dto.backgroundMusicUrl, 600) ?? null,
        selectedTemplateId: template?.id ?? null,
        customizationConfig: customizationConfig as unknown as Prisma.InputJsonValue,
        status: SaveTheDateStatus.DRAFT,
      },
      include: { selectedTemplate: true },
    });

    return this.serializeRecord(created);
  }

  async listForUser(user: AuthUser) {
    this.assertEnabled();
    const rows = await this.prisma.saveTheDate.findMany({
      where: { userId: user.id, deletedAt: null },
      include: { selectedTemplate: true },
      orderBy: [{ updatedAt: 'desc' }],
    });
    return rows.map((row) => this.serializeRecord(row));
  }

  async getById(user: AuthUser, id: string) {
    this.assertEnabled();
    const row = await this.getOwnedRecordOrThrow(id, user.id);
    return this.serializeRecord(row);
  }

  async update(user: AuthUser, id: string, dto: UpdateSaveTheDateDto) {
    this.assertEnabled();
    const existing = await this.getOwnedRecordOrThrow(id, user.id);

    let nextTemplateId = existing.selectedTemplateId;
    let nextTemplateSlug = existing.selectedTemplate?.slug || 'floral-romance';

    if (dto.selectedTemplateId || dto.selectedTemplateSlug) {
      const resolved = await this.resolveTemplate(
        dto.selectedTemplateId,
        dto.selectedTemplateSlug,
      );
      if (resolved) {
        nextTemplateId = resolved.id;
        nextTemplateSlug = resolved.slug;
      }
    }

    const linkedEventId =
      dto.eventId !== undefined
        ? await this.verifyOptionalEventOwnership(user.id, dto.eventId)
        : existing.eventId;

    let nextSlug = existing.slug;
    if (dto.slug !== undefined && dto.slug !== existing.slug) {
      const normalized = dto.slug.trim().toLowerCase();
      if (!isValidSaveTheDateSlug(normalized)) {
        throw new BadRequestException('Invalid slug format');
      }
      const taken = await this.prisma.saveTheDate.findFirst({
        where: { slug: normalized, id: { not: existing.id } },
        select: { id: true },
      });
      if (taken) {
        throw new ConflictException('That share link is already in use. Please choose another.');
      }
      nextSlug = normalized;
    }

    const nextConfig =
      dto.customizationConfig !== undefined
        ? normalizeSaveTheDateCustomization(dto.customizationConfig, nextTemplateSlug)
        : normalizeSaveTheDateCustomization(existing.customizationConfig, nextTemplateSlug);

    const data: Prisma.SaveTheDateUpdateInput = {
      selectedTemplate: nextTemplateId
        ? { connect: { id: nextTemplateId } }
        : { disconnect: true },
      event: linkedEventId
        ? { connect: { id: linkedEventId } }
        : dto.eventId !== undefined
          ? { disconnect: true }
          : undefined,
      groomName: cleanOptionalString(dto.groomName, 80),
      brideName: cleanOptionalString(dto.brideName, 80),
      introMessage: cleanOptionalString(dto.introMessage, 160),
      weddingDate:
        dto.weddingDate !== undefined ? parseWeddingDate(dto.weddingDate) : undefined,
      weddingTime: cleanOptionalString(dto.weddingTime, 80),
      showTime: typeof dto.showTime === 'boolean' ? dto.showTime : undefined,
      venueName: cleanOptionalString(dto.venueName, 140),
      venueAddress: cleanOptionalString(dto.venueAddress, 240),
      city: cleanOptionalString(dto.city, 80),
      state: cleanOptionalString(dto.state, 80),
      pinCode: cleanOptionalString(dto.pinCode, 16),
      message: cleanOptionalString(dto.message, 400),
      familyNames: cleanOptionalString(dto.familyNames, 200),
      contactDetails: cleanOptionalString(dto.contactDetails, 180),
      backgroundMusicUrl: cleanOptionalString(dto.backgroundMusicUrl, 600),
      customizationConfig: nextConfig as unknown as Prisma.InputJsonValue,
      slug: nextSlug,
      status: dto.status ? (dto.status as SaveTheDateStatus) : undefined,
    };

    if (existing.status === SaveTheDateStatus.PUBLISHED && nextSlug) {
      const origin = sanitizePublicOrigin(
        this.config.get<string>('PUBLIC_APP_URL') || this.config.get<string>('APP_URL'),
      );
      data.publishedUrl = `${origin}/save-the-date/${nextSlug}`;
    }

    const updated = await this.prisma.saveTheDate.update({
      where: { id: existing.id },
      data,
      include: { selectedTemplate: true },
    });

    // Keep published snapshot fresh when editing an already-published card
    if (updated.status === SaveTheDateStatus.PUBLISHED) {
      const snapshot = this.buildPublicSnapshot(updated);
      const refreshed = await this.prisma.saveTheDate.update({
        where: { id: updated.id },
        data: { publishedSnapshot: snapshot as unknown as Prisma.InputJsonValue },
        include: { selectedTemplate: true },
      });
      return this.serializeRecord(refreshed);
    }

    return this.serializeRecord(updated);
  }

  private buildPublicSnapshot(
    row: Prisma.SaveTheDateGetPayload<{ include: { selectedTemplate: true } }>,
  ) {
    const templateSlug = row.selectedTemplate?.slug || 'floral-romance';
    return {
      id: row.id,
      slug: row.slug,
      groomName: row.groomName,
      brideName: row.brideName,
      introMessage: row.introMessage,
      weddingDate: row.weddingDate ? row.weddingDate.toISOString() : null,
      weddingTime: row.weddingTime,
      showTime: row.showTime,
      venueName: row.venueName,
      venueAddress: row.venueAddress,
      city: row.city,
      state: row.state,
      pinCode: row.pinCode,
      message: row.message,
      familyNames: row.familyNames,
      contactDetails: row.contactDetails,
      backgroundMusicUrl: row.backgroundMusicUrl,
      selectedTemplateSlug: templateSlug,
      selectedTemplateName: row.selectedTemplate?.templateName || 'Floral Romance',
      customizationConfig: normalizeSaveTheDateCustomization(
        row.customizationConfig,
        templateSlug,
      ),
      publishedAt: new Date().toISOString(),
    };
  }

  private async generateUniqueSlug(preferred?: string | null, groom?: string | null, bride?: string | null, currentId?: string) {
    const baseRaw = (preferred || suggestSaveTheDateSlug(groom, bride)).toLowerCase();
    const base = baseRaw
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'our-wedding';

    const checkAvailable = async (candidate: string) => {
      if (!isValidSaveTheDateSlug(candidate)) return false;
      const existing = await this.prisma.saveTheDate.findFirst({
        where: currentId ? { slug: candidate, id: { not: currentId } } : { slug: candidate },
        select: { id: true },
      });
      return !existing;
    };

    if (await checkAvailable(base)) return base;

    for (let i = 0; i < 6; i += 1) {
      const suffix = crypto.randomBytes(2).toString('hex');
      const candidate = `${base.slice(0, 42)}-${suffix}`;
      if (await checkAvailable(candidate)) return candidate;
    }

    return `save-date-${crypto.randomBytes(4).toString('hex')}`;
  }

  async publish(user: AuthUser, id: string, dto: PublishSaveTheDateDto = {}) {
    this.assertEnabled();
    const existing = await this.getOwnedRecordOrThrow(id, user.id);

    const hasCoupleName = Boolean(existing.groomName?.trim() || existing.brideName?.trim());
    if (!hasCoupleName) {
      throw new BadRequestException(
        'Please enter at least the groom or bride name before publishing.',
      );
    }
    if (!existing.weddingDate) {
      throw new BadRequestException(
        'Please select a wedding date before publishing your Save the Date card.',
      );
    }

    const slug = await this.generateUniqueSlug(
      dto.slug || existing.slug,
      existing.groomName,
      existing.brideName,
      existing.id,
    );
    const origin = sanitizePublicOrigin(
      this.config.get<string>('PUBLIC_APP_URL') || this.config.get<string>('APP_URL'),
    );
    const publishedUrl = `${origin}/save-the-date/${slug}`;
    const publishedAt = new Date();

    const snapshot = this.buildPublicSnapshot({
      ...existing,
      slug,
      publishedAt,
    });

    const updated = await this.prisma.saveTheDate.update({
      where: { id: existing.id },
      data: {
        slug,
        publishedUrl,
        publishedAt,
        status: SaveTheDateStatus.PUBLISHED,
        publishedSnapshot: snapshot as unknown as Prisma.InputJsonValue,
      },
      include: { selectedTemplate: true },
    });

    return this.serializeRecord(updated);
  }

  async unpublish(user: AuthUser, id: string) {
    this.assertEnabled();
    const existing = await this.getOwnedRecordOrThrow(id, user.id);
    const updated = await this.prisma.saveTheDate.update({
      where: { id: existing.id },
      data: { status: SaveTheDateStatus.DRAFT },
      include: { selectedTemplate: true },
    });
    return this.serializeRecord(updated);
  }

  async remove(user: AuthUser, id: string) {
    this.assertEnabled();
    const existing = await this.getOwnedRecordOrThrow(id, user.id);
    // Soft delete ONLY the SaveTheDate row — never touches Event or InvitationDesign
    await this.prisma.saveTheDate.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), status: SaveTheDateStatus.ARCHIVED },
    });
    return { deleted: true, id: existing.id };
  }

  async getPublicBySlug(slug: string) {
    this.assertEnabled();
    const normalized = String(slug || '').trim().toLowerCase();
    if (!isValidSaveTheDateSlug(normalized)) {
      throw new NotFoundException('Save the Date card not found');
    }
    const row = await this.prisma.saveTheDate.findFirst({
      where: {
        slug: normalized,
        status: SaveTheDateStatus.PUBLISHED,
        deletedAt: null,
      },
      include: { selectedTemplate: true },
    });
    if (!row) {
      throw new NotFoundException('Save the Date card not found or not published');
    }

    const templateSlug = row.selectedTemplate?.slug || 'floral-romance';
    const snapshot =
      row.publishedSnapshot && typeof row.publishedSnapshot === 'object'
        ? (row.publishedSnapshot as Record<string, unknown>)
        : null;

    if (snapshot) {
      return {
        id: row.id,
        slug: row.slug,
        groomName: (snapshot.groomName as string | null) ?? row.groomName,
        brideName: (snapshot.brideName as string | null) ?? row.brideName,
        introMessage: (snapshot.introMessage as string | null) ?? row.introMessage,
        weddingDate: (snapshot.weddingDate as string | null) ?? row.weddingDate?.toISOString() ?? null,
        weddingTime: (snapshot.weddingTime as string | null) ?? row.weddingTime,
        showTime: typeof snapshot.showTime === 'boolean' ? snapshot.showTime : row.showTime,
        venueName: (snapshot.venueName as string | null) ?? row.venueName,
        venueAddress: (snapshot.venueAddress as string | null) ?? row.venueAddress,
        city: (snapshot.city as string | null) ?? row.city,
        state: (snapshot.state as string | null) ?? row.state,
        pinCode: (snapshot.pinCode as string | null) ?? row.pinCode,
        message: (snapshot.message as string | null) ?? row.message,
        familyNames: (snapshot.familyNames as string | null) ?? row.familyNames,
        contactDetails: (snapshot.contactDetails as string | null) ?? row.contactDetails,
        backgroundMusicUrl:
          (snapshot.backgroundMusicUrl as string | null) ?? row.backgroundMusicUrl,
        selectedTemplateSlug: (snapshot.selectedTemplateSlug as string) || templateSlug,
        selectedTemplateName:
          (snapshot.selectedTemplateName as string) ||
          row.selectedTemplate?.templateName ||
          'Floral Romance',
        customizationConfig: normalizeSaveTheDateCustomization(
          snapshot.customizationConfig ?? row.customizationConfig,
          templateSlug,
        ),
        publishedUrl: row.publishedUrl,
        publishedAt: row.publishedAt?.toISOString() ?? null,
      };
    }

    return {
      ...this.buildPublicSnapshot(row),
      publishedUrl: row.publishedUrl,
      publishedAt: row.publishedAt?.toISOString() ?? null,
    };
  }

  async uploadMedia(user: AuthUser, file: Express.Multer.File) {
    this.assertEnabled();
    return this.mediaService.uploadImage(user, file, undefined, 'save-the-date');
  }
}
