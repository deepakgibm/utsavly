import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Header,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InvitationStatus, NotificationChannel, NotificationStatus, Prisma, RsvpStatus } from '@prisma/client';
import {
  CollaboratorPermission,
  normalizeCustomSlug,
  normalizeHouseholdBaseSlug,
} from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import * as QRCode from 'qrcode';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { buildPaginationMeta, PaginationQueryDto } from '../common/dto/pagination.dto';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  decryptTokenWithPepper,
  encryptTokenWithPepper,
  escapeCsvCell,
  generateSecureToken,
  hashTokenWithPepper,
} from '../common/utils/crypto.util';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

class GuestMemberInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;

  @IsBoolean()
  @IsOptional()
  isChild?: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  dietaryNotes?: string;
}

class CreateHouseholdDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  householdName!: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  primaryContactName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  familySide?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  guestGroup?: string;

  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  maxAttendees?: number;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  internalNotes?: string;

  @IsString()
  @IsOptional()
  @MaxLength(60)
  inviteSlug?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GuestMemberInputDto)
  @IsOptional()
  members?: GuestMemberInputDto[];
}

class UpdateHouseholdDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  householdName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  primaryContactName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  familySide?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  guestGroup?: string;

  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  maxAttendees?: number;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  internalNotes?: string;

  @IsString()
  @IsOptional()
  @MaxLength(60)
  inviteSlug?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GuestMemberInputDto)
  @IsOptional()
  members?: GuestMemberInputDto[];
}

class HouseholdsQueryDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  guestGroup?: string;

  @IsString()
  @IsOptional()
  familySide?: string;

  @IsString()
  @IsOptional()
  invitationStatus?: InvitationStatus;

  @IsString()
  @IsOptional()
  rsvpStatus?: RsvpStatus;
}

class CsvImportDto {
  @IsString()
  @MinLength(5)
  csvText!: string;
}

@Injectable()
export class HouseholdsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private get pepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

  private get appUrl(): string {
    const publicEnv = this.config.get<string>('PUBLIC_APP_URL');
    if (publicEnv) return publicEnv.replace(/\/$/, '');
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      try {
        const runtimePath = path.resolve(process.cwd(), '../../.runtime/public-url.txt');
        if (fs.existsSync(runtimePath)) {
          const runtimeUrl = fs.readFileSync(runtimePath, 'utf8').trim();
          if (runtimeUrl.startsWith('https://')) return runtimeUrl.replace(/\/$/, '');
        }
      } catch {
        // ignore runtime file read errors
      }
    }
    return (this.config.get<string>('APP_URL') || 'http://localhost:3000').replace(/\/$/, '');
  }

  private resolveShareBaseUrl(req?: Request): string {
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      const forwardedHost = req?.headers['x-forwarded-host'];
      const hostVal = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost;
      if (hostVal && /^[a-z0-9.-]+\.ngrok(-free)?\.(app|dev|io)$/i.test(hostVal)) {
        return `https://${hostVal}`;
      }
      const originHeader = req?.headers.origin;
      if (originHeader && /^https:\/\/[a-z0-9-]+\.ngrok(-free)?\.(app|dev|io)$/i.test(originHeader)) {
        return originHeader.replace(/\/$/, '');
      }
    }
    return this.appUrl;
  }

  private issueTokenPair() {
    const rawToken = generateSecureToken(24);
    return {
      rawToken,
      tokenHash: hashTokenWithPepper(rawToken, this.pepper),
      encryptedToken: encryptTokenWithPepper(rawToken, this.pepper),
    };
  }

  private async resolveUniqueHouseholdInviteSlug(
    eventId: string,
    householdName: string,
    customSlug?: string,
    excludeHouseholdId?: string,
  ): Promise<string> {
    if (customSlug && customSlug.trim().length > 0) {
      const cleaned = normalizeCustomSlug(customSlug).slice(0, 48);
      if (cleaned.length < 2) {
        throw new BadRequestException('Personalized guest link name must be at least 2 characters');
      }
      const conflict = await this.prisma.guestHousehold.findFirst({
        where: {
          eventId,
          inviteSlug: cleaned,
          ...(excludeHouseholdId ? { id: { not: excludeHouseholdId } } : {}),
        },
        select: { id: true },
      });
      if (conflict) {
        throw new BadRequestException(`Guest link name "${cleaned}" is already used in this event`);
      }
      return cleaned;
    }

    const base = normalizeHouseholdBaseSlug(householdName);
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = `${base}-${crypto.randomBytes(3).toString('hex')}`;
      const conflict = await this.prisma.guestHousehold.findFirst({
        where: { eventId, inviteSlug: candidate },
        select: { id: true },
      });
      if (!conflict) return candidate;
    }
    return `${base}-${crypto.randomBytes(4).toString('hex')}`;
  }

  async list(eventId: string, query: HouseholdsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where: Prisma.GuestHouseholdWhereInput = {
      eventId,
      deletedAt: null,
      ...(query.guestGroup ? { guestGroup: query.guestGroup } : {}),
      ...(query.familySide ? { familySide: query.familySide } : {}),
      ...(query.invitationStatus ? { invitationStatus: query.invitationStatus } : {}),
      ...(query.rsvpStatus ? { rsvp: { is: { status: query.rsvpStatus } } } : {}),
      ...(query.search
        ? {
            OR: [
              { householdName: { contains: query.search, mode: 'insensitive' } },
              { primaryContactName: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.guestHousehold.count({ where }),
      this.prisma.guestHousehold.findMany({
        where,
        include: {
          members: { orderBy: { createdAt: 'asc' } },
          rsvp: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: items.map((h) => ({
        ...h,
        tokenHash: undefined,
        encryptedToken: undefined,
        hasActiveToken: Boolean(h.tokenHash && !h.tokenRevokedAt),
        isRevoked: Boolean(h.tokenRevokedAt),
      })),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async create(eventId: string, user: AuthUser, dto: CreateHouseholdDto) {
    const event = await this.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    await this.subscriptions.assertCanAddHouseholds(eventId, user.id, 1);

    const { rawToken, tokenHash, encryptedToken } = this.issueTokenPair();
    const inviteSlug = await this.resolveUniqueHouseholdInviteSlug(
      eventId,
      dto.householdName,
      dto.inviteSlug,
    );
    const household = await this.prisma.guestHousehold.create({
      data: {
        eventId,
        householdName: dto.householdName.trim(),
        primaryContactName: dto.primaryContactName?.trim() || null,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim().toLowerCase() || null,
        familySide: dto.familySide?.trim() || null,
        guestGroup: dto.guestGroup?.trim() || 'Friends',
        maxAttendees: dto.maxAttendees ?? event.defaultMaxGuests,
        internalNotes: dto.internalNotes?.trim() || null,
        inviteSlug,
        tokenHash,
        encryptedToken,
        tokenIssuedAt: new Date(),
        members: dto.members?.length
          ? {
              create: dto.members.map((m) => ({
                fullName: m.fullName.trim(),
                isChild: Boolean(m.isChild),
                ageGroup: m.isChild ? 'CHILD' : 'ADULT',
                dietaryNotes: m.dietaryNotes?.trim() || null,
              })),
            }
          : undefined,
        rsvp: {
          create: {
            eventId,
            status: RsvpStatus.PENDING,
          },
        },
      },
      include: { members: true, rsvp: true },
    });

    return {
      ...household,
      tokenHash: undefined,
      encryptedToken: undefined,
      inviteToken: rawToken,
      inviteSlug,
      eventUrl: `${this.appUrl}/${event.slug}`,
      inviteUrl: `${this.appUrl}/${event.slug}/${inviteSlug}`,
      legacyInviteUrl: `${this.appUrl}/invite/${rawToken}`,
    };
  }

  async update(eventId: string, householdId: string, dto: UpdateHouseholdDto) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Household not found');

    const resolvedInviteSlug =
      dto.inviteSlug !== undefined
        ? await this.resolveUniqueHouseholdInviteSlug(
            eventId,
            dto.householdName || existing.householdName,
            dto.inviteSlug,
            householdId,
          )
        : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.members) {
        await tx.guestMember.deleteMany({ where: { householdId } });
        if (dto.members.length > 0) {
          await tx.guestMember.createMany({
            data: dto.members.map((m) => ({
              householdId,
              fullName: m.fullName.trim(),
              isChild: Boolean(m.isChild),
              ageGroup: m.isChild ? 'CHILD' : 'ADULT',
              dietaryNotes: m.dietaryNotes?.trim() || null,
            })),
          });
        }
      }

      return tx.guestHousehold.update({
        where: { id: householdId },
        data: {
          ...(dto.householdName !== undefined ? { householdName: dto.householdName.trim() } : {}),
          ...(dto.primaryContactName !== undefined
            ? { primaryContactName: dto.primaryContactName?.trim() || null }
            : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
          ...(dto.email !== undefined ? { email: dto.email?.trim().toLowerCase() || null } : {}),
          ...(dto.familySide !== undefined ? { familySide: dto.familySide?.trim() || null } : {}),
          ...(dto.guestGroup !== undefined ? { guestGroup: dto.guestGroup?.trim() || 'Friends' } : {}),
          ...(dto.maxAttendees !== undefined ? { maxAttendees: dto.maxAttendees } : {}),
          ...(resolvedInviteSlug !== undefined ? { inviteSlug: resolvedInviteSlug } : {}),
          ...(dto.internalNotes !== undefined
            ? { internalNotes: dto.internalNotes?.trim() || null }
            : {}),
        },
        include: { members: true, rsvp: true },
      });
    });

    return { ...updated, tokenHash: undefined, encryptedToken: undefined };
  }

  async remove(eventId: string, householdId: string) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Household not found');

    await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: { deletedAt: new Date(), tokenRevokedAt: new Date() },
    });
    return { deleted: true };
  }

  async regenerateToken(eventId: string, householdId: string, userId: string) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
      include: { event: { select: { slug: true } } },
    });
    if (!existing) throw new NotFoundException('Household not found');

    const { rawToken, tokenHash, encryptedToken } = this.issueTokenPair();
    const inviteSlug = await this.resolveUniqueHouseholdInviteSlug(
      eventId,
      existing.householdName,
      undefined,
      householdId,
    );
    await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: {
        inviteSlug,
        tokenHash,
        encryptedToken,
        tokenIssuedAt: new Date(),
        tokenRevokedAt: null,
      },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'HOUSEHOLD_TOKEN_REGENERATED',
      entityType: 'GuestHousehold',
      entityId: householdId,
    });

    return {
      inviteToken: rawToken,
      inviteSlug,
      eventUrl: `${this.appUrl}/${existing.event.slug}`,
      inviteUrl: `${this.appUrl}/${existing.event.slug}/${inviteSlug}`,
      legacyInviteUrl: `${this.appUrl}/invite/${rawToken}`,
    };
  }

  async revokeToken(eventId: string, householdId: string, userId: string) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Household not found');

    await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: { tokenRevokedAt: new Date() },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'HOUSEHOLD_TOKEN_REVOKED',
      entityType: 'GuestHousehold',
      entityId: householdId,
    });

    return { revoked: true };
  }

  async getSharePayload(eventId: string, householdId: string, req?: Request) {
    const household = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
      include: { event: true },
    });
    if (!household) throw new NotFoundException('Household not found');
    if (household.tokenRevokedAt) {
      throw new BadRequestException('Invitation link is revoked. Regenerate a new link to share.');
    }

    let rawToken = household.encryptedToken
      ? decryptTokenWithPepper(household.encryptedToken, this.pepper)
      : null;

    let inviteSlug = household.inviteSlug;
    if (!rawToken || !inviteSlug) {
      const pair = !rawToken ? this.issueTokenPair() : null;
      if (pair) rawToken = pair.rawToken;
      if (!inviteSlug) {
        inviteSlug = await this.resolveUniqueHouseholdInviteSlug(
          eventId,
          household.householdName,
          undefined,
          household.id,
        );
      }
      await this.prisma.guestHousehold.update({
        where: { id: household.id },
        data: {
          inviteSlug,
          ...(pair
            ? {
                tokenHash: pair.tokenHash,
                encryptedToken: pair.encryptedToken,
                tokenIssuedAt: new Date(),
              }
            : {}),
        },
      });
    }

    const baseUrl = this.resolveShareBaseUrl(req);
    const eventUrl = `${baseUrl}/${household.event.slug}`;
    const inviteUrl = `${baseUrl}/${household.event.slug}/${inviteSlug}`;
    const legacyInviteUrl = `${baseUrl}/invite/${rawToken}`;
    const whatsappMessage = `Something beautiful is about to happen!\n\nDear ${household.householdName}, with love and joy we invite you to celebrate ${household.event.title}.\n\nOpen your personal invitation and RSVP here: ${inviteUrl}\n\nWe look forward to celebrating with you!`;
    const encodedMsg = encodeURIComponent(whatsappMessage);
    const cleanedPhone = household.phone ? household.phone.replace(/[^0-9]/g, '') : '';
    const whatsappUrl = cleanedPhone
      ? `https://wa.me/${cleanedPhone}?text=${encodedMsg}`
      : `https://wa.me/?text=${encodedMsg}`;
    const smsUrl = `sms:${household.phone || ''}?body=${encodedMsg}`;
    const mailtoUrl = `mailto:${household.email || ''}?subject=${encodeURIComponent(`Invitation: ${household.event.title}`)}&body=${encodedMsg}`;

    const qrCodeDataUrl = await QRCode.toDataURL(inviteUrl, {
      margin: 2,
      width: 280,
      color: { dark: '#5C1124', light: '#FAF5EE' },
    });

    const whatsappCapability = await this.notifications.getWhatsAppCapability();

    return {
      householdId: household.id,
      householdName: household.householdName,
      eventSlug: household.event.slug,
      inviteSlug,
      inviteToken: rawToken,
      eventUrl,
      inviteUrl,
      legacyInviteUrl,
      whatsappMessage,
      whatsappUrl,
      smsUrl,
      mailtoUrl,
      qrCodeDataUrl,
      whatsappCapability,
      invitationStatus: household.invitationStatus,
    };
  }

  async markSent(eventId: string, householdId: string, channel: NotificationChannel = NotificationChannel.WHATSAPP) {
    const household = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
      include: { event: true },
    });
    if (!household) throw new NotFoundException('Household not found');

    if (channel === NotificationChannel.EMAIL && household.email) {
      const share = await this.getSharePayload(eventId, householdId);
      await this.notifications.sendEmail({
        eventId,
        householdId,
        to: household.email,
        subject: `Invitation: ${household.event.title}`,
        text: share.whatsappMessage,
        templateKey: 'invitation_share',
      });
    }

    await this.prisma.invitationDelivery.create({
      data: {
        householdId,
        channel,
        status: NotificationStatus.SENT,
        recipient: channel === NotificationChannel.EMAIL ? household.email : household.phone,
        dispatchedAt: new Date(),
      },
    });

    const updated = await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: {
        ...(household.invitationStatus === InvitationStatus.NOT_SENT
          ? { invitationStatus: InvitationStatus.SENT }
          : {}),
      },
    });

    return { invitationStatus: updated.invitationStatus };
  }

  async bulkImportCsv(eventId: string, user: AuthUser, dto: CsvImportDto) {
    const lines = dto.csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      throw new BadRequestException('CSV input is empty');
    }

    const existing = await this.prisma.guestHousehold.findMany({
      where: { eventId, deletedAt: null },
      select: { householdName: true, phone: true, email: true },
    });

    const seenPhones = new Set(existing.map((e) => e.phone?.trim()).filter(Boolean));
    const seenEmails = new Set(existing.map((e) => e.email?.trim().toLowerCase()).filter(Boolean));
    const seenNames = new Set(existing.map((e) => e.householdName.trim().toLowerCase()));

    const startIdx = lines[0].toLowerCase().includes('household') ? 1 : 0;
    const imported: string[] = [];
    const duplicates: Array<{ line: number; householdName: string; phone?: string; email?: string }> = [];
    const malformed: Array<{ line: number; reason: string }> = [];

    for (let i = startIdx; i < lines.length; i++) {
      const cols = parseCsvRow(lines[i]);
      const [householdName, primaryContactName, phone, email, familySide, guestGroup, maxStr] = cols;
      if (!householdName || householdName.length < 2) {
        malformed.push({ line: i + 1, reason: 'Household name is required (min 2 characters)' });
        continue;
      }

      const normPhone = phone || undefined;
      const normEmail = email?.toLowerCase() || undefined;
      if (normEmail && !SIMPLE_EMAIL_REGEX.test(normEmail)) {
        malformed.push({ line: i + 1, reason: `Invalid email address: ${email}` });
        continue;
      }
      let parsedMax: number | undefined = undefined;
      if (maxStr && maxStr.length > 0) {
        const n = Number(maxStr);
        if (!Number.isInteger(n) || n < 1 || n > 30) {
          malformed.push({ line: i + 1, reason: `Invalid maxAttendees value: ${maxStr}` });
          continue;
        }
        parsedMax = n;
      }

      const normName = householdName.toLowerCase();

      if (
        (normPhone && seenPhones.has(normPhone)) ||
        (normEmail && seenEmails.has(normEmail)) ||
        seenNames.has(normName)
      ) {
        duplicates.push({ line: i + 1, householdName, phone: normPhone, email: normEmail });
        continue;
      }

      const created = await this.create(eventId, user, {
        householdName,
        primaryContactName: primaryContactName || undefined,
        phone: normPhone,
        email: normEmail,
        familySide: familySide || undefined,
        guestGroup: guestGroup || 'Friends',
        maxAttendees: parsedMax,
      });

      if (normPhone) seenPhones.add(normPhone);
      if (normEmail) seenEmails.add(normEmail);
      seenNames.add(normName);
      imported.push(created.id);
    }

    return {
      importedCount: imported.length,
      duplicateCount: duplicates.length,
      malformedCount: malformed.length,
      duplicates,
      malformed,
    };
  }

  async exportCsv(eventId: string): Promise<string> {
    const households = await this.prisma.guestHousehold.findMany({
      where: { eventId, deletedAt: null },
      include: { members: true, rsvp: true },
      orderBy: { householdName: 'asc' },
    });

    const header = [
      'Household Name',
      'Primary Contact',
      'Phone',
      'Email',
      'Family Side',
      'Guest Group',
      'Max Attendees',
      'Members',
      'Invitation Status',
      'RSVP Status',
      'Adults',
      'Children',
    ].join(',');

    const rows = households.map((h) =>
      [
        h.householdName,
        h.primaryContactName,
        h.phone,
        h.email,
        h.familySide,
        h.guestGroup,
        h.maxAttendees,
        h.members.map((m) => `${m.fullName} (${m.isChild ? 'Child' : 'Adult'})`).join('; '),
        h.invitationStatus,
        h.rsvp?.status ?? 'PENDING',
        h.rsvp?.adultsCount ?? 0,
        h.rsvp?.childrenCount ?? 0,
      ]
        .map(escapeCsvCell)
        .join(','),
    );

    return [header, ...rows].join('\n');
  }
}

@ApiTags('Households & Guests')
@Controller('events/:eventId/households')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class HouseholdsController {
  constructor(private readonly householdsService: HouseholdsService) {}

  @Get()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'List paginated guest households with search and filters' })
  list(@Param('eventId') eventId: string, @Query() query: HouseholdsQueryDto) {
    return this.householdsService.list(eventId, query);
  }

  @Post()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Create a household and issue unique invitation token' })
  create(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateHouseholdDto,
  ) {
    return this.householdsService.create(eventId, user, dto);
  }

  @Post('import')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Bulk import households via CSV with duplicate detection' })
  importCsv(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CsvImportDto,
  ) {
    return this.householdsService.bulkImportCsv(eventId, user, dto);
  }

  @Get('export.csv')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="guests.csv"')
  @ApiOperation({ summary: 'Export guest households to CSV' })
  exportCsv(@Param('eventId') eventId: string) {
    return this.householdsService.exportCsv(eventId);
  }

  @Patch(':householdId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Update household and members' })
  update(
    @Param('eventId') eventId: string,
    @Param('householdId') householdId: string,
    @Body() dto: UpdateHouseholdDto,
  ) {
    return this.householdsService.update(eventId, householdId, dto);
  }

  @Delete(':householdId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Soft-delete household and revoke token' })
  remove(@Param('eventId') eventId: string, @Param('householdId') householdId: string) {
    return this.householdsService.remove(eventId, householdId);
  }

  @Get(':householdId/share')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Get invitation link, WhatsApp share text, and QR code' })
  share(
    @Param('eventId') eventId: string,
    @Param('householdId') householdId: string,
    @Req() req: Request,
  ) {
    return this.householdsService.getSharePayload(eventId, householdId, req);
  }

  @Post(':householdId/mark-sent')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Record host-confirmed invitation dispatch' })
  markSent(
    @Param('eventId') eventId: string,
    @Param('householdId') householdId: string,
    @Body() body: { channel?: NotificationChannel },
  ) {
    return this.householdsService.markSent(eventId, householdId, body?.channel);
  }

  @Post(':householdId/regenerate-token')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Regenerate a household invitation link' })
  regenerate(
    @Param('eventId') eventId: string,
    @Param('householdId') householdId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.householdsService.regenerateToken(eventId, householdId, user.id);
  }

  @Post(':householdId/revoke-token')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Revoke a household invitation link' })
  revoke(
    @Param('eventId') eventId: string,
    @Param('householdId') householdId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.householdsService.revokeToken(eventId, householdId, user.id);
  }
}

@Module({
  controllers: [HouseholdsController],
  providers: [HouseholdsService],
  exports: [HouseholdsService],
})
export class HouseholdsModule {}
