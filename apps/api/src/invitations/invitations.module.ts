import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  GoneException,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import * as dns from 'node:dns/promises';
import * as net from 'node:net';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { EventStatus, GiftIntentType, InvitationStatus, Prisma } from '@prisma/client';
import {
  CollaboratorPermission,
  COUPLE_NAME_ORDERS,
  CoverAspectPreset,
  CoverFitMode,
  CoverImageLayout,
  DEFAULT_BACKGROUND_MUSIC_CONFIG,
  getActiveMusicLibraryTracks,
  getEffectiveGuestConfig,
  getRamMandirThemeFonts,
  getRamMandirThemePalette,
  getStandardThemeFonts,
  getStandardThemePalette,
  INVITATION_HOST_SIDES,
  MUSIC_LIBRARY_CATEGORIES,
  normalizeBackgroundMusicConfig,
  normalizeCardBackgroundConfig,
  normalizeCinematicHeroConfig,
  normalizeCoupleNameOrder,
  normalizeCoverImageSettings,
  normalizeEnvelopeDesignConfig,
  normalizeGuestExperienceConfig,
  normalizeHinduWeddingCardConfig,
  normalizeInvitationHostSide,
  normalizeTemplateCustomConfig,
  RAM_MANDIR_THEME_META,
  resolveEffectiveCoupleNameOrder,
  resolveOrderedCoupleNames,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  validateExternalAudioUrlFormat,
} from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { hashTokenWithPepper, isValidUuid } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

class CoverImageSettingsDto {
  @IsString()
  @MaxLength(500)
  @IsOptional()
  originalImageUrl?: string | null;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  focalX?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  focalY?: number;

  @IsNumber()
  @Min(1)
  @Max(3)
  @IsOptional()
  zoom?: number;

  @IsNumber()
  @Min(0)
  @Max(360)
  @IsOptional()
  rotation?: number;

  @IsIn(['fill', 'fit'])
  @IsOptional()
  fitMode?: CoverFitMode;

  @IsIn(['full-hero', 'portrait-hero', 'framed', 'background'])
  @IsOptional()
  layout?: CoverImageLayout;

  @IsIn(['auto', 'landscape', 'portrait', 'square'])
  @IsOptional()
  aspectPreset?: CoverAspectPreset;

  @IsInt()
  @Min(1)
  @Max(20000)
  @IsOptional()
  naturalWidth?: number | null;

  @IsInt()
  @Min(1)
  @Max(20000)
  @IsOptional()
  naturalHeight?: number | null;

  @IsBoolean()
  @IsOptional()
  autoDetectedFocal?: boolean;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  detectedFaceCount?: number;
}

function assertPersistentImageUrl(url?: string | null, fieldName = 'coverImageUrl') {
  if (!url) return;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    throw new BadRequestException(
      `${fieldName} cannot store temporary browser object or inline data URLs`,
    );
  }
}

function assertPersistentUrlsDeep(value: unknown, pathLabel = 'templateConfig') {
  if (typeof value === 'string') {
    assertPersistentImageUrl(value, pathLabel);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertPersistentUrlsDeep(item, `${pathLabel}[${idx}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      assertPersistentUrlsDeep(v, `${pathLabel}.${k}`);
    }
  }
}

class UpdateInvitationDesignDto {
  @IsUUID()
  @IsOptional()
  themeId?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  headline?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional()
  subheadline?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(2500)
  @IsOptional()
  invitationMessage?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  coupleOrHostNames?: string;

  @IsString()
  @MaxLength(400)
  @IsOptional()
  familyBlessings?: string;

  @IsObject()
  @IsOptional()
  customPalette?: Record<string, string>;

  @IsObject()
  @IsOptional()
  customFonts?: Record<string, string>;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  coverImageUrl?: string | null;

  @ValidateNested()
  @Type(() => CoverImageSettingsDto)
  @IsOptional()
  coverImageSettings?: CoverImageSettingsDto | null;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  galleryImageUrls?: string[];

  @IsObject()
  @IsOptional()
  visibleSections?: Record<string, boolean>;

  @IsObject()
  @IsOptional()
  guestExperienceConfig?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  templateConfig?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  cardBackground?: Record<string, unknown> | null;

  @IsObject()
  @IsOptional()
  envelopeConfig?: Record<string, unknown> | null;

  @IsObject()
  @IsOptional()
  cardConfig?: Record<string, unknown> | null;

  @IsObject()
  @IsOptional()
  heroConfig?: Record<string, unknown> | null;

  @IsObject()
  @IsOptional()
  backgroundMusic?: Record<string, unknown> | null;

  @IsIn([...INVITATION_HOST_SIDES])
  @IsOptional()
  hostSide?: string | null;

  @IsIn([...COUPLE_NAME_ORDERS])
  @IsOptional()
  coupleNameOrder?: string | null;
}

class UpsertInvitationVariantDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  label!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(48)
  @IsOptional()
  variantKey?: string;

  @IsIn([...INVITATION_HOST_SIDES])
  @IsOptional()
  hostSide?: string;

  @IsIn([...COUPLE_NAME_ORDERS])
  @IsOptional()
  coupleNameOrder?: string;

  @IsObject()
  @IsOptional()
  overrides?: Record<string, unknown>;

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

class ValidateMusicUrlDto {
  @IsString()
  @MinLength(8)
  @MaxLength(600)
  url!: string;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  const low = ip.toLowerCase();
  return low === '::1' || low === '::' || low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80:');
}

@Injectable()
export class InvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private get pepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

  async getDesign(eventId: string) {
    const design = await this.prisma.invitationDesign.findUnique({
      where: { eventId },
      include: {
        theme: true,
        event: {
          include: {
            functions: {
              where: { deletedAt: null },
              orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
            },
            venues: { where: { deletedAt: null } },
            announcements: {
              where: { deletedAt: null, isPublished: true },
              orderBy: { publishedAt: 'desc' },
            },
            giftItems: {
              where: { deletedAt: null, isVisible: true },
              orderBy: { sortOrder: 'asc' },
            },
            invitationVariants: {
              where: { isActive: true },
              orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
            },
          },
        },
      },
    });
    if (!design) throw new NotFoundException('Invitation design not found');
    const isEmeraldStandard = design.theme?.slug === STANDARD_THEME_SLUG;
    const fallbackPalette = isEmeraldStandard ? getStandardThemePalette() : getRamMandirThemePalette();
    const fallbackFonts = isEmeraldStandard ? getStandardThemeFonts() : getRamMandirThemeFonts();
    const draftObj =
      design.draftPayload && typeof design.draftPayload === 'object'
        ? (design.draftPayload as Record<string, unknown>)
        : {};
    const eventMeta =
      design.event.metadata && typeof design.event.metadata === 'object'
        ? (design.event.metadata as Record<string, unknown>)
        : {};
    const venueAddress =
      typeof eventMeta.venueAddress === 'string' && eventMeta.venueAddress.trim()
        ? eventMeta.venueAddress
        : design.event.venues?.[0]?.addressLine || null;
    const mainWeddingTime =
      typeof eventMeta.mainWeddingTime === 'string' && eventMeta.mainWeddingTime.trim()
        ? eventMeta.mainWeddingTime
        : null;
    const designerSeed = {
      eventType: design.event.eventType,
      title: design.event.title,
      hostNames: design.event.hostNames,
      honoreePrimaryName: design.event.honoreePrimaryName,
      honoreeSecondaryName: design.event.honoreeSecondaryName,
      familyNames: design.event.familyNames,
      mainEventDate: (design.event.mainEventDate || design.event.startDate)?.toISOString?.() || null,
      primaryVenueName: design.event.primaryVenueName,
      city: design.event.city,
      directionsUrl: design.event.directionsUrl,
      guestContactPhone: design.event.guestContactPhone,
      venueAddress,
      mainWeddingTime,
      functions: (design.event.functions || []).map((f) => ({ id: f.id, title: f.title })),
    };
    const envelopeConfig = normalizeEnvelopeDesignConfig(
      (draftObj.hinduWeddingEnvelope as Record<string, unknown> | undefined) || null,
      designerSeed,
    );
    const cardConfig = normalizeHinduWeddingCardConfig(
      (draftObj.hinduWeddingCard as Record<string, unknown> | undefined) || null,
      designerSeed,
    );
    const heroConfig = normalizeCinematicHeroConfig(
      (draftObj.cinematicHero as Record<string, unknown> | undefined) || null,
      designerSeed,
    );
    const backgroundMusic = normalizeBackgroundMusicConfig(
      (draftObj.backgroundMusic as Record<string, unknown> | undefined) || null,
    );
    return {
      ...design,
      customPalette: isEmeraldStandard
        ? fallbackPalette
        : (design.customPalette as Record<string, string>) || fallbackPalette,
      customFonts: isEmeraldStandard
        ? fallbackFonts
        : (design.customFonts as Record<string, string>) || fallbackFonts,
      envelopeConfig,
      cardConfig,
      heroConfig,
      backgroundMusic,
      event: {
        ...design.event,
        venueAddress,
        mainWeddingTime,
      },
      theme: design.theme || {
        id: design.themeId,
        slug: STANDARD_THEME_SLUG,
        name: STANDARD_THEME_NAME,
        defaultPalette: fallbackPalette,
        defaultFonts: fallbackFonts,
      },
    };
  }

  async updateDesign(eventId: string, user: AuthUser, dto: UpdateInvitationDesignDto) {
    const existing = await this.prisma.invitationDesign.findUnique({
      where: { eventId },
      include: { theme: true, event: { select: { eventType: true, guestExperienceConfig: true } } },
    });
    if (!existing) throw new NotFoundException('Invitation design not found');

    const activeAllowedSlugs = [RAM_MANDIR_THEME_META.slug, STANDARD_THEME_SLUG];
    const requestedTheme = dto.themeId
      ? await this.prisma.invitationTheme.findFirst({
          where: { id: dto.themeId, isActive: true, slug: { in: activeAllowedSlugs } },
        })
      : null;
    const resolvedTheme = requestedTheme || existing.theme;
    const resolvedThemeId = resolvedTheme?.id || existing.themeId;
    const resolvedThemeSlug = resolvedTheme?.slug || STANDARD_THEME_SLUG;
    const isEmeraldStandard = resolvedThemeSlug === STANDARD_THEME_SLUG;
    const themeSwitched = Boolean(requestedTheme && requestedTheme.id !== existing.themeId);

    const nextPalette = isEmeraldStandard
      ? getStandardThemePalette()
      : dto.customPalette
        ? dto.customPalette
        : themeSwitched
          ? getRamMandirThemePalette()
          : (existing.customPalette as Record<string, string>) || getRamMandirThemePalette();
    const nextFonts = isEmeraldStandard
      ? getStandardThemeFonts()
      : dto.customFonts
        ? dto.customFonts
        : themeSwitched
          ? getRamMandirThemeFonts()
          : (existing.customFonts as Record<string, string>) || getRamMandirThemeFonts();

    assertPersistentImageUrl(dto.coverImageUrl, 'coverImageUrl');
    assertPersistentImageUrl(
      dto.coverImageSettings?.originalImageUrl,
      'coverImageSettings.originalImageUrl',
    );

    const nextCoverImageUrl =
      dto.coverImageUrl !== undefined ? dto.coverImageUrl?.trim() || null : existing.coverImageUrl;

    const normalizedCoverSettings =
      dto.coverImageSettings === null || nextCoverImageUrl === null
        ? null
        : dto.coverImageSettings !== undefined
          ? normalizeCoverImageSettings(dto.coverImageSettings, nextCoverImageUrl)
          : undefined;

    const nextGuestConfig = dto.guestExperienceConfig
      ? normalizeGuestExperienceConfig(dto.guestExperienceConfig, existing.event.eventType)
      : undefined;

    if (dto.templateConfig !== undefined) {
      assertPersistentUrlsDeep(dto.templateConfig, 'templateConfig');
    }
    if (dto.cardBackground !== undefined && dto.cardBackground !== null) {
      assertPersistentUrlsDeep(dto.cardBackground, 'cardBackground');
    }
    if (dto.envelopeConfig !== undefined && dto.envelopeConfig !== null) {
      assertPersistentUrlsDeep(dto.envelopeConfig, 'envelopeConfig');
    }
    if (dto.cardConfig !== undefined && dto.cardConfig !== null) {
      assertPersistentUrlsDeep(dto.cardConfig, 'cardConfig');
    }
    if (dto.heroConfig !== undefined && dto.heroConfig !== null) {
      assertPersistentUrlsDeep(dto.heroConfig, 'heroConfig');
    }
    if (dto.backgroundMusic !== undefined && dto.backgroundMusic !== null) {
      assertPersistentUrlsDeep(dto.backgroundMusic, 'backgroundMusic');
      const rawMusic = dto.backgroundMusic as Record<string, unknown>;
      if (rawMusic.musicSource === 'external' && typeof rawMusic.musicUrl === 'string' && rawMusic.musicUrl.trim()) {
        const extCheck = validateExternalAudioUrlFormat(rawMusic.musicUrl);
        if (!extCheck.valid) {
          throw new BadRequestException(extCheck.error || 'Invalid external audio URL');
        }
      }
    }
    const nextTemplateConfig =
      dto.templateConfig !== undefined
        ? normalizeTemplateCustomConfig(dto.templateConfig)
        : undefined;
    const nextCardBackground =
      dto.cardBackground !== undefined
        ? dto.cardBackground === null
          ? null
          : normalizeCardBackgroundConfig(dto.cardBackground)
        : undefined;
    const nextEnvelopeConfig =
      dto.envelopeConfig !== undefined
        ? dto.envelopeConfig === null
          ? null
          : normalizeEnvelopeDesignConfig(dto.envelopeConfig)
        : undefined;
    const nextCardConfig =
      dto.cardConfig !== undefined
        ? dto.cardConfig === null
          ? null
          : normalizeHinduWeddingCardConfig(dto.cardConfig)
        : undefined;
    const nextHeroConfig =
      dto.heroConfig !== undefined
        ? dto.heroConfig === null
          ? null
          : normalizeCinematicHeroConfig(dto.heroConfig)
        : undefined;
    const nextBackgroundMusic =
      dto.backgroundMusic !== undefined
        ? dto.backgroundMusic === null
          ? { ...DEFAULT_BACKGROUND_MUSIC_CONFIG }
          : normalizeBackgroundMusicConfig(dto.backgroundMusic)
        : undefined;
    const existingDraft =
      existing.draftPayload && typeof existing.draftPayload === 'object'
        ? (existing.draftPayload as Record<string, unknown>)
        : {};
    const existingBgByTheme =
      existingDraft.cardBackgroundByTheme && typeof existingDraft.cardBackgroundByTheme === 'object'
        ? (existingDraft.cardBackgroundByTheme as Record<string, unknown>)
        : {};
    const hasDraftUpdates =
      nextTemplateConfig !== undefined ||
      nextCardBackground !== undefined ||
      nextEnvelopeConfig !== undefined ||
      nextCardConfig !== undefined ||
      nextHeroConfig !== undefined ||
      nextBackgroundMusic !== undefined;
    const nextDraftPayload = hasDraftUpdates
      ? {
          ...existingDraft,
          ...(nextTemplateConfig !== undefined ? { templateConfig: nextTemplateConfig } : {}),
          ...(nextCardBackground !== undefined
            ? {
                cardBackground: nextCardBackground,
                cardBackgroundByTheme: {
                  ...existingBgByTheme,
                  [resolvedThemeSlug]: nextCardBackground,
                },
              }
            : {}),
          ...(nextEnvelopeConfig !== undefined ? { hinduWeddingEnvelope: nextEnvelopeConfig } : {}),
          ...(nextCardConfig !== undefined ? { hinduWeddingCard: nextCardConfig } : {}),
          ...(nextHeroConfig !== undefined ? { cinematicHero: nextHeroConfig } : {}),
          ...(nextBackgroundMusic !== undefined ? { backgroundMusic: nextBackgroundMusic } : {}),
        }
      : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (nextGuestConfig) {
        await tx.event.update({
          where: { id: eventId },
          data: {
            guestExperienceConfig: nextGuestConfig as unknown as Prisma.InputJsonValue,
          },
        });
      }

      return tx.invitationDesign.update({
        where: { eventId },
        data: {
          themeId: resolvedThemeId,
          ...(dto.headline !== undefined ? { headline: dto.headline.trim() } : {}),
          ...(dto.subheadline !== undefined ? { subheadline: dto.subheadline?.trim() || null } : {}),
          ...(dto.invitationMessage !== undefined
            ? { invitationMessage: dto.invitationMessage.trim() }
            : {}),
          ...(dto.coupleOrHostNames !== undefined
            ? { coupleOrHostNames: dto.coupleOrHostNames.trim() }
            : {}),
          ...(dto.familyBlessings !== undefined
            ? { familyBlessings: dto.familyBlessings?.trim() || null }
            : {}),
          customPalette: nextPalette as Prisma.InputJsonValue,
          customFonts: nextFonts as Prisma.InputJsonValue,
          ...(dto.coverImageUrl !== undefined ? { coverImageUrl: nextCoverImageUrl } : {}),
          ...(normalizedCoverSettings !== undefined
            ? {
                coverImageSettings:
                  normalizedCoverSettings === null
                    ? Prisma.JsonNull
                    : (normalizedCoverSettings as unknown as Prisma.InputJsonValue),
              }
            : {}),
          ...(dto.galleryImageUrls !== undefined ? { galleryImageUrls: dto.galleryImageUrls } : {}),
          ...(dto.visibleSections !== undefined
            ? { visibleSections: dto.visibleSections as Prisma.InputJsonValue }
            : {}),
          ...(dto.hostSide !== undefined || dto.coupleNameOrder !== undefined
            ? {
                ...(dto.hostSide !== undefined
                  ? { hostSide: normalizeInvitationHostSide(dto.hostSide) }
                  : {}),
                coupleNameOrder: resolveEffectiveCoupleNameOrder({
                  hostSide:
                    dto.hostSide !== undefined
                      ? dto.hostSide
                      : existing.hostSide,
                  coupleNameOrder:
                    dto.coupleNameOrder !== undefined
                      ? normalizeCoupleNameOrder(dto.coupleNameOrder)
                      : existing.coupleNameOrder,
                }),
              }
            : {}),
          ...(nextDraftPayload !== undefined
            ? {
                draftPayload: nextDraftPayload as unknown as Prisma.InputJsonValue,
              }
            : {}),
        },
        include: { theme: true },
      });
    });

    await this.audit.log({
      actorUserId: user.id,
      eventId,
      action: 'INVITATION_DESIGN_UPDATED',
      entityType: 'InvitationDesign',
      entityId: updated.id,
    });

    return updated;
  }

  async publish(eventId: string, userId: string) {
    const design = await this.prisma.invitationDesign.findUnique({
      where: { eventId },
      include: { theme: true },
    });
    if (!design) throw new NotFoundException('Invitation design not found');

    const existingDraft =
      design.draftPayload && typeof design.draftPayload === 'object'
        ? (design.draftPayload as Record<string, unknown>)
        : null;

    const themeSlug = design.theme?.slug || STANDARD_THEME_SLUG;
    const themeName = design.theme?.name || STANDARD_THEME_NAME;
    const isEmeraldStandard = themeSlug === STANDARD_THEME_SLUG;
    const publishPalette = isEmeraldStandard
      ? getStandardThemePalette()
      : (design.customPalette as Record<string, string>) || getRamMandirThemePalette();
    const publishFonts = isEmeraldStandard
      ? getStandardThemeFonts()
      : (design.customFonts as Record<string, string>) || getRamMandirThemeFonts();

    const snapshot = {
      themeSlug,
      themeName,
      headline: design.headline,
      subheadline: design.subheadline,
      invitationMessage: design.invitationMessage,
      coupleOrHostNames: design.coupleOrHostNames,
      familyBlessings: design.familyBlessings,
      hostSide: design.hostSide ?? null,
      coupleNameOrder: design.coupleNameOrder ?? null,
      customPalette: publishPalette,
      customFonts: publishFonts,
      coverImageUrl: design.coverImageUrl,
      coverImageSettings: design.coverImageSettings,
      galleryImageUrls: design.galleryImageUrls,
      visibleSections: design.visibleSections,
      templateConfig: existingDraft?.templateConfig ?? null,
      cardBackground: existingDraft?.cardBackground ?? null,
      hinduWeddingEnvelope: existingDraft?.hinduWeddingEnvelope ?? null,
      hinduWeddingCard: existingDraft?.hinduWeddingCard ?? null,
      cinematicHero: existingDraft?.cinematicHero ?? null,
      backgroundMusic: normalizeBackgroundMusicConfig(
        (existingDraft?.backgroundMusic as Record<string, unknown> | undefined) || null,
      ),
    };

    const [updatedDesign] = await this.prisma.$transaction([
      this.prisma.invitationDesign.update({
        where: { eventId },
        data: {
          isPublished: true,
          publishedAt: new Date(),
          publishedSnapshot: snapshot as unknown as Prisma.InputJsonValue,
        },
        include: { theme: true },
      }),
      this.prisma.event.update({
        where: { id: eventId },
        data: { status: EventStatus.PUBLISHED },
      }),
    ]);

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'INVITATION_PUBLISHED',
      entityType: 'InvitationDesign',
      entityId: design.id,
    });

    return updatedDesign;
  }

  async unpublish(eventId: string, userId: string) {
    const [updatedDesign] = await this.prisma.$transaction([
      this.prisma.invitationDesign.update({
        where: { eventId },
        data: { isPublished: false },
        include: { theme: true },
      }),
      this.prisma.event.update({
        where: { id: eventId },
        data: { status: EventStatus.DRAFT },
      }),
    ]);

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'INVITATION_UNPUBLISHED',
      entityType: 'InvitationDesign',
      entityId: updatedDesign.id,
    });

    return updatedDesign;
  }

  async listVariants(eventId: string) {
    return this.prisma.invitationVariant.findMany({
      where: { eventId, isActive: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async createVariant(eventId: string, userId: string, dto: UpsertInvitationVariantDto) {
    const hostSide = normalizeInvitationHostSide(dto.hostSide) || 'BOTH_FAMILIES';
    const coupleNameOrder = resolveEffectiveCoupleNameOrder({
      hostSide,
      coupleNameOrder: dto.coupleNameOrder,
    });
    const baseKeyRaw = (dto.variantKey || dto.label)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'variant';
    const existing = await this.prisma.invitationVariant.findUnique({
      where: { eventId_variantKey: { eventId, variantKey: baseKeyRaw } },
    });
    const variantKey = existing
      ? `${baseKeyRaw.slice(0, 32)}-${Date.now().toString(36)}`
      : baseKeyRaw;

    const variant = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.invitationVariant.updateMany({
          where: { eventId },
          data: { isDefault: false },
        });
      }
      return tx.invitationVariant.create({
        data: {
          eventId,
          variantKey,
          label: dto.label.trim(),
          hostSide,
          coupleNameOrder,
          overrides: (dto.overrides || {}) as Prisma.InputJsonValue,
          isDefault: Boolean(dto.isDefault),
          isActive: dto.isActive ?? true,
        },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'INVITATION_VARIANT_CREATED',
      entityType: 'InvitationVariant',
      entityId: variant.id,
      metadata: { variantKey: variant.variantKey, hostSide, coupleNameOrder },
    });
    return variant;
  }

  async updateVariant(
    eventId: string,
    variantId: string,
    userId: string,
    dto: Partial<UpsertInvitationVariantDto>,
  ) {
    if (!isValidUuid(variantId)) {
      throw new BadRequestException('Invalid variant ID');
    }
    const existing = await this.prisma.invitationVariant.findFirst({
      where: { id: variantId, eventId },
    });
    if (!existing) throw new NotFoundException('Invitation variant not found');

    const hostSide =
      dto.hostSide !== undefined
        ? normalizeInvitationHostSide(dto.hostSide) || 'BOTH_FAMILIES'
        : existing.hostSide;
    const coupleNameOrder = resolveEffectiveCoupleNameOrder({
      hostSide,
      coupleNameOrder:
        dto.coupleNameOrder !== undefined ? dto.coupleNameOrder : existing.coupleNameOrder,
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.invitationVariant.updateMany({
          where: { eventId, id: { not: variantId } },
          data: { isDefault: false },
        });
      }
      return tx.invitationVariant.update({
        where: { id: variantId },
        data: {
          ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
          hostSide,
          coupleNameOrder,
          ...(dto.overrides !== undefined
            ? { overrides: dto.overrides as Prisma.InputJsonValue }
            : {}),
          ...(dto.isDefault !== undefined ? { isDefault: dto.isDefault } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'INVITATION_VARIANT_UPDATED',
      entityType: 'InvitationVariant',
      entityId: updated.id,
    });
    return updated;
  }

  async deleteVariant(eventId: string, variantId: string, userId: string) {
    if (!isValidUuid(variantId)) {
      throw new BadRequestException('Invalid variant ID');
    }
    const existing = await this.prisma.invitationVariant.findFirst({
      where: { id: variantId, eventId },
    });
    if (!existing) throw new NotFoundException('Invitation variant not found');

    await this.prisma.invitationVariant.delete({ where: { id: variantId } });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'INVITATION_VARIANT_DELETED',
      entityType: 'InvitationVariant',
      entityId: variantId,
    });
    return { deleted: true, id: variantId };
  }

  async resolvePublicGuestInvitation(rawToken: string, variantKey?: string) {
    const tokenHash = hashTokenWithPepper(rawToken, this.pepper);
    const household = await this.prisma.guestHousehold.findUnique({
      where: { tokenHash },
      include: {
        invitationVariant: true,
        saveTheDateRsvps: {
          orderBy: { respondedAt: 'desc' },
          take: 1,
        },
        members: { orderBy: { createdAt: 'asc' } },
        rsvp: { include: { functionRsvps: true } },
        event: {
          include: {
            invitationDesign: { include: { theme: true } },
            invitationVariants: {
              where: { isActive: true },
              orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
            },
            functions: {
              where: { deletedAt: null, isPublished: true },
              include: { venue: true },
              orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
            },
            venues: { where: { deletedAt: null } },
            announcements: {
              where: { deletedAt: null, isPublished: true },
              orderBy: { publishedAt: 'desc' },
              take: 10,
            },
            giftItems: {
              where: { deletedAt: null, isVisible: true },
              include: {
                intents: {
                  select: {
                    householdId: true,
                    intentType: true,
                    pledgeAmount: true,
                  },
                },
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });
    return this.buildPublicGuestPayload(household, true, variantKey);
  }

  async resolvePublicGuestInvitationBySlug(
    eventSlug: string,
    guestSlug: string,
    variantKey?: string,
  ) {
    const household = await this.prisma.guestHousehold.findFirst({
      where: {
        inviteSlug: guestSlug,
        deletedAt: null,
        event: { slug: eventSlug, deletedAt: null },
      },
      include: {
        invitationVariant: true,
        saveTheDateRsvps: {
          orderBy: { respondedAt: 'desc' },
          take: 1,
        },
        members: { orderBy: { createdAt: 'asc' } },
        rsvp: { include: { functionRsvps: true } },
        event: {
          include: {
            invitationDesign: { include: { theme: true } },
            invitationVariants: {
              where: { isActive: true },
              orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
            },
            functions: {
              where: { deletedAt: null, isPublished: true },
              include: { venue: true },
              orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
            },
            venues: { where: { deletedAt: null } },
            announcements: {
              where: { deletedAt: null, isPublished: true },
              orderBy: { publishedAt: 'desc' },
              take: 10,
            },
            giftItems: {
              where: { deletedAt: null, isVisible: true },
              include: {
                intents: {
                  select: {
                    householdId: true,
                    intentType: true,
                    pledgeAmount: true,
                  },
                },
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });
    return this.buildPublicGuestPayload(household, true, variantKey);
  }

  async resolvePublicEventBySlug(eventSlug: string, variantKey?: string) {
    const event = await this.prisma.event.findUnique({
      where: { slug: eventSlug },
      include: {
        invitationDesign: { include: { theme: true } },
        invitationVariants: {
          where: { isActive: true },
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        },
        functions: {
          where: { deletedAt: null, isPublished: true },
          include: { venue: true },
          orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
        },
        venues: { where: { deletedAt: null } },
        announcements: {
          where: { deletedAt: null, isPublished: true },
          orderBy: { publishedAt: 'desc' },
          take: 10,
        },
        giftItems: {
          where: { deletedAt: null, isVisible: true },
          include: {
            intents: {
              select: {
                householdId: true,
                intentType: true,
                pledgeAmount: true,
              },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (
      !event ||
      event.deletedAt ||
      event.status !== EventStatus.PUBLISHED ||
      !event.invitationDesign?.isPublished
    ) {
      throw new NotFoundException('This invitation is not currently published');
    }

    const now = new Date();
    const publicFunctions = event.functions
      .filter((fn) => !fn.audienceGroups || fn.audienceGroups.length === 0)
      .map((fn) => ({
        id: fn.id,
        title: fn.title,
        description: fn.description,
        functionDate: fn.functionDate,
        startTime: fn.startTime,
        endTime: fn.endTime,
        venueName: fn.venueName || fn.venue?.name || null,
        address: fn.address || fn.venue?.addressLine || null,
        googleMapsUrl: fn.googleMapsUrl || fn.venue?.googleMapsUrl || null,
        dressCode: fn.dressCode,
        dressCodeTitle: fn.dressCodeTitle,
        dressCodeColors: fn.dressCodeColors,
        dressCodeDescription: fn.dressCodeDescription,
        dressCodeImages: Array.isArray(fn.dressCodeImages) ? fn.dressCodeImages : [],
        imageUrl: fn.imageUrl,
        publishedNotes: fn.publishedNotes,
      }));

    return this.formatPublicInvitationResponse(event, publicFunctions, null, now, variantKey);
  }

  private async buildPublicGuestPayload(
    household: any,
    trackOpen: boolean,
    variantKey?: string,
  ) {

    if (!household || household.deletedAt) {
      throw new NotFoundException('Invitation not found');
    }
    if (household.tokenRevokedAt) {
      throw new GoneException('This invitation link has been revoked by the host');
    }
    if (household.tokenExpiresAt && household.tokenExpiresAt < new Date()) {
      throw new GoneException('This invitation link has expired');
    }

    const event = household.event;
    if (
      event.deletedAt ||
      event.status !== EventStatus.PUBLISHED ||
      !event.invitationDesign?.isPublished
    ) {
      throw new NotFoundException('This invitation is not currently published');
    }

    // Measurable open tracking: only mark OPENED when genuinely loaded by guest token endpoint
    const now = new Date();
    if (trackOpen) {
      await this.prisma.guestHousehold.update({
        where: { id: household.id },
        data: {
          firstOpenedAt: household.firstOpenedAt ?? now,
          lastOpenedAt: now,
          ...(household.invitationStatus === InvitationStatus.NOT_SENT ||
          household.invitationStatus === InvitationStatus.SENT
            ? { invitationStatus: InvitationStatus.OPENED }
            : {}),
        },
      });
    }

    // Audience filtering for functions
    const permittedFunctions = event.functions
      .filter((fn: any) => {
        if (!fn.audienceGroups || fn.audienceGroups.length === 0) return true;
        return (
          fn.audienceGroups.includes(household.guestGroup) ||
          (household.familySide ? fn.audienceGroups.includes(household.familySide) : false)
        );
      })
      .map((fn: any) => ({
        id: fn.id,
        title: fn.title,
        description: fn.description,
        functionDate: fn.functionDate,
        startTime: fn.startTime,
        endTime: fn.endTime,
        venueName: fn.venueName || fn.venue?.name || null,
        address: fn.address || fn.venue?.addressLine || null,
        googleMapsUrl: fn.googleMapsUrl || fn.venue?.googleMapsUrl || null,
        dressCode: fn.dressCode,
        dressCodeTitle: fn.dressCodeTitle,
        dressCodeColors: fn.dressCodeColors,
        dressCodeDescription: fn.dressCodeDescription,
        dressCodeImages: Array.isArray(fn.dressCodeImages) ? fn.dressCodeImages : [],
        imageUrl: fn.imageUrl,
        publishedNotes: fn.publishedNotes,
      }));

    return this.formatPublicInvitationResponse(event, permittedFunctions, household, now, variantKey);
  }

  private formatPublicInvitationResponse(
    event: any,
    functionsList: any[],
    household: any | null,
    now: Date,
    variantKey?: string,
  ) {

    // Strict guest-facing DTO: serve publishedSnapshot & enforce event guest configuration
    const design = event.invitationDesign;
    const snap = (design.publishedSnapshot as Record<string, unknown> | null) || null;
    const effectiveDeadline = event.rsvpReopenedUntil || event.rsvpDeadline;
    const canSubmitRsvp =
      event.rsvpEnabled && (!effectiveDeadline || effectiveDeadline > now);
    const guestConfig = getEffectiveGuestConfig(
      normalizeGuestExperienceConfig(
        event.guestExperienceConfig as Record<string, unknown>,
        event.eventType,
      ),
    );

    const familyBlessingsVal = guestConfig.sections.showFamilyDetails
      ? snap && 'familyBlessings' in snap
        ? (snap.familyBlessings as string | null)
        : design.familyBlessings
      : null;

    const eventMeta =
      event.metadata && typeof event.metadata === 'object'
        ? (event.metadata as Record<string, unknown>)
        : {};
    const venueAddress =
      typeof eventMeta.venueAddress === 'string' && eventMeta.venueAddress.trim()
        ? eventMeta.venueAddress
        : event.venues?.[0]?.addressLine || null;
    const mainWeddingTime =
      typeof eventMeta.mainWeddingTime === 'string' && eventMeta.mainWeddingTime.trim()
        ? eventMeta.mainWeddingTime
        : null;
    const draftObj =
      design.draftPayload && typeof design.draftPayload === 'object'
        ? (design.draftPayload as Record<string, unknown>)
        : {};
    const rawEnvelope =
      (snap && 'hinduWeddingEnvelope' in snap ? snap.hinduWeddingEnvelope : undefined) ??
      draftObj.hinduWeddingEnvelope ??
      null;
    const rawCard =
      (snap && 'hinduWeddingCard' in snap ? snap.hinduWeddingCard : undefined) ??
      draftObj.hinduWeddingCard ??
      null;
    const rawHero =
      (snap && 'cinematicHero' in snap ? snap.cinematicHero : undefined) ??
      draftObj.cinematicHero ??
      null;
    const rawMusic =
      (snap && 'backgroundMusic' in snap ? snap.backgroundMusic : undefined) ??
      draftObj.backgroundMusic ??
      null;

    // Resolve active variant (explicit ?variant= param > household assigned variant > default variant)
    const variantsList: any[] = Array.isArray(event.invitationVariants)
      ? event.invitationVariants
      : [];
    const activeVariant =
      (variantKey
        ? variantsList.find((v) => v.variantKey === variantKey)
        : null) ||
      household?.invitationVariant ||
      variantsList.find((v) => v.isDefault) ||
      null;
    const variantOverrides =
      activeVariant?.overrides && typeof activeVariant.overrides === 'object'
        ? (activeVariant.overrides as Record<string, unknown>)
        : {};

    const resolvedHostSide =
      activeVariant?.hostSide ??
      (snap?.hostSide as string | null | undefined) ??
      design.hostSide ??
      event.defaultHostSide ??
      null;
    const resolvedCoupleOrder =
      activeVariant?.coupleNameOrder ??
      (snap?.coupleNameOrder as string | null | undefined) ??
      design.coupleNameOrder ??
      event.defaultCoupleNameOrder ??
      null;
    const rawCoupleOrHost =
      (typeof variantOverrides.coupleOrHostNames === 'string' &&
      variantOverrides.coupleOrHostNames.trim()
        ? variantOverrides.coupleOrHostNames.trim()
        : null) ||
      (snap?.coupleOrHostNames as string) ||
      design.coupleOrHostNames;

    const orderedCoupleNames = resolveOrderedCoupleNames({
      brideName: event.honoreeSecondaryName,
      groomName: event.honoreePrimaryName,
      hostSide: resolvedHostSide,
      coupleNameOrder: resolvedCoupleOrder,
      fallbackCombined: rawCoupleOrHost,
      preserveLegacyWhenUnset: true,
    });

    const normalizedEnvelope = rawEnvelope
      ? normalizeEnvelopeDesignConfig(rawEnvelope as Record<string, unknown>)
      : null;
    if (
      normalizedEnvelope &&
      typeof variantOverrides.envelopeFamilyName === 'string' &&
      variantOverrides.envelopeFamilyName.trim()
    ) {
      normalizedEnvelope.familyNameText = variantOverrides.envelopeFamilyName.trim();
      normalizedEnvelope.showFamilyName = true;
    }

    const latestEarlyRsvp =
      household && Array.isArray(household.saveTheDateRsvps) && household.saveTheDateRsvps.length > 0
        ? household.saveTheDateRsvps[0]
        : null;
    const earlyRsvpPrefill = latestEarlyRsvp
      ? {
          id: latestEarlyRsvp.id,
          responseStatus: latestEarlyRsvp.responseStatus,
          suggestedFinalStatus:
            latestEarlyRsvp.responseStatus === 'PLANNING_TO_ATTEND'
              ? 'ACCEPTED'
              : latestEarlyRsvp.responseStatus === 'TENTATIVE'
                ? 'MAYBE'
                : 'DECLINED',
          adultsCount: latestEarlyRsvp.adultsCount,
          childrenCount: latestEarlyRsvp.childrenCount,
          expectedArrivalDate: latestEarlyRsvp.expectedArrivalDate,
          guestMessage: latestEarlyRsvp.guestMessage,
          rsvpStage: 'SAVE_THE_DATE',
          respondedAt: latestEarlyRsvp.respondedAt,
        }
      : null;

    return {
      guestConfig,
      earlyRsvpPrefill,
      event: {
        id: event.id,
        slug: event.slug,
        eventType: event.eventType,
        title: event.title,
        subtitle: event.subtitle,
        hostNames: event.hostNames,
        honoreePrimaryName: event.honoreePrimaryName,
        honoreeSecondaryName: event.honoreeSecondaryName,
        familyNames: guestConfig.sections.showFamilyDetails ? event.familyNames : null,
        description: guestConfig.sections.showCoupleStory ? event.description : null,
        startDate: event.startDate,
        mainEventDate: event.mainEventDate || event.startDate,
        mainWeddingTime,
        endDate: event.endDate,
        timezone: event.timezone,
        city: event.city,
        primaryVenueName: event.primaryVenueName,
        venueAddress,
        directionsUrl: guestConfig.sections.showVenue ? event.directionsUrl || null : null,
        directionsLabel: guestConfig.sections.showVenue ? event.directionsLabel || 'Get Directions' : null,
        directionsNotes: guestConfig.sections.showVenue ? event.directionsNotes || null : null,
        parkingNotes: guestConfig.sections.showVenue ? event.parkingNotes || null : null,
        travelNotes:
          guestConfig.sections.showTravel || guestConfig.sections.showHospitality
            ? event.travelNotes
            : null,
        guestContactPhone: guestConfig.sections.showContactInformation
          ? event.guestContactPhone
          : null,
        guestContactEmail: guestConfig.sections.showContactInformation
          ? event.guestContactEmail
          : null,
        rsvpEnabled: event.rsvpEnabled,
        rsvpDeadline: effectiveDeadline,
        canSubmitRsvp,
        allowAdultsChildren:
          guestConfig.rsvp.collectAdultCount || guestConfig.rsvp.collectChildCount,
        attendeeNamesOptional: event.attendeeNamesOptional,
        maybeResponseEnabled: event.maybeResponseEnabled,
        collectTravelDetails: guestConfig.rsvp.collectTravelInfo,
        collectAccommodation: guestConfig.rsvp.collectAccommodation,
        collectPickupDrop:
          guestConfig.rsvp.collectPickupRequired || guestConfig.rsvp.collectDropRequired,
        collectDepartureDetails:
          guestConfig.rsvp.collectDepartureDate || guestConfig.rsvp.collectDepartureTime,
      },
      design: {
        themeSlug: (snap?.themeSlug as string) || design.theme?.slug || STANDARD_THEME_SLUG,
        themeName: (snap?.themeName as string) || design.theme?.name || STANDARD_THEME_NAME,
        headline:
          (typeof variantOverrides.headline === 'string' && variantOverrides.headline.trim()) ||
          (snap?.headline as string) ||
          design.headline,
        subheadline:
          (typeof variantOverrides.subheadline === 'string' && variantOverrides.subheadline.trim()) ||
          (snap && 'subheadline' in snap
            ? (snap.subheadline as string | null)
            : design.subheadline),
        invitationMessage:
          (typeof variantOverrides.invitationMessage === 'string' &&
            variantOverrides.invitationMessage.trim()) ||
          (snap?.invitationMessage as string) ||
          design.invitationMessage,
        coupleOrHostNames:
          resolvedHostSide || resolvedCoupleOrder || typeof variantOverrides.coupleOrHostNames === 'string'
            ? orderedCoupleNames.combined
            : rawCoupleOrHost,
        hostSide: orderedCoupleNames.hostSide,
        coupleNameOrder: orderedCoupleNames.effectiveOrder,
        orderedCoupleNames,
        activeVariant: activeVariant
          ? {
              id: activeVariant.id,
              variantKey: activeVariant.variantKey,
              label: activeVariant.label,
              hostSide: activeVariant.hostSide,
              coupleNameOrder: activeVariant.coupleNameOrder,
            }
          : null,
        familyBlessings:
          (typeof variantOverrides.familyBlessings === 'string' &&
            variantOverrides.familyBlessings.trim()) ||
          familyBlessingsVal,
        customPalette:
          (snap?.customPalette as Record<string, string>) ||
          (design.customPalette as Record<string, string>) ||
          getStandardThemePalette(),
        customFonts:
          (snap?.customFonts as Record<string, string>) ||
          (design.customFonts as Record<string, string>) ||
          getStandardThemeFonts(),
        coverImageUrl: guestConfig.sections.showMainCover
          ? snap && 'coverImageUrl' in snap
            ? (snap.coverImageUrl as string | null)
            : design.coverImageUrl
          : null,
        coverImageSettings:
          snap && 'coverImageSettings' in snap
            ? (snap.coverImageSettings as Record<string, unknown> | null)
            : (design.coverImageSettings as Record<string, unknown> | null),
        galleryImageUrls: guestConfig.sections.showGallery
          ? (snap?.galleryImageUrls as string[]) ?? design.galleryImageUrls
          : [],
        visibleSections:
          (snap?.visibleSections as Record<string, boolean>) ?? design.visibleSections,
        templateConfig:
          (snap && 'templateConfig' in snap ? snap.templateConfig : undefined) ??
          ((design.draftPayload as Record<string, unknown> | null)?.templateConfig ?? null),
        cardBackground:
          (snap && 'cardBackground' in snap ? snap.cardBackground : undefined) ??
          ((design.draftPayload as Record<string, unknown> | null)?.cardBackground ?? null),
        envelopeConfig: normalizedEnvelope,
        cardConfig: rawCard ? normalizeHinduWeddingCardConfig(rawCard as Record<string, unknown>) : null,
        heroConfig: rawHero ? normalizeCinematicHeroConfig(rawHero as Record<string, unknown>) : null,
        backgroundMusic: rawMusic
          ? normalizeBackgroundMusicConfig(rawMusic as Record<string, unknown>)
          : { ...DEFAULT_BACKGROUND_MUSIC_CONFIG },
      },
      household: household
        ? {
            id: household.id,
            householdName: household.householdName,
            inviteSlug: household.inviteSlug || null,
            guestGroup: household.guestGroup,
            members: household.members.map((m: any) => ({
              id: m.id,
              fullName: m.fullName,
              isChild: m.isChild,
            })),
          }
        : undefined,
      rsvp: household?.rsvp
        ? {
            status: household.rsvp.status,
            adultsCount: household.rsvp.adultsCount,
            childrenCount: household.rsvp.childrenCount,
            attendeeNames: household.rsvp.attendeeNames,
            guestMessage: household.rsvp.guestMessage,
            arrivalDate: household.rsvp.arrivalDate,
            arrivalTime: household.rsvp.arrivalTime,
            arrivalUnconfirmed: household.rsvp.arrivalUnconfirmed,
            travelNote: household.rsvp.travelNote,
            travelGroups: household.rsvp.travelGroups,
            needsAccommodation: household.rsvp.needsAccommodation,
            checkInDate: household.rsvp.checkInDate,
            checkOutDate: household.rsvp.checkOutDate,
            needsPickup: household.rsvp.needsPickup,
            needsDrop: household.rsvp.needsDrop,
            pickupLocation: household.rsvp.pickupLocation,
            hospitalityNotes: household.rsvp.hospitalityNotes,
            specialArrangements: household.rsvp.specialArrangements,
            departureDate: household.rsvp.departureDate,
            departureTime: household.rsvp.departureTime,
            departureMode: household.rsvp.departureMode,
            departureAssistance: household.rsvp.departureAssistance,
            respondedAt: household.rsvp.respondedAt,
            functionRsvps: household.rsvp.functionRsvps.map((fr: any) => ({
              functionId: fr.functionId,
              attending: fr.attending,
              adultsCount: fr.adultsCount,
              childrenCount: fr.childrenCount,
            })),
          }
        : null,
      functions: guestConfig.sections.showFunctions ? functionsList : [],
      venues: guestConfig.sections.showVenue
        ? event.venues.map((v: any) => ({
            id: v.id,
            name: v.name,
            addressLine: v.addressLine,
            city: v.city,
            state: v.state,
            googleMapsUrl: v.googleMapsUrl,
            landmark: v.landmark,
            parkingNotes: v.parkingNotes,
          }))
        : [],
      announcements: event.announcements.map((a: any) => ({
        id: a.id,
        title: a.title,
        message: a.message,
        publishedAt: a.publishedAt,
      })),
      gifts: guestConfig.sections.showGifts
        ? event.giftItems.map((g: any) => {
            const reservedCount = g.intents.filter(
              (i: any) => i.intentType === GiftIntentType.RESERVED || i.intentType === GiftIntentType.PLEDGED,
            ).length;
            const myIntent = household
              ? g.intents.find((i: any) => i.householdId === household.id) || null
              : null;
            return {
              id: g.id,
              title: g.title,
              description: g.description,
              imageUrl: g.imageUrl,
              category: g.category,
              targetAmount: g.targetAmount ? Number(g.targetAmount) : null,
              currency: g.currency,
              externalUrl: g.externalUrl,
              quantity: g.quantity,
              allowMultiplePledges: g.allowMultiplePledges,
              reservedCount,
              isFullyReserved: !g.allowMultiplePledges && reservedCount >= g.quantity,
              myIntent: myIntent
                ? {
                    intentType: myIntent.intentType,
                    pledgeAmount: myIntent.pledgeAmount ? Number(myIntent.pledgeAmount) : null,
                  }
                : null,
            };
          })
        : [],
    };
  }

  async validateExternalAudioUrl(rawUrl: string) {
    const formatCheck = validateExternalAudioUrlFormat(rawUrl);
    if (!formatCheck.valid || !formatCheck.normalizedUrl) {
      throw new BadRequestException(formatCheck.error || 'Invalid audio URL');
    }

    const parsed = new URL(formatCheck.normalizedUrl);
    if (net.isIP(parsed.hostname)) {
      if (isPrivateOrLoopbackIp(parsed.hostname)) {
        throw new BadRequestException('Private or local network audio URLs are not permitted.');
      }
    } else {
      try {
        const resolved = await dns.lookup(parsed.hostname, { all: true });
        if (!resolved.length || resolved.some((entry) => isPrivateOrLoopbackIp(entry.address))) {
          throw new BadRequestException('Audio URL hostname resolves to a restricted network address.');
        }
      } catch (err) {
        if (err instanceof BadRequestException) throw err;
        throw new BadRequestException('Unable to resolve the audio URL domain. Check the URL and try again.');
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      let response = await fetch(formatCheck.normalizedUrl, {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
      });

      if (response.status === 405 || response.status === 501) {
        response = await fetch(formatCheck.normalizedUrl, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
          redirect: 'manual',
          signal: controller.signal,
        });
      }

      if (response.status >= 300 && response.status < 400) {
        throw new BadRequestException(
          'External audio URL redirects to another address. Provide the final direct HTTPS audio file URL.',
        );
      }

      if (!response.ok) {
        throw new BadRequestException(
          `Audio source returned HTTP ${response.status}. Verify the file is publicly accessible.`,
        );
      }

      const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const hasAudioExt = /\.(mp3|m4a|aac|ogg|wav)(?:$|\?)/i.test(parsed.pathname);
      const isSupportedType =
        contentType.startsWith('audio/') ||
        contentType === 'application/ogg' ||
        ((contentType === 'application/octet-stream' || contentType === '') && hasAudioExt);

      if (!isSupportedType) {
        throw new BadRequestException(
          `URL returned unsupported content type "${contentType || 'unknown'}". Direct MP3, M4A, OGG, or WAV audio is required.`,
        );
      }

      const lengthHeader = response.headers.get('content-length');
      const contentLength = lengthHeader && Number.isFinite(Number(lengthHeader)) ? Number(lengthHeader) : null;

      return {
        valid: true,
        normalizedUrl: formatCheck.normalizedUrl,
        contentType: contentType || 'audio/mpeg',
        contentLength,
      };
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(
        'Could not reach the external audio URL within timeout. Ensure CORS/HTTPS access is enabled and the URL points directly to an audio file.',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

@ApiTags('Invitations')
@Controller('events/:eventId/invitation')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get event invitation design and preview context' })
  getDesign(@Param('eventId') eventId: string) {
    return this.invitationsService.getDesign(eventId);
  }

  @Patch()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Save invitation design draft changes' })
  updateDesign(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateInvitationDesignDto,
  ) {
    return this.invitationsService.updateDesign(eventId, user, dto);
  }

  @Post('publish')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Publish invitation and make event live for guests' })
  publish(@Param('eventId') eventId: string, @CurrentUser() user: AuthUser) {
    return this.invitationsService.publish(eventId, user.id);
  }

  @Post('unpublish')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Unpublish invitation back to draft' })
  unpublish(@Param('eventId') eventId: string, @CurrentUser() user: AuthUser) {
    return this.invitationsService.unpublish(eventId, user.id);
  }

  @Post('validate-music-url')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Validate an external HTTPS audio URL for background music' })
  validateMusicUrl(@Body() dto: ValidateMusicUrlDto) {
    return this.invitationsService.validateExternalAudioUrl(dto.url);
  }

  @Get('variants')
  @ApiOperation({ summary: 'List active invitation variants (Bride family / Groom family / Custom) for an event' })
  listVariants(@Param('eventId') eventId: string) {
    return this.invitationsService.listVariants(eventId);
  }

  @Post('variants')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Create an invitation variant under the same event' })
  createVariant(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertInvitationVariantDto,
  ) {
    return this.invitationsService.createVariant(eventId, user.id, dto);
  }

  @Patch('variants/:variantId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Update an invitation variant under the same event' })
  updateVariant(
    @Param('eventId') eventId: string,
    @Param('variantId') variantId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertInvitationVariantDto,
  ) {
    return this.invitationsService.updateVariant(eventId, variantId, user.id, dto);
  }

  @Delete('variants/:variantId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_INVITATION)
  @ApiOperation({ summary: 'Remove an invitation variant' })
  deleteVariant(
    @Param('eventId') eventId: string,
    @Param('variantId') variantId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.invitationsService.deleteVariant(eventId, variantId, user.id);
  }
}

@ApiTags('Public Music Library')
@Controller('public/music-library')
export class PublicMusicLibraryController {
  @Get()
  @Throttle({ default: { limit: 300, ttl: 60000 } })
  @ApiOperation({ summary: 'List active built-in background music tracks and categories' })
  listTracks() {
    return {
      categories: MUSIC_LIBRARY_CATEGORIES,
      tracks: getActiveMusicLibraryTracks(),
    };
  }
}

@ApiTags('Public Guest Invitation')
@Controller('public/invite')
export class PublicInvitationController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get(':token')
  @Throttle({ default: { limit: 2000, ttl: 60000 } })
  @ApiOperation({ summary: 'Load guest-facing invitation via secure household token (no login)' })
  getPublicInvitation(
    @Param('token') token: string,
    @Query('variant') variantKey?: string,
  ) {
    return this.invitationsService.resolvePublicGuestInvitation(token, variantKey);
  }
}

@ApiTags('Public Event Invitation')
@Controller('public/event')
export class PublicEventController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get(':slug')
  @Throttle({ default: { limit: 2000, ttl: 60000 } })
  @ApiOperation({ summary: 'Load public branded event invitation by custom event slug' })
  getPublicEventBySlug(
    @Param('slug') slug: string,
    @Query('variant') variantKey?: string,
  ) {
    return this.invitationsService.resolvePublicEventBySlug(slug, variantKey);
  }

  @Get(':slug/guest/:guestSlug')
  @Throttle({ default: { limit: 2000, ttl: 60000 } })
  @ApiOperation({ summary: 'Load personalized household invitation by event slug and household inviteSlug' })
  getPublicGuestBySlug(
    @Param('slug') slug: string,
    @Param('guestSlug') guestSlug: string,
    @Query('variant') variantKey?: string,
  ) {
    return this.invitationsService.resolvePublicGuestInvitationBySlug(slug, guestSlug, variantKey);
  }
}

@Module({
  controllers: [
    InvitationsController,
    PublicInvitationController,
    PublicEventController,
    PublicMusicLibraryController,
  ],
  providers: [InvitationsService],
  exports: [InvitationsService],
})
export class InvitationsModule {}
