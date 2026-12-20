import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventStatus, Prisma, SaveTheDateStatus } from '@prisma/client';
import {
  DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
  filterAndSortSaveTheDateTemplates,
  getSaveTheDateTemplateBySlug,
  isValidSaveTheDateSlug,
  normalizeCoupleNameOrder,
  normalizeInvitationHostSide,
  normalizeSaveTheDateCustomization,
  normalizeSaveTheDateRsvpConfig,
  resolveEffectiveCoupleNameOrder,
  resolveOrderedCoupleNames,
  SAVE_THE_DATE_CATEGORIES,
  SAVE_THE_DATE_COLLECTIONS,
  SAVE_THE_DATE_COLOR_FAMILIES,
  SAVE_THE_DATE_DESIGN_STYLES,
  SAVE_THE_DATE_TEMPLATES,
  suggestSaveTheDateSlug,
} from '@utsavly/shared';
import * as crypto from 'crypto';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { decryptTokenWithPepper, hashTokenWithPepper, isValidUuid } from '../common/utils/crypto.util';
import { MediaService } from '../media/media.module';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';
import {
  CreateSaveTheDateDto,
  DuplicateSaveTheDateDto,
  MatchSaveTheDateRsvpDto,
  PublishSaveTheDateDto,
  SaveTheDateTemplateQueryDto,
  SubmitSaveTheDateRsvpDto,
  TrackSaveTheDateMetricDto,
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
    @Optional() private readonly subscriptions?: SubscriptionsService,
  ) {}

  private get invitePepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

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
          isPremium: Boolean(tpl.isPremium),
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
          isPremium: Boolean(tpl.isPremium),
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
    isPremium?: boolean;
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
      isPremium: Boolean(row.isPremium ?? meta.isPremium),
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
      select: {
        id: true,
        title: true,
        honoreePrimaryName: true,
        honoreeSecondaryName: true,
        mainEventDate: true,
        startDate: true,
        primaryVenueName: true,
        city: true,
        timezone: true,
        defaultHostSide: true,
        defaultCoupleNameOrder: true,
      },
    });
    if (!event) {
      throw new ForbiddenException('Linked wedding event not found or not owned by you');
    }
    return event;
  }

  private async assertTemplateEntitlement(user: AuthUser, templateIsPremium?: boolean | null) {
    if (!templateIsPremium || !this.subscriptions) return;
    const entitlements = await this.subscriptions.resolveEntitlements(user.id);
    if (!entitlements.limits.allowPremiumThemes) {
      throw new ForbiddenException(
        'This Save the Date template is included with Premium plans. Choose a free template or upgrade your plan.',
      );
    }
  }

  private serializeRecord(
    row: Prisma.SaveTheDateGetPayload<{ include: { selectedTemplate: true } }> & {
      event?: { timezone?: string | null; slug?: string | null; status?: string | null; invitationDesign?: { isPublished?: boolean } | null } | null;
    },
  ) {
    const templateSlug = row.selectedTemplate?.slug || 'floral-romance';
    const hostSide = normalizeInvitationHostSide(row.hostSide) || 'BOTH_FAMILIES';
    const coupleNameOrder = resolveEffectiveCoupleNameOrder({
      hostSide,
      coupleNameOrder: row.coupleNameOrder,
      fallbackOrder: 'BRIDE_FIRST',
    });
    const orderedCoupleNames = resolveOrderedCoupleNames({
      brideName: row.brideName,
      groomName: row.groomName,
      hostSide,
      coupleNameOrder,
    });
    return {
      ...row,
      hostSide,
      coupleNameOrder,
      orderedCoupleNames,
      rsvpEnabled: Boolean(row.rsvpEnabled),
      rsvpConfig: normalizeSaveTheDateRsvpConfig(row.rsvpConfig),
      showFormalInviteLink: Boolean(row.showFormalInviteLink),
      timezone: row.event?.timezone || 'Asia/Kolkata',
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
      include: {
        selectedTemplate: true,
        event: {
          select: {
            id: true,
            slug: true,
            title: true,
            timezone: true,
            status: true,
            invitationDesign: { select: { isPublished: true } },
          },
        },
      },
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
    await this.assertTemplateEntitlement(user, (template as { isPremium?: boolean } | null)?.isPremium);
    const linkedEvent = await this.verifyOptionalEventOwnership(user.id, dto.eventId);
    const customizationConfig = normalizeSaveTheDateCustomization(
      dto.customizationConfig || template?.templateConfig,
      template?.slug,
    );

    const hostSide =
      normalizeInvitationHostSide(dto.hostSide ?? linkedEvent?.defaultHostSide) ||
      'BOTH_FAMILIES';
    const coupleNameOrder = resolveEffectiveCoupleNameOrder({
      hostSide,
      coupleNameOrder: dto.coupleNameOrder ?? linkedEvent?.defaultCoupleNameOrder,
      fallbackOrder: 'BRIDE_FIRST',
    });

    const created = await this.prisma.saveTheDate.create({
      data: {
        userId: user.id,
        eventId: linkedEvent?.id ?? null,
        groomName:
          cleanOptionalString(dto.groomName, 80) ??
          cleanOptionalString(linkedEvent?.honoreePrimaryName, 80) ??
          null,
        brideName:
          cleanOptionalString(dto.brideName, 80) ??
          cleanOptionalString(linkedEvent?.honoreeSecondaryName, 80) ??
          null,
        hostSide,
        coupleNameOrder,
        variantLabel: cleanOptionalString(dto.variantLabel, 80) ?? null,
        introMessage: cleanOptionalString(dto.introMessage, 160) ?? null,
        weddingDate:
          parseWeddingDate(dto.weddingDate) ??
          linkedEvent?.mainEventDate ??
          linkedEvent?.startDate ??
          null,
        weddingTime: cleanOptionalString(dto.weddingTime, 80) ?? null,
        showTime: typeof dto.showTime === 'boolean' ? dto.showTime : true,
        venueName:
          cleanOptionalString(dto.venueName, 140) ??
          cleanOptionalString(linkedEvent?.primaryVenueName, 140) ??
          null,
        venueAddress: cleanOptionalString(dto.venueAddress, 240) ?? null,
        city:
          cleanOptionalString(dto.city, 80) ??
          cleanOptionalString(linkedEvent?.city, 80) ??
          null,
        state: cleanOptionalString(dto.state, 80) ?? null,
        pinCode: cleanOptionalString(dto.pinCode, 16) ?? null,
        message: cleanOptionalString(dto.message, 400) ?? null,
        familyNames: cleanOptionalString(dto.familyNames, 200) ?? null,
        contactDetails: cleanOptionalString(dto.contactDetails, 180) ?? null,
        backgroundMusicUrl: cleanOptionalString(dto.backgroundMusicUrl, 600) ?? null,
        selectedTemplateId: template?.id ?? null,
        customizationConfig: customizationConfig as unknown as Prisma.InputJsonValue,
        rsvpEnabled: Boolean(dto.rsvpEnabled),
        rsvpConfig: normalizeSaveTheDateRsvpConfig(dto.rsvpConfig) as unknown as Prisma.InputJsonValue,
        showFormalInviteLink: Boolean(dto.showFormalInviteLink),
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

    const linkedEventObj =
      dto.eventId !== undefined
        ? await this.verifyOptionalEventOwnership(user.id, dto.eventId)
        : undefined;
    const linkedEventId =
      linkedEventObj !== undefined ? (linkedEventObj?.id ?? null) : existing.eventId;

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

    const nextHostSide =
      dto.hostSide !== undefined
        ? normalizeInvitationHostSide(dto.hostSide) || 'BOTH_FAMILIES'
        : normalizeInvitationHostSide(existing.hostSide) || 'BOTH_FAMILIES';
    const nextOrder = resolveEffectiveCoupleNameOrder({
      hostSide: nextHostSide,
      coupleNameOrder:
        dto.coupleNameOrder !== undefined
          ? normalizeCoupleNameOrder(dto.coupleNameOrder)
          : existing.coupleNameOrder,
      fallbackOrder: 'BRIDE_FIRST',
    });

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
      hostSide: nextHostSide,
      coupleNameOrder: nextOrder,
      variantLabel: cleanOptionalString(dto.variantLabel, 80),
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
      ...(typeof dto.rsvpEnabled === 'boolean' ? { rsvpEnabled: dto.rsvpEnabled } : {}),
      ...(dto.rsvpConfig !== undefined
        ? {
            rsvpConfig: normalizeSaveTheDateRsvpConfig(
              dto.rsvpConfig,
            ) as unknown as Prisma.InputJsonValue,
          }
        : {}),
      ...(typeof dto.showFormalInviteLink === 'boolean'
        ? { showFormalInviteLink: dto.showFormalInviteLink }
        : {}),
      ...(dto.isAutosave ? { autosavedAt: new Date() } : {}),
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

    // Preserve publishedSnapshot untouched during draft saves / autosaves so live cards keep
    // their original appearance until the organizer explicitly runs publish ("Update Published").
    return this.serializeRecord(updated);
  }

  async duplicate(user: AuthUser, id: string, dto: DuplicateSaveTheDateDto = {}) {
    this.assertEnabled();
    const existing = await this.getOwnedRecordOrThrow(id, user.id);
    const nextHostSide =
      normalizeInvitationHostSide(dto.hostSide) ||
      normalizeInvitationHostSide(existing.hostSide) ||
      'BOTH_FAMILIES';
    const nextOrder = resolveEffectiveCoupleNameOrder({
      hostSide: nextHostSide,
      coupleNameOrder: dto.coupleNameOrder ?? existing.coupleNameOrder,
      fallbackOrder: 'BRIDE_FIRST',
    });

    const created = await this.prisma.saveTheDate.create({
      data: {
        userId: user.id,
        eventId: existing.eventId,
        groomName: existing.groomName,
        brideName: existing.brideName,
        hostSide: nextHostSide,
        coupleNameOrder: nextOrder,
        variantLabel:
          cleanOptionalString(dto.variantLabel, 80) ??
          (dto.hostSide === 'BRIDE_FAMILY'
            ? "Bride's Family"
            : dto.hostSide === 'GROOM_FAMILY'
              ? "Groom's Family"
              : existing.variantLabel
                ? `${existing.variantLabel} (Copy)`
                : 'Variant Copy'),
        introMessage: existing.introMessage,
        weddingDate: existing.weddingDate,
        weddingTime: existing.weddingTime,
        showTime: existing.showTime,
        venueName: existing.venueName,
        venueAddress: existing.venueAddress,
        city: existing.city,
        state: existing.state,
        pinCode: existing.pinCode,
        message: existing.message,
        familyNames: existing.familyNames,
        contactDetails: existing.contactDetails,
        backgroundMusicUrl: existing.backgroundMusicUrl,
        selectedTemplateId: existing.selectedTemplateId,
        customizationConfig: existing.customizationConfig as Prisma.InputJsonValue,
        rsvpEnabled: existing.rsvpEnabled,
        rsvpConfig: existing.rsvpConfig as Prisma.InputJsonValue,
        showFormalInviteLink: existing.showFormalInviteLink,
        status: SaveTheDateStatus.DRAFT,
      },
      include: { selectedTemplate: true },
    });
    return this.serializeRecord(created);
  }

  private buildPublicSnapshot(
    row: Prisma.SaveTheDateGetPayload<{ include: { selectedTemplate: true } }>,
  ) {
    const templateSlug = row.selectedTemplate?.slug || 'floral-romance';
    const hostSide = normalizeInvitationHostSide(row.hostSide) || 'BOTH_FAMILIES';
    const coupleNameOrder = resolveEffectiveCoupleNameOrder({
      hostSide,
      coupleNameOrder: row.coupleNameOrder,
      fallbackOrder: 'BRIDE_FIRST',
    });
    const orderedCoupleNames = resolveOrderedCoupleNames({
      brideName: row.brideName,
      groomName: row.groomName,
      hostSide,
      coupleNameOrder,
    });
    return {
      id: row.id,
      slug: row.slug,
      groomName: row.groomName,
      brideName: row.brideName,
      hostSide,
      coupleNameOrder,
      orderedCoupleNames,
      variantLabel: row.variantLabel ?? null,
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
      rsvpEnabled: Boolean(row.rsvpEnabled),
      rsvpConfig: normalizeSaveTheDateRsvpConfig(row.rsvpConfig),
      showFormalInviteLink: Boolean(row.showFormalInviteLink),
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
    await this.assertTemplateEntitlement(
      user,
      (existing.selectedTemplate as { isPremium?: boolean } | null)?.isPremium,
    );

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

  private async resolvePublicHouseholdForStd(
    row: { eventId?: string | null },
    rawToken?: string,
    guestSlug?: string,
  ) {
    if (!this.prisma.guestHousehold?.findFirst) return null;
    if (rawToken?.trim()) {
      const tokenHash = hashTokenWithPepper(rawToken.trim(), this.invitePepper);
      const hh = await this.prisma.guestHousehold.findFirst({
        where: {
          tokenHash,
          deletedAt: null,
          ...(row.eventId ? { eventId: row.eventId } : {}),
        },
        select: {
          id: true,
          eventId: true,
          householdName: true,
          guestGroup: true,
          familySide: true,
          maxAttendees: true,
          inviteSlug: true,
          tokenHash: true,
          tokenRevokedAt: true,
          tokenExpiresAt: true,
        },
      });
      if (!hh || hh.tokenRevokedAt || (hh.tokenExpiresAt && hh.tokenExpiresAt < new Date())) {
        return null;
      }
      return hh;
    }
    if (guestSlug?.trim() && row.eventId) {
      const hh = await this.prisma.guestHousehold.findFirst({
        where: {
          eventId: row.eventId,
          inviteSlug: guestSlug.trim().toLowerCase(),
          deletedAt: null,
          tokenRevokedAt: null,
        },
        select: {
          id: true,
          eventId: true,
          householdName: true,
          guestGroup: true,
          familySide: true,
          maxAttendees: true,
          inviteSlug: true,
          tokenHash: true,
        },
      });
      return hh || null;
    }
    return null;
  }

  async getPublicBySlug(slug: string, rawToken?: string, guestSlug?: string) {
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
      include: {
        selectedTemplate: true,
        event: {
          select: {
            id: true,
            slug: true,
            title: true,
            timezone: true,
            status: true,
            invitationDesign: { select: { isPublished: true } },
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException('Save the Date card not found or not published');
    }

    const household = await this.resolvePublicHouseholdForStd(row, rawToken, guestSlug);
    const existingEarlyRsvp =
      household && this.prisma.saveTheDateRsvp?.findFirst
        ? await this.prisma.saveTheDateRsvp.findFirst({
            where: { saveTheDateId: row.id, householdId: household.id },
          })
        : null;

    const formalPublished = Boolean(
      row.showFormalInviteLink &&
        row.event &&
        row.event.status === EventStatus.PUBLISHED &&
        row.event.invitationDesign?.isPublished,
    );
    const formalInvitationUrl = formalPublished && row.event
      ? rawToken?.trim()
        ? `/invite/${rawToken.trim()}`
        : household?.inviteSlug
          ? `/${row.event.slug}/${household.inviteSlug}`
          : `/${row.event.slug}`
      : null;

    const templateSlug = row.selectedTemplate?.slug || 'floral-romance';
    const snapshot =
      row.publishedSnapshot && typeof row.publishedSnapshot === 'object'
        ? (row.publishedSnapshot as Record<string, unknown>)
        : null;
    const snapHas = (key: string) =>
      Boolean(snapshot && Object.prototype.hasOwnProperty.call(snapshot, key));
    const snapVal = <T>(key: string, fallback: T): T =>
      snapHas(key) ? (snapshot![key] as T) : fallback;

    const resolvedHostSide =
      normalizeInvitationHostSide(snapVal<string | undefined>('hostSide', row.hostSide ?? undefined)) ||
      'BOTH_FAMILIES';
    const resolvedOrder = resolveEffectiveCoupleNameOrder({
      hostSide: resolvedHostSide,
      coupleNameOrder: snapVal<string | undefined>('coupleNameOrder', row.coupleNameOrder ?? undefined),
      fallbackOrder: 'BRIDE_FIRST',
    });
    const groomName = snapVal<string | null>('groomName', row.groomName);
    const brideName = snapVal<string | null>('brideName', row.brideName);
    const orderedCoupleNames = resolveOrderedCoupleNames({
      brideName,
      groomName,
      hostSide: resolvedHostSide,
      coupleNameOrder: resolvedOrder,
    });

    const snapshotTemplateSlug =
      (snapshot?.selectedTemplateSlug as string | undefined) || templateSlug;
    const normalizedConfig = normalizeSaveTheDateCustomization(
      snapshot?.customizationConfig ?? row.customizationConfig,
      snapshotTemplateSlug,
    );
    const publicCustomizationConfig = {
      ...normalizedConfig,
      layout: {
        ...normalizedConfig.layout,
        showSafeGuides: false,
      },
    };
    const rawFamilyNames = snapVal<string | null | undefined>('familyNames', row.familyNames);
    const rawContactDetails = snapVal<string | null | undefined>('contactDetails', row.contactDetails);

    const basePayload = snapshot
      ? {
          id: row.id,
          slug: row.slug,
          groomName,
          brideName,
          hostSide: resolvedHostSide,
          coupleNameOrder: resolvedOrder,
          orderedCoupleNames,
          variantLabel: snapVal<string | null>('variantLabel', row.variantLabel ?? null),
          introMessage: snapVal<string | null>('introMessage', row.introMessage),
          weddingDate: snapVal<string | null>(
            'weddingDate',
            row.weddingDate?.toISOString() ?? null,
          ),
          weddingTime: snapVal<string | null>('weddingTime', row.weddingTime),
          showTime:
            typeof snapshot.showTime === 'boolean' ? snapshot.showTime : row.showTime,
          timezone: row.event?.timezone || 'Asia/Kolkata',
          venueName: snapVal<string | null>('venueName', row.venueName),
          venueAddress: snapVal<string | null>('venueAddress', row.venueAddress),
          city: snapVal<string | null>('city', row.city),
          state: snapVal<string | null>('state', row.state),
          pinCode: snapVal<string | null>('pinCode', row.pinCode),
          message: snapVal<string | null>('message', row.message),
          familyNames: publicCustomizationConfig.visibility.showFamilyNames
            ? rawFamilyNames ?? null
            : null,
          contactDetails: publicCustomizationConfig.visibility.showContactDetails
            ? rawContactDetails ?? null
            : null,
          backgroundMusicUrl: snapVal<string | null>(
            'backgroundMusicUrl',
            row.backgroundMusicUrl,
          ),
          rsvpEnabled: Boolean(row.rsvpEnabled),
          rsvpConfig: normalizeSaveTheDateRsvpConfig(row.rsvpConfig),
          showFormalInviteLink: Boolean(row.showFormalInviteLink),
          formalInvitation: formalInvitationUrl
            ? { available: true, url: formalInvitationUrl, title: row.event?.title || 'Wedding Invitation' }
            : null,
          selectedTemplateSlug: snapshotTemplateSlug,
          selectedTemplateName:
            (snapshot.selectedTemplateName as string) ||
            row.selectedTemplate?.templateName ||
            'Floral Romance',
          customizationConfig: publicCustomizationConfig,
          publishedUrl: row.publishedUrl,
          publishedAt: row.publishedAt?.toISOString() ?? null,
        }
      : {
          ...this.buildPublicSnapshot(row),
          familyNames: publicCustomizationConfig.visibility.showFamilyNames
            ? row.familyNames
            : null,
          contactDetails: publicCustomizationConfig.visibility.showContactDetails
            ? row.contactDetails
            : null,
          customizationConfig: publicCustomizationConfig,
          timezone: row.event?.timezone || 'Asia/Kolkata',
          rsvpEnabled: Boolean(row.rsvpEnabled),
          rsvpConfig: normalizeSaveTheDateRsvpConfig(row.rsvpConfig),
          showFormalInviteLink: Boolean(row.showFormalInviteLink),
          formalInvitation: formalInvitationUrl
            ? { available: true, url: formalInvitationUrl, title: row.event?.title || 'Wedding Invitation' }
            : null,
          publishedUrl: row.publishedUrl,
          publishedAt: row.publishedAt?.toISOString() ?? null,
        };

    return {
      ...basePayload,
      household: household
        ? {
            id: household.id,
            householdName: household.householdName,
            guestGroup: household.guestGroup,
            familySide: household.familySide,
            inviteSlug: household.inviteSlug,
          }
        : null,
      earlyRsvp: existingEarlyRsvp
        ? {
            id: existingEarlyRsvp.id,
            responseStatus: existingEarlyRsvp.responseStatus,
            adultsCount: existingEarlyRsvp.adultsCount,
            childrenCount: existingEarlyRsvp.childrenCount,
            expectedArrivalDate: existingEarlyRsvp.expectedArrivalDate?.toISOString() ?? null,
            guestMessage: existingEarlyRsvp.guestMessage,
            customAnswers: existingEarlyRsvp.customAnswers,
            rsvpStage: 'SAVE_THE_DATE',
            respondedAt: existingEarlyRsvp.respondedAt.toISOString(),
          }
        : null,
    };
  }

  async trackPublicMetric(slug: string, dto: TrackSaveTheDateMetricDto) {
    this.assertEnabled();
    const normalized = String(slug || '').trim().toLowerCase();
    if (!isValidSaveTheDateSlug(normalized)) {
      throw new NotFoundException('Save the Date card not found');
    }
    const row = await this.prisma.saveTheDate.findFirst({
      where: { slug: normalized, status: SaveTheDateStatus.PUBLISHED, deletedAt: null },
      select: { id: true },
    });
    if (!row) {
      throw new NotFoundException('Save the Date card not found');
    }
    await this.prisma.saveTheDate.update({
      where: { id: row.id },
      data: dto.kind === 'share' ? { shareCount: { increment: 1 } } : { viewCount: { increment: 1 } },
    });
    return { tracked: true, kind: dto.kind };
  }

  async submitPublicRsvp(slug: string, dto: SubmitSaveTheDateRsvpDto) {
    this.assertEnabled();
    const normalized = String(slug || '').trim().toLowerCase();
    if (!isValidSaveTheDateSlug(normalized)) {
      throw new NotFoundException('Save the Date card not found');
    }
    const row = await this.prisma.saveTheDate.findFirst({
      where: { slug: normalized, status: SaveTheDateStatus.PUBLISHED, deletedAt: null },
      select: { id: true, eventId: true, rsvpEnabled: true, rsvpConfig: true },
    });
    if (!row) {
      throw new NotFoundException('Save the Date card not found');
    }
    if (!row.rsvpEnabled) {
      throw new BadRequestException('Early RSVP is not enabled on this Save the Date card.');
    }

    const rsvpConfig = normalizeSaveTheDateRsvpConfig(row.rsvpConfig);
    if (rsvpConfig.hideDeclineOption && dto.responseStatus === 'UNABLE_TO_ATTEND') {
      throw new BadRequestException('Decline option is disabled by the host.');
    }

    const household = await this.resolvePublicHouseholdForStd(row, dto.token, dto.guestSlug);
    if (!household && !rsvpConfig.allowPublicSubmissions) {
      throw new BadRequestException(
        'Early RSVP requires your personal household invitation link.',
      );
    }
    if (!household && !dto.respondentName?.trim()) {
      throw new BadRequestException('Please enter your name to submit your RSVP.');
    }

    const isUnable = dto.responseStatus === 'UNABLE_TO_ATTEND';

    let arrivalDate: Date | null = null;
    if (!isUnable && dto.expectedArrivalDate?.trim()) {
      const parsed = new Date(dto.expectedArrivalDate.trim());
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('Invalid expected arrival date');
      }
      arrivalDate = parsed;
    }

    const adultsCount = isUnable
      ? 0
      : rsvpConfig.mode === 'QUICK'
        ? 1
        : dto.adultsCount ?? 1;
    const childrenCount =
      rsvpConfig.mode === 'QUICK' || isUnable
        ? 0
        : dto.childrenCount ?? 0;
    const effectiveCustomAnswers = isUnable ? [] : dto.customAnswers || [];

    let saved;
    if (household) {
      saved = await this.prisma.saveTheDateRsvp.upsert({
        where: {
          saveTheDateId_householdId: {
            saveTheDateId: row.id,
            householdId: household.id,
          },
        },
        create: {
          saveTheDateId: row.id,
          eventId: row.eventId ?? household.eventId,
          householdId: household.id,
          tokenHash: household.tokenHash ?? null,
          respondentName: household.householdName,
          responseStatus: dto.responseStatus,
          adultsCount,
          childrenCount,
          expectedArrivalDate: arrivalDate,
          guestMessage: cleanOptionalString(dto.guestMessage, 500) ?? null,
          customAnswers: effectiveCustomAnswers as unknown as Prisma.InputJsonValue,
          rsvpStage: 'SAVE_THE_DATE',
          matchedStatus: 'LINKED',
          submittedByGuest: true,
        },
        update: {
          responseStatus: dto.responseStatus,
          adultsCount,
          childrenCount,
          expectedArrivalDate: arrivalDate,
          guestMessage: cleanOptionalString(dto.guestMessage, 500) ?? null,
          customAnswers: effectiveCustomAnswers as unknown as Prisma.InputJsonValue,
          respondedAt: new Date(),
        },
      });
    } else {
      saved = await this.prisma.saveTheDateRsvp.create({
        data: {
          saveTheDateId: row.id,
          eventId: row.eventId ?? null,
          householdId: null,
          respondentName: cleanOptionalString(dto.respondentName, 120) ?? 'Guest',
          respondentPhone: cleanOptionalString(dto.respondentPhone, 40) ?? null,
          respondentEmail: cleanOptionalString(dto.respondentEmail, 120)?.toLowerCase() ?? null,
          responseStatus: dto.responseStatus,
          adultsCount,
          childrenCount,
          expectedArrivalDate: arrivalDate,
          guestMessage: cleanOptionalString(dto.guestMessage, 500) ?? null,
          customAnswers: effectiveCustomAnswers as unknown as Prisma.InputJsonValue,
          rsvpStage: 'SAVE_THE_DATE',
          matchedStatus: 'PENDING_REVIEW',
          submittedByGuest: true,
        },
      });
    }

    const confirmationMessage =
      dto.responseStatus === 'UNABLE_TO_ATTEND'
        ? rsvpConfig.confirmDeclineMessage
        : dto.responseStatus === 'TENTATIVE'
          ? rsvpConfig.confirmTentativeMessage
          : rsvpConfig.confirmAttendingMessage;

    return {
      id: saved.id,
      rsvpStage: 'SAVE_THE_DATE',
      matchedStatus: saved.matchedStatus,
      responseStatus: saved.responseStatus,
      adultsCount: saved.adultsCount,
      childrenCount: saved.childrenCount,
      expectedArrivalDate: saved.expectedArrivalDate?.toISOString() ?? null,
      guestMessage: saved.guestMessage,
      customAnswers: saved.customAnswers,
      respondedAt: saved.respondedAt.toISOString(),
      confirmationMessage,
    };
  }

  async getShareHouseholds(user: AuthUser, id: string) {
    this.assertEnabled();
    const row = await this.getOwnedRecordOrThrow(id, user.id);
    if (!row.eventId) {
      return {
        cardId: row.id,
        eventId: null,
        isPublished: row.status === SaveTheDateStatus.PUBLISHED,
        slug: row.slug,
        households: [],
      };
    }

    const origin = sanitizePublicOrigin(
      this.config.get<string>('PUBLIC_APP_URL') || this.config.get<string>('APP_URL'),
    );
    const ordered = resolveOrderedCoupleNames({
      brideName: row.brideName,
      groomName: row.groomName,
      hostSide: row.hostSide,
      coupleNameOrder: row.coupleNameOrder,
    });
    const coupleLabel = row.groomName || row.brideName ? ordered.combined : 'our Wedding';

    const households = await this.prisma.guestHousehold.findMany({
      where: { eventId: row.eventId, deletedAt: null },
      include: {
        members: { select: { id: true, fullName: true, isChild: true }, orderBy: { createdAt: 'asc' } },
        saveTheDateRsvps: {
          where: { saveTheDateId: row.id },
          select: {
            id: true,
            responseStatus: true,
            adultsCount: true,
            childrenCount: true,
            guestMessage: true,
            respondedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      cardId: row.id,
      eventId: row.eventId,
      isPublished: row.status === SaveTheDateStatus.PUBLISHED,
      slug: row.slug,
      households: households.map((h) => {
        const rawToken = h.encryptedToken
          ? decryptTokenWithPepper(h.encryptedToken, this.invitePepper)
          : null;
        const shareUrl =
          row.status === SaveTheDateStatus.PUBLISHED && row.slug
            ? rawToken
              ? `${origin}/save-the-date/${row.slug}?t=${encodeURIComponent(rawToken)}`
              : h.inviteSlug
                ? `${origin}/save-the-date/${row.slug}?invite=${encodeURIComponent(h.inviteSlug)}`
                : `${origin}/save-the-date/${row.slug}`
            : null;
        const whatsappMessage = shareUrl
          ? `Warm greetings ${h.householdName}!\n\nPlease Save the Date for the wedding of ${coupleLabel}.\n\nView your personal Save the Date card: ${shareUrl}`
          : null;
        const cleanedPhone = h.phone ? h.phone.replace(/[^0-9]/g, '') : '';
        const whatsappUrl = whatsappMessage
          ? cleanedPhone
            ? `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(whatsappMessage)}`
            : `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`
          : null;

        const rsvpRow = h.saveTheDateRsvps[0] ?? null;
        return {
          id: h.id,
          householdName: h.householdName,
          primaryContactName: h.primaryContactName,
          phone: h.phone,
          email: h.email,
          familySide: h.familySide,
          guestGroup: h.guestGroup,
          maxAttendees: h.maxAttendees,
          membersCount: h.members.length,
          members: h.members,
          shareUrl,
          whatsappMessage,
          whatsappUrl,
          earlyRsvp: rsvpRow
            ? {
                id: rsvpRow.id,
                responseStatus: rsvpRow.responseStatus,
                adultsCount: rsvpRow.adultsCount,
                childrenCount: rsvpRow.childrenCount,
                guestMessage: rsvpRow.guestMessage,
                respondedAt: rsvpRow.respondedAt.toISOString(),
              }
            : null,
        };
      }),
    };
  }

  async getAnalyticsAndRsvps(
    user: AuthUser,
    id: string,
    filters?: { familySide?: string; guestGroup?: string; responseStatus?: string; search?: string },
  ) {
    this.assertEnabled();
    const row = await this.getOwnedRecordOrThrow(id, user.id);

    const rsvpRows = await this.prisma.saveTheDateRsvp.findMany({
      where: { saveTheDateId: row.id },
      include: {
        household: {
          select: {
            id: true,
            householdName: true,
            familySide: true,
            guestGroup: true,
            maxAttendees: true,
          },
        },
      },
      orderBy: [{ respondedAt: 'desc' }],
    });

    const households = row.eventId
      ? await this.prisma.guestHousehold.findMany({
          where: { eventId: row.eventId, deletedAt: null },
          include: {
            rsvp: {
              select: {
                status: true,
                adultsCount: true,
                childrenCount: true,
                respondedAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];

    const activeResponses = rsvpRows.filter((r) => r.matchedStatus !== 'DISMISSED');
    const planning = activeResponses.filter((r) => r.responseStatus === 'PLANNING_TO_ATTEND');
    const tentative = activeResponses.filter((r) => r.responseStatus === 'TENTATIVE');
    const unable = activeResponses.filter((r) => r.responseStatus === 'UNABLE_TO_ATTEND');
    const expectedAdults = activeResponses
      .filter((r) => r.responseStatus !== 'UNABLE_TO_ATTEND')
      .reduce((sum, r) => sum + (r.adultsCount || 0), 0);
    const expectedChildren = activeResponses
      .filter((r) => r.responseStatus !== 'UNABLE_TO_ATTEND')
      .reduce((sum, r) => sum + (r.childrenCount || 0), 0);

    const linkedHouseholdIds = new Set(
      activeResponses.map((r) => r.householdId).filter((v): v is string => Boolean(v)),
    );
    const invitedHouseholds = households.length;
    const awaitingHouseholds = households.filter((h) => !linkedHouseholdIds.has(h.id)).length;
    const responseRate =
      invitedHouseholds > 0
        ? Math.round((linkedHouseholdIds.size / invitedHouseholds) * 100)
        : 0;

    // Separate FINAL_INVITATION authoritative figures (never double-counted with early RSVP)
    const finalConfirmedHouseholds = households.filter(
      (h) => h.rsvp && h.rsvp.status === 'ACCEPTED',
    );
    const finalConfirmedAttendees = finalConfirmedHouseholds.reduce(
      (sum, h) => sum + (h.rsvp?.adultsCount || 0) + (h.rsvp?.childrenCount || 0),
      0,
    );

    const q = (filters?.search || '').trim().toLowerCase();
    const filteredResponses = activeResponses.filter((r) => {
      const side = (r.household?.familySide || '').toLowerCase();
      const group = (r.household?.guestGroup || '').toLowerCase();
      if (filters?.familySide && side !== filters.familySide.toLowerCase()) return false;
      if (filters?.guestGroup && group !== filters.guestGroup.toLowerCase()) return false;
      if (filters?.responseStatus && r.responseStatus !== filters.responseStatus) return false;
      if (q) {
        const hay = `${r.household?.householdName || ''} ${r.respondentName || ''} ${r.respondentEmail || ''} ${r.guestMessage || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      cardId: row.id,
      title: `${row.brideName || ''} & ${row.groomName || ''}`.trim(),
      variantLabel: row.variantLabel,
      hostSide: row.hostSide,
      metrics: {
        viewCount: row.viewCount,
        shareCount: row.shareCount,
        invitedHouseholds,
        totalEarlyResponses: activeResponses.length,
        planningCount: planning.length,
        tentativeCount: tentative.length,
        unableCount: unable.length,
        awaitingCount: awaitingHouseholds,
        expectedAdults,
        expectedChildren,
        totalExpectedAttendance: expectedAdults + expectedChildren,
        responseRate,
        pendingReviewCount: activeResponses.filter((r) => r.matchedStatus === 'PENDING_REVIEW')
          .length,
        finalStage: {
          confirmedHouseholds: finalConfirmedHouseholds.length,
          confirmedAttendees: finalConfirmedAttendees,
        },
      },
      responses: filteredResponses.map((r) => {
        const unable = r.responseStatus === 'UNABLE_TO_ATTEND';
        return {
          id: r.id,
          householdId: r.householdId,
          householdName: r.household?.householdName || null,
          familySide: r.household?.familySide || null,
          guestGroup: r.household?.guestGroup || null,
          respondentName: r.respondentName,
          respondentPhone: r.respondentPhone,
          respondentEmail: r.respondentEmail,
          responseStatus: r.responseStatus,
          adultsCount: unable ? 0 : r.adultsCount,
          childrenCount: unable ? 0 : r.childrenCount,
          expectedArrivalDate: unable ? null : r.expectedArrivalDate?.toISOString() ?? null,
          guestMessage: r.guestMessage,
          customAnswers: unable ? [] : r.customAnswers,
          rsvpStage: 'SAVE_THE_DATE',
          matchedStatus: r.matchedStatus,
          respondedAt: r.respondedAt.toISOString(),
        };
      }),
      households: households.map((h) => ({
        id: h.id,
        householdName: h.householdName,
        familySide: h.familySide,
        guestGroup: h.guestGroup,
        finalStatus: h.rsvp?.status || 'PENDING',
      })),
    };
  }

  async matchOrDismissPublicRsvp(
    user: AuthUser,
    id: string,
    rsvpId: string,
    dto: MatchSaveTheDateRsvpDto,
  ) {
    this.assertEnabled();
    const row = await this.getOwnedRecordOrThrow(id, user.id);
    if (!isValidUuid(rsvpId)) {
      throw new BadRequestException('Invalid RSVP ID');
    }
    const existing = await this.prisma.saveTheDateRsvp.findFirst({
      where: { id: rsvpId, saveTheDateId: row.id },
    });
    if (!existing) {
      throw new NotFoundException('Save the Date RSVP response not found');
    }

    if (dto.action === 'DISMISSED') {
      return this.prisma.saveTheDateRsvp.update({
        where: { id: existing.id },
        data: { matchedStatus: 'DISMISSED' },
      });
    }

    if (!dto.householdId || !isValidUuid(dto.householdId)) {
      throw new BadRequestException('Valid householdId is required to merge response.');
    }
    if (!row.eventId) {
      throw new BadRequestException('Link this Save the Date card to an event first to merge households.');
    }
    const household = await this.prisma.guestHousehold.findFirst({
      where: { id: dto.householdId, eventId: row.eventId, deletedAt: null },
      select: { id: true, tokenHash: true, householdName: true },
    });
    if (!household) {
      throw new NotFoundException('Target household not found in this event');
    }

    // Merge cleanly without leaving duplicate (saveTheDateId, householdId) rows
    const alreadyForHousehold = await this.prisma.saveTheDateRsvp.findUnique({
      where: { saveTheDateId_householdId: { saveTheDateId: row.id, householdId: household.id } },
    });
    if (alreadyForHousehold && alreadyForHousehold.id !== existing.id) {
      await this.prisma.saveTheDateRsvp.update({
        where: { id: alreadyForHousehold.id },
        data: {
          responseStatus: existing.responseStatus,
          adultsCount: existing.adultsCount,
          childrenCount: existing.childrenCount,
          expectedArrivalDate: existing.expectedArrivalDate,
          guestMessage: existing.guestMessage || alreadyForHousehold.guestMessage,
          customAnswers: (existing.responseStatus === 'UNABLE_TO_ATTEND'
            ? []
            : existing.customAnswers) as unknown as Prisma.InputJsonValue,
          matchedStatus: 'MERGED',
          respondedAt: existing.respondedAt,
        },
      });
      await this.prisma.saveTheDateRsvp.delete({ where: { id: existing.id } });
      return { merged: true, id: alreadyForHousehold.id, householdId: household.id };
    }

    return this.prisma.saveTheDateRsvp.update({
      where: { id: existing.id },
      data: {
        householdId: household.id,
        eventId: row.eventId,
        tokenHash: household.tokenHash ?? null,
        matchedStatus: 'MERGED',
      },
    });
  }

  async exportAnalyticsCsv(
    user: AuthUser,
    id: string,
    filters?: {
      familySide?: string;
      guestGroup?: string;
      responseStatus?: string;
      search?: string;
    },
  ): Promise<string> {
    const data = await this.getAnalyticsAndRsvps(user, id, filters);
    const escapeCell = (val: unknown) => {
      let s = val === null || val === undefined ? '' : String(val);
      if (/^[=+\-@\t\r]/.test(s)) {
        s = `'${s}`;
      }
      return `"${s.replace(/"/g, '""')}"`;
    };
    const headers = [
      'Response ID',
      'Guest / Household',
      'Side',
      'Guest Group',
      'Early RSVP Status',
      'Adults',
      'Children',
      'Expected Total',
      'Expected Arrival',
      'Match Status',
      'Email',
      'Phone',
      'Message',
      'Responded At',
      'Stage',
    ];
    const lines = [headers.map(escapeCell).join(',')];
    for (const r of data.responses) {
      lines.push(
        [
          r.id,
          r.householdName || r.respondentName || 'Guest',
          r.familySide || '',
          r.guestGroup || '',
          r.responseStatus,
          r.adultsCount,
          r.childrenCount,
          (r.adultsCount || 0) + (r.childrenCount || 0),
          r.expectedArrivalDate ? r.expectedArrivalDate.slice(0, 10) : '',
          r.matchedStatus,
          r.respondentEmail || '',
          r.respondentPhone || '',
          r.guestMessage || '',
          r.respondedAt,
          'SAVE_THE_DATE',
        ]
          .map(escapeCell)
          .join(','),
      );
    }
    return lines.join('\r\n');
  }

  async uploadMedia(user: AuthUser, file: Express.Multer.File) {
    this.assertEnabled();
    return this.mediaService.uploadImage(user, file, undefined, 'save-the-date');
  }
}
