import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  GoneException,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AgencyClientStatus,
  BudgetServiceTier,
  EventMemberRole,
  EventOperationalStatus,
  EventStatus,
  EventTypeSlug,
  EventVendorStatus,
  OrganizationMembershipStatus,
  OrganizationRole,
  OrganizationStatus,
  PaymentRecordStatus,
  PaymentRecordType,
  Prisma,
  RateUnitType,
  RequirementStatus,
  RsvpStatus,
  TaskPriority,
  TaskStatus,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import {
  ALL_COLLABORATOR_PERMISSIONS,
  AgencyTemplatePayload,
  CLIENT_PORTAL_SECTIONS,
  CollaboratorPermission,
  OrganizationCapabilities,
  getDefaultEnvelopeDesignConfig,
  getDefaultEventPermissionsForOrgRole,
  getDefaultHinduWeddingCardConfig,
  getOrganizationRoleCapabilities,
  getStandardThemeFonts,
  getStandardThemePalette,
  normalizeGuestExperienceConfig,
  sanitizeAgencySlug,
  STANDARD_THEME_SLUG,
  suggestEventSlug,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  generateSecureToken,
  hashTokenWithPepper,
  isValidUuid,
} from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

const ALLOWED_DOC_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function hasValidClientDocSignature(buffer: Buffer, mimeType: string): boolean {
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

class CreateOrganizationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  slug?: string;

  @IsString()
  @IsOptional()
  @MaxLength(600)
  description?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  brandColor?: string;
}

class UpdateOrganizationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(600)
  description?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  city?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  brandColor?: string | null;

  @IsEnum(OrganizationStatus)
  @IsOptional()
  status?: OrganizationStatus;
}

class InviteOrgMemberDto {
  @IsEmail()
  email!: string;

  @IsEnum(OrganizationRole)
  role!: OrganizationRole;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  permissions?: string[];
}

class UpdateOrgMemberDto {
  @IsEnum(OrganizationRole)
  @IsOptional()
  role?: OrganizationRole;

  @IsEnum(OrganizationMembershipStatus)
  @IsOptional()
  status?: OrganizationMembershipStatus;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  permissions?: string[];
}

class AssignEventMemberDto {
  @IsUUID()
  memberId!: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  permissions?: string[];

  @IsBoolean()
  @IsOptional()
  setAsLeadManager?: boolean;
}

class CreateAgencyClientDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;

  @IsString()
  @IsOptional()
  @MaxLength(140)
  companyName?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  primaryContactName!: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  city?: string;

  @IsEnum(AgencyClientStatus)
  @IsOptional()
  status?: AgencyClientStatus;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  requirementsSummary?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  internalNotes?: string;
}

class UpdateAgencyClientDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(140)
  companyName?: string | null;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @IsOptional()
  primaryContactName?: string;

  @IsEmail()
  @IsOptional()
  email?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  phone?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  city?: string | null;

  @IsEnum(AgencyClientStatus)
  @IsOptional()
  status?: AgencyClientStatus;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  requirementsSummary?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  internalNotes?: string | null;
}

class CreateAgencyTemplateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;

  @IsString()
  @IsOptional()
  @MaxLength(600)
  description?: string;

  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  traditionCode?: string;

  @IsUUID()
  @IsOptional()
  sourceEventId?: string;

  @IsObject()
  @IsOptional()
  templatePayload?: AgencyTemplatePayload;
}

class InstantiateAgencyTemplateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  title!: string;

  @IsDateString()
  mainEventDate!: string;

  @IsUUID()
  @IsOptional()
  clientId?: string;

  @IsUUID()
  @IsOptional()
  leadManagerId?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  primaryVenueName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  honoreePrimaryName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  honoreeSecondaryName?: string;
}

class CreateClientPortalDto {
  @IsUUID()
  eventId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  label!: string;

  @IsArray()
  @IsString({ each: true })
  allowedSections!: string[];

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  approvedSummaryNote?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  @IsOptional()
  expiresInDays?: number;
}

class UpdateClientPortalDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @IsOptional()
  label?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  allowedSections?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  approvedSummaryNote?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  @IsOptional()
  expiresInDays?: number;

  @IsBoolean()
  @IsOptional()
  isRevoked?: boolean;
}

class AttachPersonalEventDto {
  @IsUUID()
  @IsOptional()
  clientId?: string;

  @IsUUID()
  @IsOptional()
  leadManagerId?: string;
}

@Injectable()
export class OrganizationsService {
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

  private get privateDocsRoot(): string {
    return path.resolve(process.cwd(), '.private-client-docs');
  }

  private async assertOrgMember(
    orgId: string,
    userId: string,
    capabilityCheck?: (caps: OrganizationCapabilities) => boolean,
  ) {
    if (!isValidUuid(orgId)) {
      throw new BadRequestException('Invalid organization ID');
    }
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
    });
    if (!org || org.status !== OrganizationStatus.ACTIVE) {
      throw new ForbiddenException('Organization is unavailable or suspended');
    }
    const member = await this.prisma.organizationMember.findFirst({
      where: {
        organizationId: orgId,
        userId,
        status: OrganizationMembershipStatus.ACTIVE,
      },
    });
    if (!member) {
      throw new ForbiddenException('Active organization membership is required');
    }
    const capabilities = getOrganizationRoleCapabilities(member.role);
    if (capabilityCheck && !capabilityCheck(capabilities)) {
      throw new ForbiddenException(
        `Your organization role (${member.role}) is not permitted for this action`,
      );
    }
    return { org, member, capabilities };
  }

  private async assertOrgEventMemberAccess(orgId: string, eventId: string, userId: string) {
    const ctx = await this.assertOrgMember(orgId, userId);
    if (!isValidUuid(eventId)) {
      throw new BadRequestException('Invalid event ID');
    }
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId: orgId, deletedAt: null },
      include: {
        members: { where: { userId, inviteStatus: 'ACCEPTED' } },
      },
    });
    if (!event) {
      throw new NotFoundException('Event not found inside this organization');
    }
    const isAdminOrOwner =
      ctx.member.role === OrganizationRole.OWNER ||
      ctx.member.role === OrganizationRole.ADMIN;
    if (!isAdminOrOwner && event.members.length === 0) {
      throw new ForbiddenException(
        'You must be assigned to this event in addition to your organization membership',
      );
    }
    return { ...ctx, event, eventMember: event.members[0] || null };
  }

  async listMyOrganizations(user: AuthUser) {
    const memberships = await this.prisma.organizationMember.findMany({
      where: {
        userId: user.id,
        status: OrganizationMembershipStatus.ACTIVE,
        organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
      },
      include: {
        organization: {
          include: {
            _count: {
              select: {
                members: { where: { status: OrganizationMembershipStatus.ACTIVE } },
                clients: { where: { deletedAt: null } },
                events: { where: { deletedAt: null } },
                templates: { where: { deletedAt: null } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const pendingInvites = await this.prisma.organizationMember.findMany({
      where: {
        invitedEmail: user.email.toLowerCase(),
        status: OrganizationMembershipStatus.INVITED,
        organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
      },
      include: {
        organization: { select: { id: true, name: true, slug: true, city: true } },
      },
    });

    const organizations = await Promise.all(
      memberships.map(async (m) => {
        const ownerEnt = await this.subscriptions.resolveEntitlements(m.organization.createdById);
        return {
          id: m.organization.id,
          name: m.organization.name,
          slug: m.organization.slug,
          description: m.organization.description,
          website: m.organization.website,
          city: m.organization.city,
          brandColor: m.organization.brandColor,
          status: m.organization.status,
          role: m.role,
          capabilities: getOrganizationRoleCapabilities(m.role),
          counts: m.organization._count,
          entitlements: {
            planCode: ownerEnt.effectivePlanCode,
            planDisplayName: ownerEnt.limits.displayName,
            maxActiveEvents: ownerEnt.limits.maxActiveEvents,
            maxSeats: ownerEnt.limits.maxCollaborators,
            allowAdvancedReports: ownerEnt.limits.allowAdvancedReports,
            allowCustomSlug: ownerEnt.limits.allowCustomSlug,
          },
        };
      }),
    );

    return {
      organizations,
      pendingInvites: pendingInvites.map((inv) => ({
        memberId: inv.id,
        role: inv.role,
        invitedAt: inv.invitedAt,
        organization: inv.organization,
      })),
    };
  }

  async createOrganization(user: AuthUser, dto: CreateOrganizationDto) {
    const rawSlug = sanitizeAgencySlug(dto.slug || dto.name);
    if (!rawSlug || rawSlug.length < 3) {
      throw new BadRequestException(
        'Organization URL slug must contain at least 3 lowercase alphanumeric characters',
      );
    }

    let finalSlug = rawSlug;
    const existingSlug = await this.prisma.organization.findUnique({
      where: { slug: finalSlug },
      select: { id: true },
    });
    if (existingSlug) {
      if (dto.slug) {
        throw new ConflictException(`Organization slug "${finalSlug}" is already in use`);
      }
      finalSlug = `${rawSlug}-${crypto.randomInt(100, 999)}`;
    }

    const now = new Date();
    const org = await this.prisma.$transaction(async (tx) => {
      const created = await tx.organization.create({
        data: {
          name: dto.name.trim(),
          slug: finalSlug,
          description: dto.description?.trim() || null,
          website: dto.website?.trim() || null,
          city: dto.city?.trim() || null,
          brandColor: dto.brandColor?.trim() || '#6F1D2C',
          createdById: user.id,
        },
      });
      await tx.organizationMember.create({
        data: {
          organizationId: created.id,
          userId: user.id,
          invitedEmail: user.email.toLowerCase(),
          role: OrganizationRole.OWNER,
          permissions: [...ALL_COLLABORATOR_PERMISSIONS],
          status: OrganizationMembershipStatus.ACTIVE,
          invitedById: user.id,
          acceptedAt: now,
        },
      });
      return created;
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'ORGANIZATION_CREATED',
      entityType: 'Organization',
      entityId: org.id,
      metadata: { name: org.name, slug: org.slug },
    });

    return org;
  }

  async acceptOrgInvitation(memberId: string, user: AuthUser) {
    if (!isValidUuid(memberId)) {
      throw new BadRequestException('Invalid invitation ID');
    }
    const invite = await this.prisma.organizationMember.findUnique({
      where: { id: memberId },
      include: { organization: true },
    });
    if (!invite || invite.invitedEmail.toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException('Organization invitation does not match your account');
    }
    if (invite.status === OrganizationMembershipStatus.REVOKED) {
      throw new ForbiddenException('This organization invitation has been revoked');
    }
    if (invite.status === OrganizationMembershipStatus.ACTIVE) {
      return invite;
    }

    const updated = await this.prisma.organizationMember.update({
      where: { id: memberId },
      data: {
        userId: user.id,
        status: OrganizationMembershipStatus.ACTIVE,
        acceptedAt: new Date(),
      },
      include: { organization: { select: { id: true, name: true, slug: true } } },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'ORGANIZATION_INVITE_ACCEPTED',
      entityType: 'OrganizationMember',
      entityId: updated.id,
      metadata: { organizationId: updated.organizationId, role: updated.role },
    });

    return updated;
  }

  async getOrganizationDetail(orgId: string, user: AuthUser) {
    const { org, member, capabilities } = await this.assertOrgMember(orgId, user.id);
    const ownerEnt = await this.subscriptions.resolveEntitlements(org.createdById);
    const counts = await this.prisma.organization.findUnique({
      where: { id: org.id },
      select: {
        _count: {
          select: {
            members: { where: { status: OrganizationMembershipStatus.ACTIVE } },
            clients: { where: { deletedAt: null } },
            events: { where: { deletedAt: null } },
            templates: { where: { deletedAt: null } },
            portalLinks: { where: { isRevoked: false } },
          },
        },
      },
    });
    return {
      ...org,
      myRole: member.role,
      capabilities,
      counts: counts?._count,
      entitlements: {
        planCode: ownerEnt.effectivePlanCode,
        planDisplayName: ownerEnt.limits.displayName,
        maxActiveEvents: ownerEnt.limits.maxActiveEvents,
        maxSeats: ownerEnt.limits.maxCollaborators,
        allowAdvancedReports: ownerEnt.limits.allowAdvancedReports,
      },
    };
  }

  async updateOrganization(orgId: string, user: AuthUser, dto: UpdateOrganizationDto) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageOrganization);
    const updated = await this.prisma.organization.update({
      where: { id: orgId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.website !== undefined ? { website: dto.website?.trim() || null } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.brandColor !== undefined ? { brandColor: dto.brandColor?.trim() || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
    await this.audit.log({
      actorUserId: user.id,
      action: 'ORGANIZATION_UPDATED',
      entityType: 'Organization',
      entityId: orgId,
    });
    return updated;
  }

  // ==================== MEMBERS & EVENT TEAM ASSIGNMENT ====================

  async listMembers(orgId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id);
    return this.prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: {
        user: { select: { id: true, fullName: true, email: true, profileImage: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async inviteMember(orgId: string, user: AuthUser, dto: InviteOrgMemberDto) {
    const { org } = await this.assertOrgMember(orgId, user.id, (c) => c.canManageMembers);
    const email = dto.email.trim().toLowerCase();

    const strict = await this.subscriptions.isFeatureEnabled('v2.strictEntitlements');
    if (strict) {
      const ownerEnt = await this.subscriptions.resolveEntitlements(org.createdById);
      const activeCount = await this.prisma.organizationMember.count({
        where: {
          organizationId: orgId,
          role: { not: OrganizationRole.OWNER },
          status: { in: [OrganizationMembershipStatus.ACTIVE, OrganizationMembershipStatus.INVITED] },
        },
      });
      if (activeCount >= Math.max(1, ownerEnt.limits.maxCollaborators)) {
        throw new ForbiddenException(
          `Your ${ownerEnt.limits.displayName} plan supports up to ${ownerEnt.limits.maxCollaborators} organization seats.`,
        );
      }
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, fullName: true },
    });

    const existingMember = await this.prisma.organizationMember.findUnique({
      where: { organizationId_invitedEmail: { organizationId: orgId, invitedEmail: email } },
    });

    const permissions =
      dto.permissions && dto.permissions.length > 0
        ? dto.permissions
        : getDefaultEventPermissionsForOrgRole(dto.role);

    if (existingMember) {
      if (existingMember.status === OrganizationMembershipStatus.ACTIVE) {
        throw new ConflictException('User is already an active member of this organization');
      }
      const reactivated = await this.prisma.organizationMember.update({
        where: { id: existingMember.id },
        data: {
          userId: existingUser?.id || existingMember.userId,
          role: dto.role,
          permissions,
          status: existingUser
            ? OrganizationMembershipStatus.ACTIVE
            : OrganizationMembershipStatus.INVITED,
          acceptedAt: existingUser ? new Date() : null,
          revokedAt: null,
        },
        include: { user: { select: { id: true, fullName: true, email: true } } },
      });
      return reactivated;
    }

    const created = await this.prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: existingUser?.id || null,
        invitedEmail: email,
        role: dto.role,
        permissions,
        status: existingUser
          ? OrganizationMembershipStatus.ACTIVE
          : OrganizationMembershipStatus.INVITED,
        invitedById: user.id,
        acceptedAt: existingUser ? new Date() : null,
      },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'ORGANIZATION_MEMBER_INVITED',
      entityType: 'OrganizationMember',
      entityId: created.id,
      metadata: { organizationId: orgId, email, role: dto.role },
    });

    return created;
  }

  async updateMember(
    orgId: string,
    memberId: string,
    user: AuthUser,
    dto: UpdateOrgMemberDto,
  ) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageMembers);
    const target = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId: orgId },
    });
    if (!target) {
      throw new NotFoundException('Organization member not found');
    }

    const nextRole = dto.role ?? target.role;
    const nextStatus = dto.status ?? target.status;

    if (
      target.role === OrganizationRole.OWNER &&
      (nextRole !== OrganizationRole.OWNER || nextStatus !== OrganizationMembershipStatus.ACTIVE)
    ) {
      const otherOwners = await this.prisma.organizationMember.count({
        where: {
          organizationId: orgId,
          id: { not: memberId },
          role: OrganizationRole.OWNER,
          status: OrganizationMembershipStatus.ACTIVE,
        },
      });
      if (otherOwners === 0) {
        throw new BadRequestException(
          'Organization must retain at least one active Owner',
        );
      }
    }

    const updated = await this.prisma.organizationMember.update({
      where: { id: memberId },
      data: {
        ...(dto.role ? { role: dto.role } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.status === OrganizationMembershipStatus.REVOKED
          ? { revokedAt: new Date() }
          : dto.status === OrganizationMembershipStatus.ACTIVE
            ? { revokedAt: null, acceptedAt: target.acceptedAt || new Date() }
            : {}),
        ...(dto.permissions ? { permissions: dto.permissions } : {}),
      },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });

    await this.audit.log({
      actorUserId: user.id,
      action:
        dto.status === OrganizationMembershipStatus.REVOKED
          ? 'ORGANIZATION_MEMBER_REVOKED'
          : 'ORGANIZATION_MEMBER_UPDATED',
      entityType: 'OrganizationMember',
      entityId: memberId,
      metadata: { organizationId: orgId, role: updated.role, status: updated.status },
    });

    return updated;
  }

  async assignMemberToEvent(
    orgId: string,
    eventId: string,
    user: AuthUser,
    dto: AssignEventMemberDto,
  ) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canAssignEventTeam);
    if (!isValidUuid(eventId)) {
      throw new BadRequestException('Invalid event ID');
    }
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId: orgId, deletedAt: null },
    });
    if (!event) {
      throw new NotFoundException('Event not found inside this organization');
    }
    const orgMember = await this.prisma.organizationMember.findFirst({
      where: {
        id: dto.memberId,
        organizationId: orgId,
        status: OrganizationMembershipStatus.ACTIVE,
      },
      include: { user: { select: { id: true, email: true, fullName: true } } },
    });
    if (!orgMember || !orgMember.userId || !orgMember.user) {
      throw new BadRequestException(
        'Selected team member must have an active user account in this organization',
      );
    }

    const perms =
      dto.permissions && dto.permissions.length > 0
        ? dto.permissions
        : getDefaultEventPermissionsForOrgRole(orgMember.role);

    const assigned = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.eventMember.findUnique({
        where: {
          eventId_invitedEmail: {
            eventId: event.id,
            invitedEmail: orgMember.user!.email.toLowerCase(),
          },
        },
      });
      const memberRecord = existing
        ? await tx.eventMember.update({
            where: { id: existing.id },
            data: {
              userId: orgMember.userId,
              role: EventMemberRole.COLLABORATOR,
              permissions: perms,
              inviteStatus: 'ACCEPTED',
              acceptedAt: existing.acceptedAt || new Date(),
            },
          })
        : await tx.eventMember.create({
            data: {
              eventId: event.id,
              userId: orgMember.userId,
              invitedEmail: orgMember.user!.email.toLowerCase(),
              role: EventMemberRole.COLLABORATOR,
              permissions: perms,
              inviteStatus: 'ACCEPTED',
              acceptedAt: new Date(),
            },
          });

      if (dto.setAsLeadManager) {
        await tx.event.update({
          where: { id: event.id },
          data: { leadManagerId: orgMember.userId },
        });
      }
      return memberRecord;
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'ORGANIZATION_EVENT_MEMBER_ASSIGNED',
      entityType: 'EventMember',
      entityId: assigned.id,
      eventId: event.id,
      metadata: { organizationId: orgId, orgMemberId: orgMember.id, permissions: perms },
    });

    return assigned;
  }

  // ==================== CLIENT DIRECTORY & PRIVATE DOCUMENTS ====================

  async listClients(orgId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id);
    return this.prisma.agencyClient.findMany({
      where: { organizationId: orgId, deletedAt: null },
      include: {
        _count: {
          select: {
            events: { where: { deletedAt: null } },
            documents: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createClient(orgId: string, user: AuthUser, dto: CreateAgencyClientDto) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClients);
    const client = await this.prisma.agencyClient.create({
      data: {
        organizationId: orgId,
        name: dto.name.trim(),
        companyName: dto.companyName?.trim() || null,
        primaryContactName: dto.primaryContactName.trim(),
        email: dto.email?.trim().toLowerCase() || null,
        phone: dto.phone?.trim() || null,
        city: dto.city?.trim() || null,
        status: dto.status ?? AgencyClientStatus.ACTIVE,
        requirementsSummary: dto.requirementsSummary?.trim() || null,
        internalNotes: dto.internalNotes?.trim() || null,
        createdById: user.id,
      },
    });
    await this.audit.log({
      actorUserId: user.id,
      action: 'AGENCY_CLIENT_CREATED',
      entityType: 'AgencyClient',
      entityId: client.id,
      metadata: { organizationId: orgId, name: client.name },
    });
    return client;
  }

  async updateClient(
    orgId: string,
    clientId: string,
    user: AuthUser,
    dto: UpdateAgencyClientDto,
  ) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClients);
    const existing = await this.prisma.agencyClient.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Client not found in this organization');
    }
    return this.prisma.agencyClient.update({
      where: { id: clientId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.companyName !== undefined ? { companyName: dto.companyName?.trim() || null } : {}),
        ...(dto.primaryContactName !== undefined
          ? { primaryContactName: dto.primaryContactName.trim() }
          : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim().toLowerCase() || null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.requirementsSummary !== undefined
          ? { requirementsSummary: dto.requirementsSummary?.trim() || null }
          : {}),
        ...(dto.internalNotes !== undefined
          ? { internalNotes: dto.internalNotes?.trim() || null }
          : {}),
      },
    });
  }

  async deleteClient(orgId: string, clientId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClients);
    const existing = await this.prisma.agencyClient.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Client not found in this organization');
    }
    await this.prisma.agencyClient.update({
      where: { id: clientId },
      data: { deletedAt: new Date(), status: AgencyClientStatus.ARCHIVED },
    });
    return { archived: true, id: clientId };
  }

  async listClientDocuments(orgId: string, clientId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id);
    const client = await this.prisma.agencyClient.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!client) {
      throw new NotFoundException('Client not found in this organization');
    }
    return this.prisma.agencyClientDocument.findMany({
      where: { organizationId: orgId, clientId, deletedAt: null },
      include: { uploadedBy: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async uploadClientDocument(
    orgId: string,
    clientId: string,
    user: AuthUser,
    file: Express.Multer.File,
    title?: string,
    category?: string,
    notes?: string,
  ) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClients);
    const client = await this.prisma.agencyClient.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!client) {
      throw new NotFoundException('Client not found in this organization');
    }
    if (!file) {
      throw new BadRequestException('Document file is required');
    }
    if (!ALLOWED_DOC_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Only PDF, JPEG, PNG, and WebP client documents are supported');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('Client document size cannot exceed 10 MB');
    }
    if (!hasValidClientDocSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('Invalid or corrupted document file signature');
    }

    const ext =
      file.mimetype === 'application/pdf'
        ? '.pdf'
        : file.mimetype === 'image/png'
          ? '.png'
          : file.mimetype === 'image/webp'
            ? '.webp'
            : '.jpg';
    const relativeKey = `${orgId}/${clientId}/${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(this.privateDocsRoot, relativeKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, file.buffer);

    return this.prisma.agencyClientDocument.create({
      data: {
        organizationId: orgId,
        clientId,
        title: (title || path.basename(file.originalname)).trim().slice(0, 140),
        category: category?.trim() || 'Agreement',
        fileName: path.basename(file.originalname).slice(0, 180),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey: relativeKey,
        notes: notes?.trim() || null,
        uploadedById: user.id,
      },
    });
  }

  async readClientDocumentStream(orgId: string, clientId: string, docId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id);
    const doc = await this.prisma.agencyClientDocument.findFirst({
      where: { id: docId, clientId, organizationId: orgId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException('Private client document not found');
    }
    const fullPath = path.resolve(this.privateDocsRoot, doc.storageKey);
    if (!fullPath.startsWith(this.privateDocsRoot)) {
      throw new ForbiddenException('Invalid document path');
    }
    const buf = await fs.readFile(fullPath).catch(() => null);
    if (!buf) {
      throw new NotFoundException('Document file missing on storage volume');
    }
    return { doc, buf };
  }

  async deleteClientDocument(orgId: string, clientId: string, docId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClients);
    const doc = await this.prisma.agencyClientDocument.findFirst({
      where: { id: docId, clientId, organizationId: orgId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }
    await this.prisma.agencyClientDocument.update({
      where: { id: doc.id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id: doc.id };
  }

  // ==================== PORTFOLIO, EXPLICIT MIGRATION & TEAM WORKLOAD ====================

  async attachPersonalEvent(
    orgId: string,
    eventId: string,
    user: AuthUser,
    dto: AttachPersonalEventDto,
  ) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageOrganization || c.canCreateEvents);
    if (!isValidUuid(eventId)) {
      throw new BadRequestException('Invalid event ID');
    }
    const ev = await this.prisma.event.findFirst({
      where: { id: eventId, ownerId: user.id, deletedAt: null },
    });
    if (!ev) {
      throw new NotFoundException('Personal event owned by you not found');
    }
    if (ev.organizationId && ev.organizationId !== orgId) {
      throw new ConflictException('Event is already attached to another organization');
    }
    if (dto.clientId) {
      const c = await this.prisma.agencyClient.findFirst({
        where: { id: dto.clientId, organizationId: orgId, deletedAt: null },
      });
      if (!c) throw new BadRequestException('Selected client does not belong to this organization');
    }
    if (dto.leadManagerId) {
      const m = await this.prisma.organizationMember.findFirst({
        where: { organizationId: orgId, userId: dto.leadManagerId, status: OrganizationMembershipStatus.ACTIVE },
      });
      if (!m) throw new BadRequestException('Lead manager must be an active organization member');
    }

    const updated = await this.prisma.event.update({
      where: { id: ev.id },
      data: {
        organizationId: orgId,
        isProfessionalEvent: true,
        clientId: dto.clientId || null,
        leadManagerId: dto.leadManagerId || user.id,
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'PERSONAL_EVENT_ATTACHED_TO_ORG',
      entityType: 'Event',
      entityId: ev.id,
      eventId: ev.id,
      metadata: { organizationId: orgId, clientId: dto.clientId || null },
    });
    return updated;
  }

  async getPortfolio(orgId: string, user: AuthUser) {
    const { org, member, capabilities } = await this.assertOrgMember(orgId, user.id);
    const isAdminOrOwner = capabilities.canViewAllOrgEvents;

    const events = await this.prisma.event.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        ...(isAdminOrOwner
          ? {}
          : {
              members: {
                some: { userId: user.id, inviteStatus: 'ACCEPTED' },
              },
            }),
      },
      include: {
        client: { select: { id: true, name: true, status: true } },
        leadManager: { select: { id: true, fullName: true, email: true } },
        members: {
          where: { userId: user.id, inviteStatus: 'ACCEPTED' },
          select: { permissions: true },
        },
        functions: { where: { deletedAt: null }, select: { id: true, title: true, functionDate: true } },
        planningTasks: {
          where: { deletedAt: null },
          select: { id: true, status: true, dueDate: true, priority: true },
        },
        vendors: {
          where: { deletedAt: null },
          select: { id: true, status: true },
        },
        requirements: {
          select: { id: true, status: true, isRequired: true },
        },
        budgetEstimates: {
          where: { isPrimary: true, deletedAt: null },
          take: 1,
          select: { totalTypical: true },
        },
        expenses: {
          where: { deletedAt: null },
          select: {
            agreedAmount: true,
            quotedAmount: true,
            estimatedAmount: true,
            plannedAmount: true,
            status: true,
            payments: {
              select: { amount: true, paymentType: true, status: true },
            },
          },
        },
      },
      orderBy: [{ mainEventDate: 'asc' }, { startDate: 'asc' }],
    });

    const now = new Date();
    const portfolioEvents = events.map((ev) => {
      const eventPerms = ev.members[0]?.permissions || [];
      const canViewEventFinance =
        capabilities.canViewFinanceRollup ||
        eventPerms.includes(CollaboratorPermission.MANAGE_FINANCE);

      const tasksTotal = ev.planningTasks.length;
      const tasksCompleted = ev.planningTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
      const tasksBlocked = ev.planningTasks.filter((t) => t.status === TaskStatus.BLOCKED).length;
      const overdueTasks = ev.planningTasks.filter(
        (t) =>
          t.dueDate &&
          t.dueDate < now &&
          t.status !== TaskStatus.COMPLETED &&
          t.status !== TaskStatus.CANCELLED,
      ).length;
      const upcomingDeadlines = ev.planningTasks
        .filter(
          (t) =>
            t.dueDate &&
            t.dueDate >= now &&
            t.status !== TaskStatus.COMPLETED &&
            t.status !== TaskStatus.CANCELLED,
        )
        .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime())
        .slice(0, 3)
        .map((t) => t.dueDate!.toISOString());

      const requiredReqs = ev.requirements.filter((r) => r.isRequired && r.status !== RequirementStatus.NOT_APPLICABLE);
      const arrangedReqs = requiredReqs.filter((r) => r.status === RequirementStatus.ARRANGED);
      const readinessPercent =
        requiredReqs.length > 0
          ? Math.round((arrangedReqs.length / requiredReqs.length) * 100)
          : tasksTotal > 0
            ? Math.round((tasksCompleted / tasksTotal) * 100)
            : 100;

      const confirmedVendors = ev.vendors.filter((v) => v.status === EventVendorStatus.CONFIRMED).length;

      let financeSummary: {
        budgetEstimatedInr: number;
        committedInr: number;
        paidInr: number;
      } | null = null;

      if (canViewEventFinance) {
        const budgetEstimatedInr = Number(ev.budgetEstimates[0]?.totalTypical || 0);
        let committedInr = 0;
        let paidInr = 0;
        for (const exp of ev.expenses) {
          if (exp.status !== 'CANCELLED') {
            committedInr += Number(
              exp.agreedAmount ?? exp.quotedAmount ?? exp.estimatedAmount ?? exp.plannedAmount ?? 0,
            );
          }
          for (const p of exp.payments) {
            if (p.status !== PaymentRecordStatus.RECORDED) continue;
            if (p.paymentType === PaymentRecordType.REFUND) paidInr -= Number(p.amount || 0);
            else paidInr += Number(p.amount || 0);
          }
        }
        financeSummary = {
          budgetEstimatedInr: Number(budgetEstimatedInr.toFixed(2)),
          committedInr: Number(committedInr.toFixed(2)),
          paidInr: Number(paidInr.toFixed(2)),
        };
      }

      return {
        id: ev.id,
        slug: ev.slug,
        title: ev.title,
        eventType: ev.eventType,
        traditionCode: ev.traditionCode,
        status: ev.status,
        operationalStatus: ev.operationalStatus,
        mainEventDate: ev.mainEventDate || ev.startDate,
        city: ev.city,
        client: ev.client,
        leadManager: ev.leadManager,
        functionsCount: ev.functions.length,
        tasksTotal,
        tasksCompleted,
        tasksBlocked,
        overdueTasks,
        upcomingDeadlines,
        readinessPercent,
        confirmedVendors,
        totalVendors: ev.vendors.length,
        canViewFinance: canViewEventFinance,
        financeSummary,
      };
    });

    const summary = {
      organizationId: org.id,
      organizationName: org.name,
      myRole: member.role,
      totalEvents: portfolioEvents.length,
      upcomingEvents: portfolioEvents.filter(
        (e) =>
          e.operationalStatus !== EventOperationalStatus.COMPLETED &&
          e.operationalStatus !== EventOperationalStatus.CANCELLED &&
          new Date(e.mainEventDate) >= now,
      ).length,
      totalBlockedTasks: portfolioEvents.reduce((s, e) => s + e.tasksBlocked, 0),
      totalOverdueTasks: portfolioEvents.reduce((s, e) => s + e.overdueTasks, 0),
      totalConfirmedVendors: portfolioEvents.reduce((s, e) => s + e.confirmedVendors, 0),
      aggregateFinance: capabilities.canViewFinanceRollup
        ? {
            budgetEstimatedInr: portfolioEvents.reduce(
              (s, e) => s + (e.financeSummary?.budgetEstimatedInr || 0),
              0,
            ),
            committedInr: portfolioEvents.reduce(
              (s, e) => s + (e.financeSummary?.committedInr || 0),
              0,
            ),
            paidInr: portfolioEvents.reduce(
              (s, e) => s + (e.financeSummary?.paidInr || 0),
              0,
            ),
          }
        : null,
    };

    return { summary, events: portfolioEvents };
  }

  async getTeamWorkload(orgId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id);
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: orgId, status: OrganizationMembershipStatus.ACTIVE },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { role: 'asc' },
    });

    const orgEvents = await this.prisma.event.findMany({
      where: { organizationId: orgId, deletedAt: null },
      select: { id: true, title: true, leadManagerId: true },
    });
    const orgEventIds = orgEvents.map((e) => e.id);

    const tasks = orgEventIds.length
      ? await this.prisma.planningTask.findMany({
          where: { eventId: { in: orgEventIds }, deletedAt: null },
          select: { id: true, assignedUserId: true, status: true, dueDate: true },
        })
      : [];

    const now = new Date();
    return members.map((m) => {
      const uid = m.userId;
      const myTasks = uid ? tasks.filter((t) => t.assignedUserId === uid) : [];
      const leadEvents = uid ? orgEvents.filter((e) => e.leadManagerId === uid) : [];
      return {
        memberId: m.id,
        userId: uid,
        name: m.user?.fullName || m.invitedEmail,
        email: m.user?.email || m.invitedEmail,
        role: m.role,
        leadEventsCount: leadEvents.length,
        leadEventTitles: leadEvents.map((e) => e.title),
        totalAssignedTasks: myTasks.length,
        openTasks: myTasks.filter(
          (t) => t.status !== TaskStatus.COMPLETED && t.status !== TaskStatus.CANCELLED,
        ).length,
        blockedTasks: myTasks.filter((t) => t.status === TaskStatus.BLOCKED).length,
        completedTasks: myTasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
        overdueTasks: myTasks.filter(
          (t) =>
            t.dueDate &&
            t.dueDate < now &&
            t.status !== TaskStatus.COMPLETED &&
            t.status !== TaskStatus.CANCELLED,
        ).length,
      };
    });
  }

  // ==================== REUSABLE AGENCY TEMPLATES ====================

  async listTemplates(orgId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id);
    return this.prisma.agencyTemplate.findMany({
      where: { organizationId: orgId, deletedAt: null },
      include: { createdBy: { select: { id: true, fullName: true } } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createTemplate(orgId: string, user: AuthUser, dto: CreateAgencyTemplateDto) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageTemplates);

    let payload: AgencyTemplatePayload = dto.templatePayload || {
      functions: [],
      checklist: [],
      budgetLines: [],
      vendorSlots: [],
    };
    let eventType = dto.eventType || EventTypeSlug.WEDDING;
    let traditionCode = dto.traditionCode || null;

    if (dto.sourceEventId) {
      const ev = await this.prisma.event.findFirst({
        where: { id: dto.sourceEventId, organizationId: orgId, deletedAt: null },
        include: {
          functions: { where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } },
          planningTasks: {
            where: { deletedAt: null },
            include: { category: { select: { name: true } } },
          },
          budgetEstimates: {
            where: { isPrimary: true },
            take: 1,
            include: { lineItems: true },
          },
          vendors: { where: { deletedAt: null } },
        },
      });
      if (!ev) {
        throw new NotFoundException('Source event not found in this organization');
      }
      eventType = ev.eventType;
      traditionCode = ev.traditionCode || traditionCode;
      const baseMs = (ev.mainEventDate || ev.startDate).getTime();
      const dayMs = 24 * 60 * 60 * 1000;
      payload = {
        functions: ev.functions.map((fn) => ({
          title: fn.title,
          description: fn.description || undefined,
          dressCode: fn.dressCode || undefined,
          offsetDays: Math.round((fn.functionDate.getTime() - baseMs) / dayMs),
          startTime: fn.startTime,
          endTime: fn.endTime || undefined,
        })),
        checklist: ev.planningTasks.map((t) => ({
          category: t.category?.name || 'General Operations',
          title: t.title,
          description: t.description || undefined,
          priority: t.priority,
          offsetDaysBeforeEvent: t.dueDate
            ? Math.max(0, Math.round((baseMs - t.dueDate.getTime()) / dayMs))
            : 14,
        })),
        budgetLines: (ev.budgetEstimates[0]?.lineItems || []).map((li) => ({
          category: li.category,
          itemName: li.label,
          estimatedInr: Number(li.lineTotalTypical || 0),
          notes: li.notes || undefined,
        })),
        vendorSlots: ev.vendors.map((v) => ({
          category: v.category,
          vendorName: v.vendorName,
          quotedInr: v.quotedAmount ? Number(v.quotedAmount) : undefined,
          notes: v.contractNotes || undefined,
        })),
      };
    }

    const template = await this.prisma.agencyTemplate.create({
      data: {
        organizationId: orgId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        eventType,
        traditionCode,
        templatePayload: payload as unknown as Prisma.InputJsonValue,
        createdById: user.id,
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'AGENCY_TEMPLATE_CREATED',
      entityType: 'AgencyTemplate',
      entityId: template.id,
      metadata: { organizationId: orgId, name: template.name },
    });

    return template;
  }

  async deleteTemplate(orgId: string, templateId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageTemplates);
    const tpl = await this.prisma.agencyTemplate.findFirst({
      where: { id: templateId, organizationId: orgId, deletedAt: null },
    });
    if (!tpl) {
      throw new NotFoundException('Agency template not found');
    }
    await this.prisma.agencyTemplate.update({
      where: { id: tpl.id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id: tpl.id };
  }

  async instantiateTemplate(
    orgId: string,
    templateId: string,
    user: AuthUser,
    dto: InstantiateAgencyTemplateDto,
  ) {
    const { org } = await this.assertOrgMember(orgId, user.id, (c) => c.canCreateEvents);
    await this.subscriptions.assertCanCreateEvent(user.id, org.createdById);

    const tpl = await this.prisma.agencyTemplate.findFirst({
      where: { id: templateId, organizationId: orgId, deletedAt: null },
    });
    if (!tpl) {
      throw new NotFoundException('Agency template not found');
    }

    if (dto.clientId) {
      const client = await this.prisma.agencyClient.findFirst({
        where: { id: dto.clientId, organizationId: orgId, deletedAt: null },
      });
      if (!client) throw new BadRequestException('Client does not belong to this organization');
    }
    if (dto.leadManagerId) {
      const mgr = await this.prisma.organizationMember.findFirst({
        where: { organizationId: orgId, userId: dto.leadManagerId, status: OrganizationMembershipStatus.ACTIVE },
      });
      if (!mgr) throw new BadRequestException('Lead manager must be an active organization member');
    }

    // Deep-clone payload so instantiating never mutates original template
    const payload = JSON.parse(
      JSON.stringify(tpl.templatePayload || {}),
    ) as AgencyTemplatePayload;
    const baseDate = new Date(dto.mainEventDate);
    const dayMs = 24 * 60 * 60 * 1000;

    let theme = await this.prisma.invitationTheme.findUnique({
      where: { slug: STANDARD_THEME_SLUG },
    });
    if (!theme) {
      theme = await this.prisma.invitationTheme.findFirst({ where: { isActive: true } });
    }
    if (!theme) {
      throw new BadRequestException('No active invitation theme available');
    }

    const baseSlug = suggestEventSlug({
      primaryName: dto.honoreePrimaryName,
      secondaryName: dto.honoreeSecondaryName,
      title: dto.title,
    });
    const slug = `${baseSlug}-${crypto.randomInt(100, 999)}`;
    const guestConfig = normalizeGuestExperienceConfig(undefined, tpl.eventType);

    const createdEvent = await this.prisma.$transaction(async (tx) => {
      const offsets = (payload.functions || []).map((f) => Number(f.offsetDays || 0));
      const minOffset = offsets.length ? Math.min(0, ...offsets) : 0;
      const maxOffset = offsets.length ? Math.max(0, ...offsets) : 0;

      const event = await tx.event.create({
        data: {
          ownerId: user.id,
          organizationId: orgId,
          clientId: dto.clientId || null,
          leadManagerId: dto.leadManagerId || user.id,
          isProfessionalEvent: true,
          eventType: tpl.eventType,
          traditionCode: tpl.traditionCode,
          slug,
          title: dto.title.trim(),
          hostNames: dto.title.trim(),
          honoreePrimaryName: dto.honoreePrimaryName?.trim() || null,
          honoreeSecondaryName: dto.honoreeSecondaryName?.trim() || null,
          startDate: new Date(baseDate.getTime() + minOffset * dayMs),
          mainEventDate: baseDate,
          endDate: new Date(baseDate.getTime() + maxOffset * dayMs),
          city: dto.city?.trim() || null,
          primaryVenueName: dto.primaryVenueName?.trim() || null,
          status: EventStatus.DRAFT,
          operationalStatus: EventOperationalStatus.PLANNING,
          guestExperienceConfig: guestConfig as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.eventMember.create({
        data: {
          eventId: event.id,
          userId: user.id,
          invitedEmail: user.email.toLowerCase(),
          role: EventMemberRole.OWNER,
          permissions: [...ALL_COLLABORATOR_PERMISSIONS],
          inviteStatus: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });

      await tx.invitationDesign.create({
        data: {
          eventId: event.id,
          themeId: theme!.id,
          headline: 'Celebrate With Us',
          invitationMessage: 'We joyfully invite you to celebrate with us.',
          coupleOrHostNames: dto.title.trim(),
          customPalette: getStandardThemePalette(),
          customFonts: getStandardThemeFonts(),
          draftPayload: {
            envelopeConfig: getDefaultEnvelopeDesignConfig({}),
            hinduCardConfig: getDefaultHinduWeddingCardConfig({}),
          } as unknown as Prisma.InputJsonValue,
        },
      });

      // Functions
      for (let i = 0; i < (payload.functions || []).length; i++) {
        const fn = payload.functions[i];
        await tx.eventFunction.create({
          data: {
            eventId: event.id,
            title: fn.title,
            description: fn.description || null,
            dressCode: fn.dressCode || null,
            functionDate: new Date(baseDate.getTime() + Number(fn.offsetDays || 0) * dayMs),
            startTime: fn.startTime || '18:00',
            endTime: fn.endTime || '22:00',
            sortOrder: i + 1,
          },
        });
      }

      // Checklist categories & tasks
      const categoryCache = new Map<string, string>();
      for (let i = 0; i < (payload.checklist || []).length; i++) {
        const task = payload.checklist[i];
        const catName = (task.category || 'General Operations').trim();
        let catId = categoryCache.get(catName);
        if (!catId) {
          const cat = await tx.planningCategory.create({
            data: {
              eventId: event.id,
              name: catName,
              sortOrder: categoryCache.size + 1,
            },
          });
          catId = cat.id;
          categoryCache.set(catName, catId);
        }
        await tx.planningTask.create({
          data: {
            eventId: event.id,
            categoryId: catId,
            createdById: user.id,
            title: task.title,
            description: task.description || null,
            priority: (task.priority as TaskPriority) || TaskPriority.MEDIUM,
            status: TaskStatus.TODO,
            dueDate: new Date(
              baseDate.getTime() - Number(task.offsetDaysBeforeEvent || 14) * dayMs,
            ),
          },
        });
      }

      // Budget scenario draft
      if ((payload.budgetLines || []).length > 0) {
        const total = payload.budgetLines.reduce(
          (sum, li) => sum + Number(li.estimatedInr || 0),
          0,
        );
        const totalDec = new Prisma.Decimal(total.toFixed(2));
        const zeroDec = new Prisma.Decimal('0.00');
        const est = await tx.budgetEstimate.create({
          data: {
            eventId: event.id,
            createdById: user.id,
            scenarioName: `${tpl.name} Baseline`,
            serviceTier: BudgetServiceTier.STANDARD,
            subtotalMin: totalDec,
            subtotalTypical: totalDec,
            subtotalMax: totalDec,
            contingencyAmount: zeroDec,
            taxAmount: zeroDec,
            totalMin: totalDec,
            totalTypical: totalDec,
            totalMax: totalDec,
            isPrimary: true,
          },
        });
        for (let i = 0; i < payload.budgetLines.length; i++) {
          const li = payload.budgetLines[i];
          const amt = new Prisma.Decimal(Number(li.estimatedInr || 0).toFixed(2));
          await tx.budgetLineItem.create({
            data: {
              estimateId: est.id,
              category: li.category,
              label: li.itemName,
              unitType: RateUnitType.FLAT_EVENT,
              quantity: new Prisma.Decimal('1.00'),
              unitRateMin: amt,
              unitRateTypical: amt,
              unitRateMax: amt,
              lineTotalMin: amt,
              lineTotalTypical: amt,
              lineTotalMax: amt,
              notes: li.notes || null,
              sortOrder: i + 1,
            },
          });
        }
      }

      // Manual Vendor Slots
      for (const vs of payload.vendorSlots || []) {
        await tx.eventVendor.create({
          data: {
            eventId: event.id,
            vendorName: vs.vendorName,
            category: vs.category,
            status: EventVendorStatus.SHORTLISTED,
            quotedAmount: vs.quotedInr ? new Prisma.Decimal(vs.quotedInr.toFixed(2)) : null,
            contractNotes: vs.notes || null,
          },
        });
      }

      await tx.agencyTemplate.update({
        where: { id: tpl.id },
        data: { usageCount: { increment: 1 } },
      });

      return event;
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'AGENCY_TEMPLATE_INSTANTIATED',
      entityType: 'Event',
      entityId: createdEvent.id,
      eventId: createdEvent.id,
      metadata: { organizationId: orgId, templateId: tpl.id },
    });

    return createdEvent;
  }

  // ==================== CLIENT PORTAL (SCOPED & REVOCABLE) ====================

  async listPortals(orgId: string, user: AuthUser) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClientPortal || c.canViewAllOrgEvents);
    return this.prisma.clientPortalLink.findMany({
      where: { organizationId: orgId },
      include: {
        event: { select: { id: true, title: true, slug: true, mainEventDate: true } },
        client: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPortal(orgId: string, user: AuthUser, dto: CreateClientPortalDto) {
    const { event } = await this.assertOrgEventMemberAccess(orgId, dto.eventId, user.id);
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClientPortal);

    const allowedSet = new Set<string>(CLIENT_PORTAL_SECTIONS);
    const sections = Array.from(
      new Set((dto.allowedSections || []).filter((s) => allowedSet.has(s))),
    );
    if (sections.length === 0) {
      sections.push('OVERVIEW');
    }

    const rawToken = `hu_cp_${generateSecureToken(24)}`;
    const tokenHash = hashTokenWithPepper(rawToken, this.pepper);
    const expiresAt = dto.expiresInDays
      ? new Date(Date.now() + dto.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    const portal = await this.prisma.clientPortalLink.create({
      data: {
        organizationId: orgId,
        eventId: event.id,
        clientId: event.clientId || null,
        label: dto.label.trim(),
        tokenHash,
        tokenLast4: rawToken.slice(-4),
        allowedSections: sections,
        approvedSummaryNote: dto.approvedSummaryNote?.trim() || null,
        expiresAt,
        createdById: user.id,
      },
      include: {
        event: { select: { id: true, title: true } },
        client: { select: { id: true, name: true } },
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'CLIENT_PORTAL_CREATED',
      entityType: 'ClientPortalLink',
      entityId: portal.id,
      eventId: event.id,
      metadata: { organizationId: orgId, allowedSections: sections },
    });

    return {
      ...portal,
      rawToken,
      portalPath: `/client-portal/${rawToken}`,
    };
  }

  async updatePortal(
    orgId: string,
    portalId: string,
    user: AuthUser,
    dto: UpdateClientPortalDto,
  ) {
    await this.assertOrgMember(orgId, user.id, (c) => c.canManageClientPortal);
    const portal = await this.prisma.clientPortalLink.findFirst({
      where: { id: portalId, organizationId: orgId },
    });
    if (!portal) {
      throw new NotFoundException('Client portal link not found');
    }
    const allowedSet = new Set<string>(CLIENT_PORTAL_SECTIONS);
    const nextSections = dto.allowedSections
      ? Array.from(new Set(dto.allowedSections.filter((s) => allowedSet.has(s))))
      : undefined;

    const updated = await this.prisma.clientPortalLink.update({
      where: { id: portalId },
      data: {
        ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
        ...(nextSections ? { allowedSections: nextSections } : {}),
        ...(dto.approvedSummaryNote !== undefined
          ? { approvedSummaryNote: dto.approvedSummaryNote?.trim() || null }
          : {}),
        ...(dto.expiresInDays !== undefined
          ? { expiresAt: new Date(Date.now() + dto.expiresInDays * 24 * 60 * 60 * 1000) }
          : {}),
        ...(dto.isRevoked !== undefined
          ? { isRevoked: dto.isRevoked, revokedAt: dto.isRevoked ? new Date() : null }
          : {}),
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: dto.isRevoked ? 'CLIENT_PORTAL_REVOKED' : 'CLIENT_PORTAL_UPDATED',
      entityType: 'ClientPortalLink',
      entityId: portalId,
      eventId: portal.eventId,
      metadata: { organizationId: orgId, isRevoked: updated.isRevoked },
    });

    return updated;
  }

  async getPublicClientPortal(rawToken: string) {
    const token = (rawToken || '').trim();
    if (!token || token.length < 16) {
      throw new NotFoundException('Client portal link not found');
    }
    const tokenHash = hashTokenWithPepper(token, this.pepper);
    const portal = await this.prisma.clientPortalLink.findUnique({
      where: { tokenHash },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            city: true,
            brandColor: true,
            status: true,
            deletedAt: true,
          },
        },
        client: {
          select: { id: true, name: true, companyName: true }, // Never internalNotes or private docs
        },
        event: {
          select: {
            id: true,
            title: true,
            eventType: true,
            traditionCode: true,
            operationalStatus: true,
            startDate: true,
            mainEventDate: true,
            endDate: true,
            city: true,
            primaryVenueName: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!portal) {
      throw new NotFoundException('Client portal link not found');
    }
    if (
      portal.isRevoked ||
      (portal.expiresAt && portal.expiresAt.getTime() < Date.now()) ||
      portal.organization.deletedAt ||
      portal.organization.status !== OrganizationStatus.ACTIVE ||
      portal.event.deletedAt
    ) {
      throw new GoneException('This client portal link has expired or been revoked');
    }

    await this.prisma.clientPortalLink.update({
      where: { id: portal.id },
      data: { lastAccessedAt: new Date() },
    });

    const allowed = new Set(portal.allowedSections);
    const result: Record<string, unknown> = {
      portalLabel: portal.label,
      allowedSections: portal.allowedSections,
      organization: {
        name: portal.organization.name,
        city: portal.organization.city,
        brandColor: portal.organization.brandColor,
      },
      client: portal.client,
      approvedSummaryNote: portal.approvedSummaryNote,
      expiresAt: portal.expiresAt?.toISOString() ?? null,
    };

    if (allowed.has('OVERVIEW')) {
      result.overview = {
        title: portal.event.title,
        eventType: portal.event.eventType,
        traditionCode: portal.event.traditionCode,
        operationalStatus: portal.event.operationalStatus,
        mainEventDate: portal.event.mainEventDate || portal.event.startDate,
        city: portal.event.city,
        primaryVenueName: portal.event.primaryVenueName,
      };
    }

    if (allowed.has('FUNCTIONS')) {
      const functions = await this.prisma.eventFunction.findMany({
        where: { eventId: portal.eventId, deletedAt: null },
        select: {
          id: true,
          title: true,
          functionDate: true,
          startTime: true,
          endTime: true,
          venueName: true,
          dressCode: true,
        },
        orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
      });
      result.functions = functions;
    }

    if (allowed.has('MILESTONES')) {
      // Explicitly omit privateNotes, estimatedCost, attachments, and internal assignee emails
      const tasks = await this.prisma.planningTask.findMany({
        where: { eventId: portal.eventId, deletedAt: null },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          dueDate: true,
          category: { select: { name: true } },
        },
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
      });
      result.milestones = tasks.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        category: t.category?.name || 'General',
      }));
    }

    if (allowed.has('BUDGET_SUMMARY')) {
      // High-level summary only; NEVER expose internal margins, vendor quotes, or private payment notes
      const est = await this.prisma.budgetEstimate.findFirst({
        where: { eventId: portal.eventId, isPrimary: true, deletedAt: null },
        select: { scenarioName: true, totalTypical: true, currency: true },
      });
      const paidAgg = await this.prisma.paymentRecord.aggregate({
        where: {
          eventId: portal.eventId,
          status: PaymentRecordStatus.RECORDED,
          paymentType: { not: PaymentRecordType.REFUND },
        },
        _sum: { amount: true },
      });
      result.budgetSummary = {
        currency: est?.currency || 'INR',
        approvedBudgetTotal: Number(est?.totalTypical || 0),
        paymentsClearedTotal: Number(paidAgg._sum?.amount || 0),
      };
    }

    if (allowed.has('RSVP_SUMMARY')) {
      // Aggregate counts ONLY; zero individual guest names, phones, emails, or household notes
      const households = await this.prisma.guestHousehold.count({
        where: { eventId: portal.eventId, deletedAt: null },
      });
      const rsvps = await this.prisma.rSVP.findMany({
        where: { eventId: portal.eventId },
        select: { status: true, adultsCount: true, childrenCount: true },
      });
      let accepted = 0;
      let declined = 0;
      let expectedGuests = 0;
      for (const r of rsvps) {
        if (r.status === RsvpStatus.ACCEPTED) {
          accepted += 1;
          expectedGuests += (r.adultsCount || 0) + (r.childrenCount || 0);
        } else if (r.status === RsvpStatus.DECLINED) {
          declined += 1;
        }
      }
      result.rsvpSummary = {
        totalHouseholds: households,
        acceptedHouseholds: accepted,
        declinedHouseholds: declined,
        pendingHouseholds: Math.max(0, households - accepted - declined),
        expectedAttendees: expectedGuests,
      };
    }

    if (allowed.has('VENDORS_PUBLIC')) {
      // Partner category & status ONLY; NEVER vendor phone/email, quotedAmount, or negotiation notes
      const vendors = await this.prisma.eventVendor.findMany({
        where: { eventId: portal.eventId, deletedAt: null },
        select: {
          id: true,
          vendorName: true,
          category: true,
          status: true,
        },
        orderBy: { category: 'asc' },
      });
      result.vendorsPublic = vendors;
    }

    return result;
  }
}

@ApiTags('Organizations (Agency Workspace)')
@Controller('organizations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrganizationsController {
  constructor(private readonly orgService: OrganizationsService) {}

  @Get()
  @ApiOperation({ summary: 'List active agency organizations & pending invitations for current user' })
  listMine(@CurrentUser() user: AuthUser) {
    return this.orgService.listMyOrganizations(user);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new agency/organization workspace (caller becomes OWNER)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrganizationDto) {
    return this.orgService.createOrganization(user, dto);
  }

  @Post('invitations/:memberId/accept')
  @ApiOperation({ summary: 'Accept an organization membership invitation' })
  acceptInvite(@Param('memberId') memberId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.acceptOrgInvitation(memberId, user);
  }

  @Get(':orgId')
  @ApiOperation({ summary: 'Get organization workspace details & plan entitlements' })
  getOne(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.getOrganizationDetail(orgId, user);
  }

  @Patch(':orgId')
  @ApiOperation({ summary: 'Update organization profile' })
  update(
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.orgService.updateOrganization(orgId, user, dto);
  }

  @Get(':orgId/members')
  @ApiOperation({ summary: 'List organization team members' })
  listMembers(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.listMembers(orgId, user);
  }

  @Post(':orgId/members')
  @ApiOperation({ summary: 'Invite or add a member with scoped agency role' })
  inviteMember(
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: InviteOrgMemberDto,
  ) {
    return this.orgService.inviteMember(orgId, user, dto);
  }

  @Patch(':orgId/members/:memberId')
  @ApiOperation({ summary: 'Update member role or suspend/revoke membership' })
  updateMember(
    @Param('orgId') orgId: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateOrgMemberDto,
  ) {
    return this.orgService.updateMember(orgId, memberId, user, dto);
  }

  @Post(':orgId/events/:eventId/members')
  @ApiOperation({ summary: 'Assign an active organization member to an organization event' })
  assignEventMember(
    @Param('orgId') orgId: string,
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: AssignEventMemberDto,
  ) {
    return this.orgService.assignMemberToEvent(orgId, eventId, user, dto);
  }

  @Post(':orgId/events/:eventId/attach')
  @ApiOperation({ summary: 'Explicitly migrate an owned personal event into this organization' })
  attachPersonalEvent(
    @Param('orgId') orgId: string,
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: AttachPersonalEventDto,
  ) {
    return this.orgService.attachPersonalEvent(orgId, eventId, user, dto);
  }

  @Get(':orgId/portfolio')
  @ApiOperation({ summary: 'Get reconciled multi-event agency portfolio & role-scoped finance summary' })
  getPortfolio(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.getPortfolio(orgId, user);
  }

  @Get(':orgId/team-workload')
  @ApiOperation({ summary: 'Get team task and lead event workload breakdown' })
  getTeamWorkload(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.getTeamWorkload(orgId, user);
  }

  @Get(':orgId/clients')
  @ApiOperation({ summary: 'List agency clients' })
  listClients(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.listClients(orgId, user);
  }

  @Post(':orgId/clients')
  @ApiOperation({ summary: 'Create an agency client record' })
  createClient(
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateAgencyClientDto,
  ) {
    return this.orgService.createClient(orgId, user, dto);
  }

  @Patch(':orgId/clients/:clientId')
  @ApiOperation({ summary: 'Update an agency client record' })
  updateClient(
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateAgencyClientDto,
  ) {
    return this.orgService.updateClient(orgId, clientId, user, dto);
  }

  @Delete(':orgId/clients/:clientId')
  @ApiOperation({ summary: 'Archive an agency client' })
  deleteClient(
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orgService.deleteClient(orgId, clientId, user);
  }

  @Get(':orgId/clients/:clientId/documents')
  @ApiOperation({ summary: 'List private client documents' })
  listClientDocs(
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orgService.listClientDocuments(orgId, clientId, user);
  }

  @Post(':orgId/clients/:clientId/documents')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload private client document (never published to public URLs)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadClientDoc(
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('category') category?: string,
    @Body('notes') notes?: string,
  ) {
    return this.orgService.uploadClientDocument(orgId, clientId, user, file, title, category, notes);
  }

  @Get(':orgId/clients/:clientId/documents/:docId/download')
  @ApiOperation({ summary: 'Download private client document stream (authenticated org members only)' })
  async downloadClientDoc(
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @Param('docId') docId: string,
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { doc, buf } = await this.orgService.readClientDocumentStream(orgId, clientId, docId, user);
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${doc.fileName.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return new StreamableFile(buf);
  }

  @Delete(':orgId/clients/:clientId/documents/:docId')
  @ApiOperation({ summary: 'Soft-delete a private client document' })
  deleteClientDoc(
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @Param('docId') docId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orgService.deleteClientDocument(orgId, clientId, docId, user);
  }

  @Get(':orgId/templates')
  @ApiOperation({ summary: 'List reusable agency event templates' })
  listTemplates(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.listTemplates(orgId, user);
  }

  @Post(':orgId/templates')
  @ApiOperation({ summary: 'Create a reusable agency template from scratch or snapshot an event' })
  createTemplate(
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateAgencyTemplateDto,
  ) {
    return this.orgService.createTemplate(orgId, user, dto);
  }

  @Delete(':orgId/templates/:templateId')
  @ApiOperation({ summary: 'Delete an agency template' })
  deleteTemplate(
    @Param('orgId') orgId: string,
    @Param('templateId') templateId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orgService.deleteTemplate(orgId, templateId, user);
  }

  @Post(':orgId/templates/:templateId/instantiate')
  @ApiOperation({ summary: 'Safely clone a template into a new organization event without mutating template' })
  instantiateTemplate(
    @Param('orgId') orgId: string,
    @Param('templateId') templateId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: InstantiateAgencyTemplateDto,
  ) {
    return this.orgService.instantiateTemplate(orgId, templateId, user, dto);
  }

  @Get(':orgId/portals')
  @ApiOperation({ summary: 'List client portal links for this organization' })
  listPortals(@Param('orgId') orgId: string, @CurrentUser() user: AuthUser) {
    return this.orgService.listPortals(orgId, user);
  }

  @Post(':orgId/portals')
  @ApiOperation({ summary: 'Generate a scoped, revocable read-only Client Portal link' })
  createPortal(
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateClientPortalDto,
  ) {
    return this.orgService.createPortal(orgId, user, dto);
  }

  @Patch(':orgId/portals/:portalId')
  @ApiOperation({ summary: 'Update shared sections, expiry, or revoke a Client Portal link' })
  updatePortal(
    @Param('orgId') orgId: string,
    @Param('portalId') portalId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateClientPortalDto,
  ) {
    return this.orgService.updatePortal(orgId, portalId, user, dto);
  }
}

@ApiTags('Public Client Portal')
@Controller('public/client-portal')
export class ClientPortalPublicController {
  constructor(private readonly orgService: OrganizationsService) {}

  @Get(':token')
  @ApiOperation({ summary: 'Read scoped, client-approved event portal summary by token' })
  getPortal(@Param('token') token: string) {
    return this.orgService.getPublicClientPortal(token);
  }
}

@Module({
  controllers: [OrganizationsController, ClientPortalPublicController],
  providers: [OrganizationsService],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
