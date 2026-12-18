import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  EventMemberRole,
  EventTypeSlug,
  EventVendorStatus,
  MarketplaceEnquiryStatus,
  OrganizationMembershipStatus,
  OrganizationRole,
  OrganizationStatus,
  Prisma,
  ProviderListingTier,
  ProviderVerificationStatus,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import {
  CollaboratorPermission,
  formatProviderBadgeState,
  MARKETPLACE_LISTING_PLANS,
  PROVIDER_SERVICE_CATEGORIES,
  sanitizeProviderSlug,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { isValidUuid } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

const ALLOWED_PROVIDER_DOC_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function hasValidDocSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 8) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

class UpsertProviderProfileDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  businessName!: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  slug?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  contactName!: string;

  @IsEmail()
  contactEmail!: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  contactPhone?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  primaryCity!: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  serviceCities?: string[];

  @IsArray()
  @IsString({ each: true })
  categories!: string[];

  @IsString()
  @IsOptional()
  @MaxLength(220)
  tagline?: string;

  @IsString()
  @IsOptional()
  @MaxLength(3000)
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(80)
  @IsOptional()
  yearsExperience?: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  logoUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  coverImageUrl?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  portfolioUrls?: string[];

  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(240)
  availabilityNote?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  minBudgetInr?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  maxBudgetInr?: number | null;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}

class CreateProviderServiceItemDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  description?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  startingPriceInr?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(60)
  pricingUnit?: string;
}

class CreateMarketplaceEnquiryDto {
  @IsUUID()
  providerId!: string;

  @IsUUID()
  @IsOptional()
  eventId?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  eventTitle!: string;

  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug;

  @IsDateString()
  @IsOptional()
  eventDate?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  eventCity!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50000)
  @IsOptional()
  guestEstimate?: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  budgetMinInr?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  budgetMaxInr?: number | null;

  @IsString()
  @MinLength(5)
  @MaxLength(2500)
  requirements!: string;

  @IsBoolean()
  shareContactConsent!: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  contactPhone?: string;
}

class RespondMarketplaceEnquiryDto {
  @IsEnum(MarketplaceEnquiryStatus)
  status!: MarketplaceEnquiryStatus;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  providerResponseNote?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  quotedAmountInr?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(3)
  quoteCurrency?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  quoteScope?: string;

  @IsDateString()
  @IsOptional()
  quoteValidUntil?: string;
}

class SelectProviderToEventDto {
  @IsUUID()
  eventId!: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  category?: string;

  @IsUUID()
  @IsOptional()
  eventFunctionId?: string;
}

class ModerateProviderDto {
  @IsEnum(ProviderVerificationStatus)
  @IsOptional()
  verificationStatus?: ProviderVerificationStatus;

  @IsString()
  @IsOptional()
  @MaxLength(1500)
  verificationNotes?: string | null;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @IsBoolean()
  @IsOptional()
  isSponsored?: boolean;

  @IsEnum(ProviderListingTier)
  @IsOptional()
  listingTier?: ProviderListingTier;
}

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private get privateProviderDocsRoot(): string {
    return path.resolve(process.cwd(), '.private-provider-docs');
  }

  private async assertEventVendorManageAccess(eventId: string, userId: string) {
    if (!isValidUuid(eventId)) {
      throw new BadRequestException('Invalid event ID');
    }
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      include: {
        members: { where: { userId, inviteStatus: 'ACCEPTED' } },
      },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    if (event.organizationId) {
      const orgMember = await this.prisma.organizationMember.findFirst({
        where: {
          organizationId: event.organizationId,
          userId,
          status: OrganizationMembershipStatus.ACTIVE,
          organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
        },
      });
      if (!orgMember) {
        throw new ForbiddenException('Active organization membership required for this event');
      }
      const isAdminOrOwner =
        orgMember.role === OrganizationRole.OWNER ||
        orgMember.role === OrganizationRole.ADMIN;
      const member = event.members[0];
      const hasPerm =
        isAdminOrOwner ||
        Boolean(
          member &&
            (member.permissions.includes(CollaboratorPermission.MANAGE_FUNCTIONS) ||
              member.permissions.includes(CollaboratorPermission.MANAGE_SETTINGS) ||
              member.permissions.includes(CollaboratorPermission.MANAGE_FINANCE)),
        );
      if (!hasPerm) {
        throw new ForbiddenException('Insufficient permissions to associate vendors with this event');
      }
      return event;
    }

    if (event.ownerId === userId) return event;
    const member = event.members[0];
    if (
      member &&
      (member.role === EventMemberRole.OWNER ||
        member.permissions.includes(CollaboratorPermission.MANAGE_FUNCTIONS) ||
        member.permissions.includes(CollaboratorPermission.MANAGE_SETTINGS) ||
        member.permissions.includes(CollaboratorPermission.MANAGE_FINANCE))
    ) {
      return event;
    }
    throw new ForbiddenException('You do not have permission to associate vendors with this event');
  }

  private toPublicProviderDto(p: any) {
    const badges = formatProviderBadgeState({
      verificationStatus: p.verificationStatus,
      isSponsored: p.isSponsored,
    });
    return {
      id: p.id,
      businessName: p.businessName,
      slug: p.slug,
      primaryCity: p.primaryCity,
      serviceCities: p.serviceCities || [],
      categories: p.categories || [],
      tagline: p.tagline,
      description: p.description,
      yearsExperience: p.yearsExperience,
      logoUrl: p.logoUrl,
      coverImageUrl: p.coverImageUrl,
      portfolioUrls: Array.isArray(p.portfolioUrls) ? p.portfolioUrls : [],
      isAvailable: p.isAvailable,
      availabilityNote: p.availabilityNote || null,
      minBudgetInr: p.minBudgetInr !== null && p.minBudgetInr !== undefined ? Number(p.minBudgetInr) : null,
      maxBudgetInr: p.maxBudgetInr !== null && p.maxBudgetInr !== undefined ? Number(p.maxBudgetInr) : null,
      currency: p.currency,
      verificationStatus: p.verificationStatus,
      isVerified: badges.isVerified,
      isSponsored: badges.isSponsored,
      sponsoredLabel: badges.sponsoredLabel,
      listingTier: p.listingTier,
      services: (p.services || []).map((s: any) => ({
        id: s.id,
        category: s.category,
        title: s.title,
        description: s.description,
        startingPriceInr: s.startingPriceInr !== null ? Number(s.startingPriceInr) : null,
        pricingUnit: s.pricingUnit,
      })),
    };
  }

  // ==================== PUBLIC DISCOVERY & SEARCH ====================

  async searchPublicProviders(params: {
    q?: string;
    category?: string;
    city?: string;
    verifiedOnly?: string;
    budgetMax?: string;
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number(params.page || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.limit || 12) || 12));
    const q = (params.q || '').trim().toLowerCase();
    const category = (params.category || '').trim();
    const city = (params.city || '').trim().toLowerCase();
    const verifiedOnly = params.verifiedOnly === 'true';
    const budgetMax = params.budgetMax ? Number(params.budgetMax) : null;

    const allPublished = await this.prisma.serviceProvider.findMany({
      where: {
        deletedAt: null,
        isPublished: true,
        verificationStatus: {
          notIn: [ProviderVerificationStatus.SUSPENDED, ProviderVerificationStatus.REJECTED],
        },
        ...(verifiedOnly ? { verificationStatus: ProviderVerificationStatus.VERIFIED } : {}),
      },
      include: {
        services: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: [{ isSponsored: 'desc' }, { updatedAt: 'desc' }],
    });

    const filtered = allPublished.filter((p) => {
      if (category && !p.categories.some((c) => c.toLowerCase() === category.toLowerCase())) {
        return false;
      }
      if (city) {
        const matchesPrimary = p.primaryCity.toLowerCase().includes(city);
        const matchesExtra = p.serviceCities.some((sc) => sc.toLowerCase().includes(city));
        if (!matchesPrimary && !matchesExtra) return false;
      }
      if (budgetMax !== null && Number.isFinite(budgetMax) && p.minBudgetInr !== null) {
        if (Number(p.minBudgetInr) > budgetMax) return false;
      }
      if (q) {
        const hay = [
          p.businessName,
          p.tagline || '',
          p.description || '',
          p.primaryCity,
          ...p.categories,
          ...p.services.map((s) => `${s.title} ${s.category}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort Sponsored first, then Verified, then newest
    filtered.sort((a, b) => {
      if (a.isSponsored !== b.isSponsored) return a.isSponsored ? -1 : 1;
      const aVer = a.verificationStatus === ProviderVerificationStatus.VERIFIED;
      const bVer = b.verificationStatus === ProviderVerificationStatus.VERIFIED;
      if (aVer !== bVer) return aVer ? -1 : 1;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

    const total = filtered.length;
    const paged = filtered.slice((page - 1) * limit, page * limit);

    return {
      items: paged.map((p) => this.toPublicProviderDto(p)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      categories: PROVIDER_SERVICE_CATEGORIES,
    };
  }

  async getPublicProviderBySlug(slug: string) {
    const cleanSlug = sanitizeProviderSlug(slug);
    const provider = await this.prisma.serviceProvider.findFirst({
      where: {
        slug: cleanSlug,
        deletedAt: null,
        isPublished: true,
        verificationStatus: {
          notIn: [ProviderVerificationStatus.SUSPENDED, ProviderVerificationStatus.REJECTED],
        },
      },
      include: {
        services: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    if (!provider) {
      throw new NotFoundException('Service provider profile not found');
    }
    return this.toPublicProviderDto(provider);
  }

  // ==================== PROVIDER SELF-SERVICE ONBOARDING & DOCS ====================

  async getMyProvider(userId: string) {
    const provider = await this.prisma.serviceProvider.findFirst({
      where: { ownerUserId: userId, deletedAt: null },
      include: {
        services: { orderBy: { sortOrder: 'asc' } },
        verificationDocs: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
      },
    });
    return {
      provider: provider
        ? {
            ...provider,
            minBudgetInr: provider.minBudgetInr !== null ? Number(provider.minBudgetInr) : null,
            maxBudgetInr: provider.maxBudgetInr !== null ? Number(provider.maxBudgetInr) : null,
            services: provider.services.map((s) => ({
              ...s,
              startingPriceInr: s.startingPriceInr !== null ? Number(s.startingPriceInr) : null,
            })),
          }
        : null,
      categories: PROVIDER_SERVICE_CATEGORIES,
      listingPlans: MARKETPLACE_LISTING_PLANS,
    };
  }

  async upsertMyProvider(user: AuthUser, dto: UpsertProviderProfileDto) {
    const existing = await this.prisma.serviceProvider.findFirst({
      where: { ownerUserId: user.id, deletedAt: null },
    });

    const cities = Array.from(
      new Set([dto.primaryCity.trim(), ...(dto.serviceCities || []).map((c) => c.trim()).filter(Boolean)]),
    );
    const categories = Array.from(new Set(dto.categories.map((c) => c.trim()).filter(Boolean)));
    if (categories.length === 0) {
      throw new BadRequestException('Select at least one service category');
    }

    if (existing) {
      // Prevent publishing while suspended or rejected
      if (
        dto.isPublished === true &&
        (existing.verificationStatus === ProviderVerificationStatus.SUSPENDED ||
          existing.verificationStatus === ProviderVerificationStatus.REJECTED)
      ) {
        throw new ForbiddenException(
          `Your profile cannot be published while verification status is ${existing.verificationStatus}`,
        );
      }
      return this.prisma.serviceProvider.update({
        where: { id: existing.id },
        data: {
          businessName: dto.businessName.trim(),
          contactName: dto.contactName.trim(),
          contactEmail: dto.contactEmail.trim().toLowerCase(),
          contactPhone: dto.contactPhone?.trim() || null,
          primaryCity: dto.primaryCity.trim(),
          serviceCities: cities,
          categories,
          tagline: dto.tagline?.trim() || null,
          description: dto.description?.trim() || null,
          yearsExperience: dto.yearsExperience ?? existing.yearsExperience,
          logoUrl: dto.logoUrl?.trim() || existing.logoUrl,
          coverImageUrl: dto.coverImageUrl?.trim() || existing.coverImageUrl,
          ...(dto.portfolioUrls !== undefined
            ? { portfolioUrls: dto.portfolioUrls as unknown as Prisma.InputJsonValue }
            : {}),
          ...(dto.isAvailable !== undefined ? { isAvailable: dto.isAvailable } : {}),
          ...(dto.availabilityNote !== undefined
            ? { availabilityNote: dto.availabilityNote?.trim() || null }
            : {}),
          ...(dto.minBudgetInr !== undefined
            ? {
                minBudgetInr:
                  dto.minBudgetInr !== null ? new Prisma.Decimal(dto.minBudgetInr.toFixed(2)) : null,
              }
            : {}),
          ...(dto.maxBudgetInr !== undefined
            ? {
                maxBudgetInr:
                  dto.maxBudgetInr !== null ? new Prisma.Decimal(dto.maxBudgetInr.toFixed(2)) : null,
              }
            : {}),
          ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
        },
        include: { services: true, verificationDocs: { where: { deletedAt: null } } },
      });
    }

    const baseSlug = sanitizeProviderSlug(dto.slug || dto.businessName);
    if (!baseSlug || baseSlug.length < 3) {
      throw new BadRequestException('Business slug must have at least 3 alphanumeric characters');
    }
    let finalSlug = baseSlug;
    const conflict = await this.prisma.serviceProvider.findUnique({ where: { slug: finalSlug } });
    if (conflict) {
      if (dto.slug) {
        throw new ConflictException(`Provider URL "${finalSlug}" is already taken`);
      }
      finalSlug = `${baseSlug}-${crypto.randomInt(100, 999)}`;
    }

    const created = await this.prisma.serviceProvider.create({
      data: {
        ownerUserId: user.id,
        businessName: dto.businessName.trim(),
        slug: finalSlug,
        contactName: dto.contactName.trim(),
        contactEmail: dto.contactEmail.trim().toLowerCase(),
        contactPhone: dto.contactPhone?.trim() || null,
        primaryCity: dto.primaryCity.trim(),
        serviceCities: cities,
        categories,
        tagline: dto.tagline?.trim() || null,
        description: dto.description?.trim() || null,
        yearsExperience: dto.yearsExperience ?? null,
        logoUrl: dto.logoUrl?.trim() || null,
        coverImageUrl: dto.coverImageUrl?.trim() || null,
        portfolioUrls: (dto.portfolioUrls || []) as unknown as Prisma.InputJsonValue,
        isAvailable: dto.isAvailable ?? true,
        availabilityNote: dto.availabilityNote?.trim() || null,
        minBudgetInr:
          dto.minBudgetInr !== undefined && dto.minBudgetInr !== null
            ? new Prisma.Decimal(dto.minBudgetInr.toFixed(2))
            : null,
        maxBudgetInr:
          dto.maxBudgetInr !== undefined && dto.maxBudgetInr !== null
            ? new Prisma.Decimal(dto.maxBudgetInr.toFixed(2))
            : null,
        isPublished: false, // Requires moderation or explicit profile publish after review
        verificationStatus: ProviderVerificationStatus.PENDING,
        listingTier: ProviderListingTier.FREE,
      },
      include: { services: true, verificationDocs: { where: { deletedAt: null } } },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'SERVICE_PROVIDER_ONBOARDED',
      entityType: 'ServiceProvider',
      entityId: created.id,
      metadata: { businessName: created.businessName, primaryCity: created.primaryCity },
    });

    return created;
  }

  async addMyServiceItem(userId: string, dto: CreateProviderServiceItemDto) {
    const provider = await this.prisma.serviceProvider.findFirst({
      where: { ownerUserId: userId, deletedAt: null },
    });
    if (!provider) {
      throw new BadRequestException('Create your provider business profile first');
    }
    const strict = await this.subscriptions.isFeatureEnabled('v2.strictEntitlements');
    if (strict && provider.listingTier === ProviderListingTier.FREE) {
      const count = await this.prisma.providerServiceItem.count({
        where: { providerId: provider.id, isActive: true },
      });
      if (count >= 3) {
        throw new ForbiddenException(
          'Free Business Listing allows up to 3 active service packages.',
        );
      }
    }
    const sortOrder = await this.prisma.providerServiceItem.count({
      where: { providerId: provider.id },
    });
    return this.prisma.providerServiceItem.create({
      data: {
        providerId: provider.id,
        category: dto.category.trim(),
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        startingPriceInr:
          dto.startingPriceInr !== undefined && dto.startingPriceInr !== null
            ? new Prisma.Decimal(dto.startingPriceInr.toFixed(2))
            : null,
        pricingUnit: dto.pricingUnit?.trim() || 'Per Event',
        sortOrder: sortOrder + 1,
      },
    });
  }

  async deleteMyServiceItem(userId: string, serviceId: string) {
    const item = await this.prisma.providerServiceItem.findFirst({
      where: { id: serviceId, provider: { ownerUserId: userId, deletedAt: null } },
    });
    if (!item) {
      throw new NotFoundException('Service package not found');
    }
    await this.prisma.providerServiceItem.delete({ where: { id: item.id } });
    return { deleted: true, id: item.id };
  }

  async uploadVerificationDoc(
    userId: string,
    file: Express.Multer.File,
    title?: string,
    docType?: string,
  ) {
    const provider = await this.prisma.serviceProvider.findFirst({
      where: { ownerUserId: userId, deletedAt: null },
    });
    if (!provider) {
      throw new BadRequestException('Create your provider profile before uploading KYC documents');
    }
    if (!file) {
      throw new BadRequestException('Verification document file is required');
    }
    if (!ALLOWED_PROVIDER_DOC_MIMES.has(file.mimetype)) {
      throw new BadRequestException('Only PDF, JPEG, PNG, and WebP verification documents are accepted');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('Document cannot exceed 10 MB');
    }
    if (!hasValidDocSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('Invalid verification file content');
    }

    const ext =
      file.mimetype === 'application/pdf'
        ? '.pdf'
        : file.mimetype === 'image/png'
          ? '.png'
          : file.mimetype === 'image/webp'
            ? '.webp'
            : '.jpg';
    const relativeKey = `${provider.id}/${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(this.privateProviderDocsRoot, relativeKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, file.buffer);

    return this.prisma.providerVerificationDoc.create({
      data: {
        providerId: provider.id,
        title: (title || path.basename(file.originalname)).trim().slice(0, 140),
        docType: (docType || 'OTHER').trim().slice(0, 40),
        fileName: path.basename(file.originalname).slice(0, 180),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey: relativeKey,
        uploadedById: userId,
      },
    });
  }

  async readVerificationDocStream(
    docId: string,
    actorUserId: string,
    opts: { allowAdminProviderId?: string } = {},
  ) {
    if (!isValidUuid(docId)) {
      throw new BadRequestException('Invalid document ID');
    }
    const doc = await this.prisma.providerVerificationDoc.findFirst({
      where: {
        id: docId,
        deletedAt: null,
        ...(opts.allowAdminProviderId ? { providerId: opts.allowAdminProviderId } : {}),
      },
      include: { provider: { select: { ownerUserId: true } } },
    });
    if (!doc) {
      throw new NotFoundException('Verification document not found');
    }
    if (!opts.allowAdminProviderId && doc.provider.ownerUserId !== actorUserId) {
      throw new ForbiddenException('Private verification documents are restricted to owner or admins');
    }
    const fullPath = path.resolve(this.privateProviderDocsRoot, doc.storageKey);
    if (!fullPath.startsWith(this.privateProviderDocsRoot)) {
      throw new ForbiddenException('Invalid verification document path');
    }
    const buf = await fs.readFile(fullPath).catch(() => null);
    if (!buf) {
      throw new NotFoundException('Verification document binary missing');
    }
    return { doc, buf };
  }

  async deleteVerificationDoc(userId: string, docId: string) {
    const doc = await this.prisma.providerVerificationDoc.findFirst({
      where: { id: docId, deletedAt: null, provider: { ownerUserId: userId } },
    });
    if (!doc) {
      throw new NotFoundException('Verification document not found');
    }
    await this.prisma.providerVerificationDoc.update({
      where: { id: doc.id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id: doc.id };
  }

  // ==================== ORGANIZER ENQUIRIES & QUOTE SELECTION ====================

  async createEnquiry(user: AuthUser, dto: CreateMarketplaceEnquiryDto) {
    const provider = await this.prisma.serviceProvider.findFirst({
      where: { id: dto.providerId, deletedAt: null },
    });
    if (!provider) {
      throw new NotFoundException('Service provider not found');
    }
    if (
      !provider.isPublished ||
      provider.verificationStatus === ProviderVerificationStatus.SUSPENDED ||
      provider.verificationStatus === ProviderVerificationStatus.REJECTED
    ) {
      throw new ForbiddenException(
        'This provider is suspended or unavailable and cannot receive new enquiries',
      );
    }

    if (dto.eventId) {
      await this.assertEventVendorManageAccess(dto.eventId, user.id);
    }

    const organizerRecord = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { fullName: true, email: true, phone: true },
    });

    const shareConsent = Boolean(dto.shareContactConsent);
    const created = await this.prisma.marketplaceEnquiry.create({
      data: {
        providerId: provider.id,
        organizerUserId: user.id,
        eventId: dto.eventId || null,
        eventTitle: dto.eventTitle.trim(),
        eventType: dto.eventType ?? EventTypeSlug.WEDDING,
        eventDate: dto.eventDate ? new Date(dto.eventDate) : null,
        eventCity: dto.eventCity.trim(),
        guestEstimate: dto.guestEstimate ?? null,
        budgetMinInr:
          dto.budgetMinInr !== undefined && dto.budgetMinInr !== null
            ? new Prisma.Decimal(dto.budgetMinInr.toFixed(2))
            : null,
        budgetMaxInr:
          dto.budgetMaxInr !== undefined && dto.budgetMaxInr !== null
            ? new Prisma.Decimal(dto.budgetMaxInr.toFixed(2))
            : null,
        requirements: dto.requirements.trim(),
        shareContactConsent: shareConsent,
        // Strictly share contact ONLY when explicit consent is granted
        organizerContactName: shareConsent ? organizerRecord?.fullName || user.email : null,
        organizerContactEmail: shareConsent ? organizerRecord?.email || user.email : null,
        organizerContactPhone: shareConsent
          ? dto.contactPhone?.trim() || organizerRecord?.phone || null
          : null,
        status: MarketplaceEnquiryStatus.PENDING,
      },
      include: {
        provider: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            primaryCity: true,
            verificationStatus: true,
            isSponsored: true,
          },
        },
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      eventId: dto.eventId || undefined,
      action: 'MARKETPLACE_ENQUIRY_CREATED',
      entityType: 'MarketplaceEnquiry',
      entityId: created.id,
      metadata: {
        providerId: provider.id,
        shareContactConsent: shareConsent,
      },
    });

    return {
      ...created,
      budgetMinInr: created.budgetMinInr !== null ? Number(created.budgetMinInr) : null,
      budgetMaxInr: created.budgetMaxInr !== null ? Number(created.budgetMaxInr) : null,
    };
  }

  async listOrganizerEnquiries(userId: string) {
    const rows = await this.prisma.marketplaceEnquiry.findMany({
      where: { organizerUserId: userId },
      include: {
        provider: {
          select: {
            id: true,
            businessName: true,
            slug: true,
            primaryCity: true,
            categories: true,
            verificationStatus: true,
            isSponsored: true,
          },
        },
        event: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      ...r,
      budgetMinInr: r.budgetMinInr !== null ? Number(r.budgetMinInr) : null,
      budgetMaxInr: r.budgetMaxInr !== null ? Number(r.budgetMaxInr) : null,
      quotedAmountInr: r.quotedAmountInr !== null ? Number(r.quotedAmountInr) : null,
    }));
  }

  async selectEnquiryForEvent(
    enquiryId: string,
    userId: string,
    dto: SelectProviderToEventDto,
  ) {
    if (!isValidUuid(enquiryId)) {
      throw new BadRequestException('Invalid enquiry ID');
    }
    const enquiry = await this.prisma.marketplaceEnquiry.findFirst({
      where: { id: enquiryId, organizerUserId: userId },
      include: { provider: true },
    });
    if (!enquiry) {
      throw new NotFoundException('Marketplace enquiry not found for your account');
    }
    await this.assertEventVendorManageAccess(dto.eventId, userId);

    const category =
      dto.category?.trim() || enquiry.provider.categories[0] || 'Vendor Service';

    if (dto.eventFunctionId) {
      const fn = await this.prisma.eventFunction.findFirst({
        where: { id: dto.eventFunctionId, eventId: dto.eventId, deletedAt: null },
        select: { id: true },
      });
      if (!fn) {
        throw new BadRequestException('Selected function does not belong to target event');
      }
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Prevent duplicate EventVendor records for the same provider in the same event
      const existingVendor = await tx.eventVendor.findFirst({
        where: {
          eventId: dto.eventId,
          marketplaceProviderId: enquiry.providerId,
          deletedAt: null,
        },
      });

      const vendorStatus =
        enquiry.quotedAmountInr !== null ? EventVendorStatus.QUOTED : EventVendorStatus.SHORTLISTED;

      const eventVendor = existingVendor
        ? await tx.eventVendor.update({
            where: { id: existingVendor.id },
            data: {
              ...(enquiry.quotedAmountInr !== null ? { quotedAmount: enquiry.quotedAmountInr } : {}),
              ...(existingVendor.status === EventVendorStatus.SHORTLISTED &&
              enquiry.quotedAmountInr !== null
                ? { status: EventVendorStatus.QUOTED }
                : {}),
              ...(dto.eventFunctionId ? { eventFunctionId: dto.eventFunctionId } : {}),
              contractNotes:
                existingVendor.contractNotes ||
                enquiry.quoteScope ||
                `Linked from Marketplace enquiry (${enquiry.id.slice(0, 8)})`,
            },
          })
        : await tx.eventVendor.create({
            data: {
              id: crypto.randomUUID(),
              eventId: dto.eventId,
              eventFunctionId: dto.eventFunctionId || null,
              marketplaceProviderId: enquiry.providerId,
              vendorName: enquiry.provider.businessName,
              category,
              contactPerson: enquiry.provider.contactName,
              phone: enquiry.provider.contactPhone,
              email: enquiry.provider.contactEmail,
              city: enquiry.provider.primaryCity,
              status: vendorStatus,
              quotedAmount: enquiry.quotedAmountInr,
              currency: enquiry.quoteCurrency || 'INR',
              contractNotes:
                enquiry.quoteScope ||
                `Linked from Marketplace enquiry (${enquiry.id.slice(0, 8)})`,
            },
          });

      if (dto.eventFunctionId) {
        const existingLink = await tx.eventVendorFunction.findUnique({
          where: {
            eventVendorId_eventFunctionId: {
              eventVendorId: eventVendor.id,
              eventFunctionId: dto.eventFunctionId,
            },
          },
        });
        if (!existingLink) {
          await tx.eventVendorFunction.create({
            data: {
              id: crypto.randomUUID(),
              eventId: dto.eventId,
              eventVendorId: eventVendor.id,
              eventFunctionId: dto.eventFunctionId,
            },
          });
        }
      }

      const updatedEnquiry = await tx.marketplaceEnquiry.update({
        where: { id: enquiry.id },
        data: {
          eventId: dto.eventId,
          status: MarketplaceEnquiryStatus.SELECTED,
          linkedEventVendorId: eventVendor.id,
          selectedAt: new Date(),
        },
      });

      // Strictly DO NOT auto-create Expense or PaymentRecord entries
      return {
        enquiry: updatedEnquiry,
        eventVendor: {
          ...eventVendor,
          quotedAmount: eventVendor.quotedAmount !== null ? Number(eventVendor.quotedAmount) : null,
          agreedAmount: eventVendor.agreedAmount !== null ? Number(eventVendor.agreedAmount) : null,
        },
        deduplicated: Boolean(existingVendor),
      };
    });

    await this.audit.log({
      actorUserId: userId,
      eventId: dto.eventId,
      action: 'MARKETPLACE_PROVIDER_LINKED_TO_EVENT',
      entityType: 'EventVendor',
      entityId: result.eventVendor.id,
      metadata: {
        enquiryId: enquiry.id,
        providerId: enquiry.providerId,
        deduplicated: result.deduplicated,
      },
    });

    return result;
  }

  // ==================== PROVIDER LEAD INBOX & QUOTE RESPONSES ====================

  async listProviderEnquiries(userId: string) {
    const provider = await this.prisma.serviceProvider.findFirst({
      where: { ownerUserId: userId, deletedAt: null },
    });
    if (!provider) {
      return [];
    }
    const rows = await this.prisma.marketplaceEnquiry.findMany({
      where: { providerId: provider.id },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      ...r,
      budgetMinInr: r.budgetMinInr !== null ? Number(r.budgetMinInr) : null,
      budgetMaxInr: r.budgetMaxInr !== null ? Number(r.budgetMaxInr) : null,
      quotedAmountInr: r.quotedAmountInr !== null ? Number(r.quotedAmountInr) : null,
      // Double defense-in-depth: never return organizer contact info if consent is false
      organizerContactName: r.shareContactConsent ? r.organizerContactName : null,
      organizerContactEmail: r.shareContactConsent ? r.organizerContactEmail : null,
      organizerContactPhone: r.shareContactConsent ? r.organizerContactPhone : null,
    }));
  }

  async respondToEnquiry(
    enquiryId: string,
    userId: string,
    dto: RespondMarketplaceEnquiryDto,
  ) {
    if (!isValidUuid(enquiryId)) {
      throw new BadRequestException('Invalid enquiry ID');
    }
    const enquiry = await this.prisma.marketplaceEnquiry.findFirst({
      where: { id: enquiryId },
      include: { provider: { select: { id: true, ownerUserId: true } } },
    });
    if (!enquiry) {
      throw new NotFoundException('Enquiry not found');
    }
    if (enquiry.provider.ownerUserId !== userId) {
      throw new ForbiddenException('You can only respond to enquiries for your own business profile');
    }
    if (
      dto.status !== MarketplaceEnquiryStatus.ACCEPTED &&
      dto.status !== MarketplaceEnquiryStatus.DECLINED &&
      dto.status !== MarketplaceEnquiryStatus.QUOTED
    ) {
      throw new BadRequestException('Provider response status must be ACCEPTED, DECLINED, or QUOTED');
    }

    const updated = await this.prisma.marketplaceEnquiry.update({
      where: { id: enquiry.id },
      data: {
        status: dto.status,
        providerResponseNote: dto.providerResponseNote?.trim() || null,
        quotedAmountInr:
          dto.quotedAmountInr !== undefined && dto.quotedAmountInr !== null
            ? new Prisma.Decimal(dto.quotedAmountInr.toFixed(2))
            : enquiry.quotedAmountInr,
        quoteCurrency: dto.quoteCurrency?.trim().toUpperCase() || 'INR',
        quoteScope: dto.quoteScope?.trim() || enquiry.quoteScope,
        quoteValidUntil: dto.quoteValidUntil ? new Date(dto.quoteValidUntil) : enquiry.quoteValidUntil,
        respondedAt: new Date(),
      },
    });

    await this.audit.log({
      actorUserId: userId,
      action: 'MARKETPLACE_ENQUIRY_RESPONDED',
      entityType: 'MarketplaceEnquiry',
      entityId: updated.id,
      metadata: {
        providerId: enquiry.provider.id,
        status: updated.status,
        quotedAmountInr: updated.quotedAmountInr ? Number(updated.quotedAmountInr) : null,
      },
    });

    return {
      ...updated,
      quotedAmountInr: updated.quotedAmountInr !== null ? Number(updated.quotedAmountInr) : null,
    };
  }

  // ==================== SUPER ADMIN KYC VERIFICATION & MODERATION ====================

  async listProvidersForAdmin(params: { status?: string; q?: string }) {
    const q = (params.q || '').trim().toLowerCase();
    const providers = await this.prisma.serviceProvider.findMany({
      where: {
        deletedAt: null,
        ...(params.status ? { verificationStatus: params.status as ProviderVerificationStatus } : {}),
      },
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
        verificationDocs: { where: { deletedAt: null } },
        _count: { select: { enquiries: true, services: true } },
      },
      orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
    });
    const filtered = q
      ? providers.filter(
          (p) =>
            p.businessName.toLowerCase().includes(q) ||
            p.primaryCity.toLowerCase().includes(q) ||
            p.owner.email.toLowerCase().includes(q),
        )
      : providers;

    return filtered.map((p) => ({
      ...p,
      minBudgetInr: p.minBudgetInr !== null ? Number(p.minBudgetInr) : null,
      maxBudgetInr: p.maxBudgetInr !== null ? Number(p.maxBudgetInr) : null,
    }));
  }

  async moderateProvider(providerId: string, actorUserId: string, dto: ModerateProviderDto) {
    if (!isValidUuid(providerId)) {
      throw new BadRequestException('Invalid provider ID');
    }
    const existing = await this.prisma.serviceProvider.findFirst({
      where: { id: providerId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Service provider not found');
    }

    const nextVerification = dto.verificationStatus ?? existing.verificationStatus;
    const isBlockedState =
      nextVerification === ProviderVerificationStatus.SUSPENDED ||
      nextVerification === ProviderVerificationStatus.REJECTED;

    if (dto.isPublished === true && isBlockedState) {
      throw new BadRequestException(
        `Cannot publish a provider whose verification status is ${nextVerification}`,
      );
    }

    const nextPublished = isBlockedState ? false : (dto.isPublished ?? existing.isPublished);

    const updated = await this.prisma.serviceProvider.update({
      where: { id: providerId },
      data: {
        verificationStatus: nextVerification,
        ...(dto.verificationNotes !== undefined
          ? { verificationNotes: dto.verificationNotes?.trim() || null }
          : {}),
        ...(dto.verificationStatus === ProviderVerificationStatus.VERIFIED
          ? { verifiedAt: new Date(), verifiedById: actorUserId }
          : {}),
        isPublished: nextPublished,
        // Notice: isSponsored / listingTier NEVER alters verificationStatus!
        ...(dto.isSponsored !== undefined ? { isSponsored: dto.isSponsored } : {}),
        ...(dto.listingTier !== undefined ? { listingTier: dto.listingTier } : {}),
      },
    });

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_PROVIDER_MODERATED',
      entityType: 'ServiceProvider',
      entityId: providerId,
      metadata: {
        verificationStatus: updated.verificationStatus,
        isPublished: updated.isPublished,
        isSponsored: updated.isSponsored,
        listingTier: updated.listingTier,
      },
    });

    return updated;
  }
}

@ApiTags('Public Marketplace')
@Controller('public/marketplace')
export class PublicMarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get('providers')
  @ApiOperation({ summary: 'Public marketplace discovery & search for verified/published providers' })
  search(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('city') city?: string,
    @Query('verifiedOnly') verifiedOnly?: string,
    @Query('budgetMax') budgetMax?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.marketplaceService.searchPublicProviders({
      q,
      category,
      city,
      verifiedOnly,
      budgetMax,
      page,
      limit,
    });
  }

  @Get('providers/:slug')
  @ApiOperation({ summary: 'Public service provider profile detail' })
  getBySlug(@Param('slug') slug: string) {
    return this.marketplaceService.getPublicProviderBySlug(slug);
  }
}

@ApiTags('Marketplace (Organizer & Provider)')
@Controller('marketplace')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get('my/provider')
  @ApiOperation({ summary: 'Get authenticated provider profile, services & private KYC docs' })
  getMyProvider(@CurrentUser() user: AuthUser) {
    return this.marketplaceService.getMyProvider(user.id);
  }

  @Post('my/provider')
  @ApiOperation({ summary: 'Create or update authenticated provider business profile' })
  upsertMyProvider(@CurrentUser() user: AuthUser, @Body() dto: UpsertProviderProfileDto) {
    return this.marketplaceService.upsertMyProvider(user, dto);
  }

  @Post('my/provider/services')
  @ApiOperation({ summary: 'Add a service package with indicative INR pricing' })
  addService(@CurrentUser() user: AuthUser, @Body() dto: CreateProviderServiceItemDto) {
    return this.marketplaceService.addMyServiceItem(user.id, dto);
  }

  @Delete('my/provider/services/:serviceId')
  @ApiOperation({ summary: 'Remove a service package' })
  deleteService(@CurrentUser() user: AuthUser, @Param('serviceId') serviceId: string) {
    return this.marketplaceService.deleteMyServiceItem(user.id, serviceId);
  }

  @Post('my/provider/documents')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload private provider verification KYC document (never public)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadVerificationDoc(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('docType') docType?: string,
  ) {
    return this.marketplaceService.uploadVerificationDoc(user.id, file, title, docType);
  }

  @Get('my/provider/documents/:docId/download')
  @ApiOperation({ summary: 'Download own private verification document' })
  async downloadMyDoc(
    @Param('docId') docId: string,
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { doc, buf } = await this.marketplaceService.readVerificationDocStream(docId, user.id);
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${doc.fileName.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return new StreamableFile(buf);
  }

  @Delete('my/provider/documents/:docId')
  @ApiOperation({ summary: 'Soft-delete a private verification document' })
  deleteMyDoc(@Param('docId') docId: string, @CurrentUser() user: AuthUser) {
    return this.marketplaceService.deleteVerificationDoc(user.id, docId);
  }

  @Get('my/enquiries')
  @ApiOperation({ summary: 'List enquiries sent by current organizer & quotes received' })
  listMyEnquiries(@CurrentUser() user: AuthUser) {
    return this.marketplaceService.listOrganizerEnquiries(user.id);
  }

  @Post('enquiries')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Send a consent-scoped marketplace enquiry to a published provider' })
  createEnquiry(@CurrentUser() user: AuthUser, @Body() dto: CreateMarketplaceEnquiryDto) {
    return this.marketplaceService.createEnquiry(user, dto);
  }

  @Post('enquiries/:enquiryId/select')
  @ApiOperation({ summary: 'Select quoted/shortlisted provider & link cleanly to EventVendor without duplication' })
  selectEnquiry(
    @Param('enquiryId') enquiryId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SelectProviderToEventDto,
  ) {
    return this.marketplaceService.selectEnquiryForEvent(enquiryId, user.id, dto);
  }

  @Get('provider/enquiries')
  @ApiOperation({ summary: 'List enquiries received by authenticated provider business' })
  listProviderEnquiries(@CurrentUser() user: AuthUser) {
    return this.marketplaceService.listProviderEnquiries(user.id);
  }

  @Patch('provider/enquiries/:enquiryId/respond')
  @ApiOperation({ summary: 'Accept, decline, or issue formal quote on a provider enquiry' })
  respondEnquiry(
    @Param('enquiryId') enquiryId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RespondMarketplaceEnquiryDto,
  ) {
    return this.marketplaceService.respondToEnquiry(enquiryId, user.id, dto);
  }
}

@ApiTags('Super Admin Marketplace')
@Controller('super-admin/marketplace')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
@ApiBearerAuth()
export class SuperAdminMarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get('providers')
  @ApiOperation({ summary: 'List all service providers for KYC review & moderation' })
  listProviders(@Query('status') status?: string, @Query('q') q?: string) {
    return this.marketplaceService.listProvidersForAdmin({ status, q });
  }

  @Patch('providers/:providerId/moderate')
  @ApiOperation({ summary: 'Verify, reject, suspend, publish, or toggle clearly-labelled Sponsored status' })
  moderate(
    @Param('providerId') providerId: string,
    @CurrentUser() actor: AuthUser,
    @Body() dto: ModerateProviderDto,
  ) {
    return this.marketplaceService.moderateProvider(providerId, actor.id, dto);
  }

  @Get('providers/:providerId/documents/:docId/download')
  @ApiOperation({ summary: 'Download provider KYC document for Super Admin verification review' })
  async downloadForAdmin(
    @Param('providerId') providerId: string,
    @Param('docId') docId: string,
    @CurrentUser() actor: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { doc, buf } = await this.marketplaceService.readVerificationDocStream(docId, actor.id, {
      allowAdminProviderId: providerId,
    });
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${doc.fileName.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return new StreamableFile(buf);
  }
}

@Module({
  controllers: [
    PublicMarketplaceController,
    MarketplaceController,
    SuperAdminMarketplaceController,
  ],
  providers: [MarketplaceService],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
