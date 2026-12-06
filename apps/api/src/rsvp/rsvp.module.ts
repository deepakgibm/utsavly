import {
  BadRequestException,
  Body,
  Controller,
  Get,
  GoneException,
  Header,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventStatus, InvitationStatus, Prisma, RsvpStatus } from '@prisma/client';
import { CollaboratorPermission } from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { hashTokenWithPepper, escapeCsvCell } from '../common/utils/crypto.util';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

class FunctionRsvpItemDto {
  @IsUUID()
  functionId!: string;

  @IsBoolean()
  attending!: boolean;
}

class SubmitRsvpDto {
  @IsEnum(RsvpStatus)
  status!: RsvpStatus;

  @IsInt()
  @Min(0)
  @IsOptional()
  adultsCount?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  childrenCount?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  attendeeNames?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(800)
  guestMessage?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FunctionRsvpItemDto)
  @IsOptional()
  functionRsvps?: FunctionRsvpItemDto[];
}

class RsvpFilterQueryDto {
  @IsString()
  @IsOptional()
  guestGroup?: string;

  @IsString()
  @IsOptional()
  familySide?: string;

  @IsEnum(RsvpStatus)
  @IsOptional()
  status?: RsvpStatus;

  @IsUUID()
  @IsOptional()
  functionId?: string;
}

@Injectable()
export class RsvpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private get pepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

  async submitGuestRsvp(rawToken: string, dto: SubmitRsvpDto) {
    if (dto.status === RsvpStatus.PENDING) {
      throw new BadRequestException('Please select Accepted, Declined, or Maybe');
    }

    const tokenHash = hashTokenWithPepper(rawToken, this.pepper);
    const household = await this.prisma.guestHousehold.findUnique({
      where: { tokenHash },
      include: {
        event: {
          include: {
            owner: { select: { email: true, fullName: true } },
            invitationDesign: { select: { isPublished: true } },
          },
        },
      },
    });

    if (!household || household.deletedAt) {
      throw new NotFoundException('Invitation not found');
    }
    if (household.tokenRevokedAt) {
      throw new GoneException('This invitation link has been revoked');
    }
    if (household.tokenExpiresAt && household.tokenExpiresAt < new Date()) {
      throw new GoneException('This invitation link has expired');
    }

    const event = household.event;
    if (event.deletedAt || event.status !== EventStatus.PUBLISHED || !event.invitationDesign?.isPublished) {
      throw new NotFoundException('Event invitation is not published');
    }
    if (!event.rsvpEnabled) {
      throw new BadRequestException('RSVP is currently closed for this event');
    }
    const effectiveDeadline = event.rsvpReopenedUntil || event.rsvpDeadline;
    if (effectiveDeadline && effectiveDeadline < new Date()) {
      throw new BadRequestException('The RSVP deadline for this event has passed');
    }
    if (dto.status === RsvpStatus.MAYBE && !event.maybeResponseEnabled) {
      throw new BadRequestException('Maybe responses are not enabled for this event');
    }

    const adultsCount = dto.status === RsvpStatus.DECLINED ? 0 : (dto.adultsCount ?? 0);
    const childrenCount =
      dto.status === RsvpStatus.DECLINED || event.allowAdultsChildren === false
        ? 0
        : (dto.childrenCount ?? 0);
    const totalRequested = adultsCount + childrenCount;
    const cleanedNames = dto.attendeeNames?.map((n) => n.trim()).filter(Boolean) ?? [];

    if (dto.status === RsvpStatus.ACCEPTED && totalRequested < 1) {
      throw new BadRequestException('Please indicate at least 1 attending guest');
    }
    if (
      dto.status === RsvpStatus.ACCEPTED &&
      event.attendeeNamesOptional === false &&
      cleanedNames.length === 0
    ) {
      throw new BadRequestException('Attendee names are required for this event');
    }
    if (totalRequested > household.maxAttendees) {
      throw new BadRequestException(
        `Your household allowance is limited to ${household.maxAttendees} guest${household.maxAttendees === 1 ? '' : 's'}. You requested ${totalRequested}.`,
      );
    }

    const saved = await this.prisma.$transaction(async (tx) => {
      // Lock the household row to serialize concurrent RSVP updates & prevent TOCTOU capacity bypass
      const locked = await tx.$queryRaw<Array<{ id: string; maxAttendees: number }>>`
        SELECT id, "maxAttendees"
        FROM "GuestHousehold"
        WHERE id = ${household.id}::uuid AND "deletedAt" IS NULL
        FOR UPDATE
      `;
      if (!locked || locked.length === 0) {
        throw new NotFoundException('Invitation not found');
      }
      if (totalRequested > locked[0].maxAttendees) {
        throw new BadRequestException(
          `Your household allowance is limited to ${locked[0].maxAttendees} guest${locked[0].maxAttendees === 1 ? '' : 's'}. You requested ${totalRequested}.`,
        );
      }

      const rsvp = await tx.rSVP.upsert({
        where: { householdId: household.id },
        update: {
          status: dto.status,
          adultsCount,
          childrenCount,
          attendeeNames: cleanedNames,
          guestMessage: dto.guestMessage?.trim() || null,
          submittedByGuest: true,
          lastModifiedBy: household.householdName,
          respondedAt: new Date(),
        },
        create: {
          eventId: event.id,
          householdId: household.id,
          status: dto.status,
          adultsCount,
          childrenCount,
          attendeeNames: cleanedNames,
          guestMessage: dto.guestMessage?.trim() || null,
          submittedByGuest: true,
          lastModifiedBy: household.householdName,
          respondedAt: new Date(),
        },
      });

      if (dto.functionRsvps && dto.functionRsvps.length > 0) {
        await tx.functionRSVP.deleteMany({ where: { rsvpId: rsvp.id } });
        const validFunctions = await tx.eventFunction.findMany({
          where: { eventId: event.id, deletedAt: null, isPublished: true },
          select: { id: true },
        });
        const validIds = new Set(validFunctions.map((f) => f.id));

        const rows = dto.functionRsvps
          .filter((item) => validIds.has(item.functionId))
          .map((item) => ({
            rsvpId: rsvp.id,
            functionId: item.functionId,
            attending: dto.status === RsvpStatus.DECLINED ? false : item.attending,
            adultsCount: dto.status !== RsvpStatus.DECLINED && item.attending ? adultsCount : 0,
            childrenCount: dto.status !== RsvpStatus.DECLINED && item.attending ? childrenCount : 0,
          }));
        if (rows.length > 0) {
          await tx.functionRSVP.createMany({ data: rows });
        }
      }

      await tx.guestHousehold.update({
        where: { id: household.id },
        data: { invitationStatus: InvitationStatus.RESPONDED },
      });

      return rsvp;
    });

    // Notify guest (if email present) and host via email provider abstraction
    if (household.email && household.emailConsent) {
      await this.notifications.sendEmail({
        eventId: event.id,
        householdId: household.id,
        to: household.email,
        subject: `RSVP Confirmation: ${event.title}`,
        text: `Dear ${household.householdName}, thank you for your RSVP (${dto.status}). Adults: ${adultsCount}, Children: ${childrenCount}.`,
        templateKey: 'rsvp_guest_confirmation',
      });
    }

    await this.notifications.sendEmail({
      eventId: event.id,
      householdId: household.id,
      to: event.owner.email,
      subject: `New RSVP from ${household.householdName} — ${event.title}`,
      text: `${household.householdName} responded ${dto.status} (${adultsCount} adults, ${childrenCount} children).`,
      templateKey: 'rsvp_host_alert',
    });

    return saved;
  }

  async getEventRsvps(eventId: string, query: RsvpFilterQueryDto) {
    const householdWhere: Prisma.GuestHouseholdWhereInput = {
      eventId,
      deletedAt: null,
      ...(query.guestGroup ? { guestGroup: query.guestGroup } : {}),
      ...(query.familySide ? { familySide: query.familySide } : {}),
    };

    const households = await this.prisma.guestHousehold.findMany({
      where: householdWhere,
      include: {
        rsvp: {
          include: { functionRsvps: true },
        },
        members: true,
      },
      orderBy: { householdName: 'asc' },
    });

    const filtered = households.filter((h) => {
      const st = h.rsvp?.status ?? RsvpStatus.PENDING;
      if (query.status && st !== query.status) return false;
      if (query.functionId) {
        const match = h.rsvp?.functionRsvps.find(
          (fr) => fr.functionId === query.functionId && fr.attending,
        );
        if (!match) return false;
      }
      return true;
    });

    let accepted = 0;
    let declined = 0;
    let maybe = 0;
    let pending = 0;
    let totalAdults = 0;
    let totalChildren = 0;

    for (const h of filtered) {
      const st = h.rsvp?.status ?? RsvpStatus.PENDING;
      if (st === RsvpStatus.ACCEPTED) {
        accepted += 1;
        totalAdults += h.rsvp?.adultsCount ?? 0;
        totalChildren += h.rsvp?.childrenCount ?? 0;
      } else if (st === RsvpStatus.DECLINED) {
        declined += 1;
      } else if (st === RsvpStatus.MAYBE) {
        maybe += 1;
      } else {
        pending += 1;
      }
    }

    const functions = await this.prisma.eventFunction.findMany({
      where: { eventId, deletedAt: null },
      orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
      select: { id: true, title: true },
    });
    const functionTotals = functions.map((fn) => {
      let fnHouseholds = 0;
      let fnAdults = 0;
      let fnChildren = 0;
      for (const h of filtered) {
        if (h.rsvp?.status !== RsvpStatus.ACCEPTED) continue;
        const match = h.rsvp.functionRsvps.find((fr) => fr.functionId === fn.id && fr.attending);
        if (match) {
          fnHouseholds += 1;
          fnAdults += h.rsvp.adultsCount;
          fnChildren += h.rsvp.childrenCount;
        }
      }
      return {
        functionId: fn.id,
        title: fn.title,
        attendingHouseholds: fnHouseholds,
        adultsCount: fnAdults,
        childrenCount: fnChildren,
        totalAttendees: fnAdults + fnChildren,
      };
    });

    return {
      summary: {
        totalHouseholds: filtered.length,
        accepted,
        declined,
        maybe,
        pending,
        totalAdults,
        totalChildren,
        totalAttendees: totalAdults + totalChildren,
      },
      functionTotals,
      items: filtered.map((h) => ({
        householdId: h.id,
        householdName: h.householdName,
        guestGroup: h.guestGroup,
        familySide: h.familySide,
        maxAttendees: h.maxAttendees,
        invitationStatus: h.invitationStatus,
        rsvp: h.rsvp ?? {
          status: RsvpStatus.PENDING,
          adultsCount: 0,
          childrenCount: 0,
          attendeeNames: [],
          guestMessage: null,
          respondedAt: null,
        },
      })),
    };
  }

  async hostOverrideRsvp(
    eventId: string,
    householdId: string,
    user: AuthUser,
    dto: SubmitRsvpDto,
  ) {
    const household = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, eventId, deletedAt: null },
    });
    if (!household) throw new NotFoundException('Household not found');

    const adultsCount = dto.status === RsvpStatus.DECLINED ? 0 : (dto.adultsCount ?? 0);
    const childrenCount = dto.status === RsvpStatus.DECLINED ? 0 : (dto.childrenCount ?? 0);
    if (adultsCount + childrenCount > household.maxAttendees) {
      throw new BadRequestException(
        `Total exceeds household allowance (${household.maxAttendees}). Increase household allowance first if needed.`,
      );
    }

    const rsvp = await this.prisma.rSVP.upsert({
      where: { householdId },
      update: {
        status: dto.status,
        adultsCount,
        childrenCount,
        attendeeNames: dto.attendeeNames ?? [],
        guestMessage: dto.guestMessage ?? null,
        submittedByGuest: false,
        lastModifiedBy: user.fullName,
        respondedAt: new Date(),
      },
      create: {
        eventId,
        householdId,
        status: dto.status,
        adultsCount,
        childrenCount,
        attendeeNames: dto.attendeeNames ?? [],
        guestMessage: dto.guestMessage ?? null,
        submittedByGuest: false,
        lastModifiedBy: user.fullName,
        respondedAt: new Date(),
      },
    });

    await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: {
        invitationStatus:
          dto.status === RsvpStatus.PENDING
            ? InvitationStatus.SENT
            : InvitationStatus.RESPONDED,
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      eventId,
      action: 'RSVP_HOST_MANUAL_OVERRIDE',
      entityType: 'RSVP',
      entityId: rsvp.id,
      metadata: {
        householdId,
        status: dto.status,
        adultsCount,
        childrenCount,
      },
    });

    return rsvp;
  }

  async reopenRsvp(eventId: string, userId: string, untilIso: string) {
    const until = new Date(untilIso);
    if (Number.isNaN(until.getTime()) || until <= new Date()) {
      throw new BadRequestException('Reopen date must be in the future');
    }
    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: { rsvpEnabled: true, rsvpReopenedUntil: until },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'RSVP_REOPENED',
      entityType: 'Event',
      entityId: eventId,
      metadata: { rsvpReopenedUntil: untilIso },
    });
    return { rsvpEnabled: updated.rsvpEnabled, rsvpReopenedUntil: updated.rsvpReopenedUntil };
  }

  async exportRsvpCsv(eventId: string, query: RsvpFilterQueryDto): Promise<string> {
    const data = await this.getEventRsvps(eventId, query);
    const header = [
      'Household Name',
      'Guest Group',
      'Family Side',
      'Max Allowed',
      'RSVP Status',
      'Adults',
      'Children',
      'Total Attending',
      'Attendee Names',
      'Message',
      'Responded At',
    ].join(',');

    const rows = data.items.map((item) =>
      [
        item.householdName,
        item.guestGroup,
        item.familySide,
        item.maxAttendees,
        item.rsvp.status,
        item.rsvp.adultsCount,
        item.rsvp.childrenCount,
        item.rsvp.adultsCount + item.rsvp.childrenCount,
        (item.rsvp.attendeeNames || []).join('; '),
        item.rsvp.guestMessage,
        item.rsvp.respondedAt ? new Date(item.rsvp.respondedAt).toISOString() : '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
    return [header, ...rows].join('\n');
  }
}

@ApiTags('Public Guest RSVP')
@Controller('public/invite/:token/rsvp')
export class PublicRsvpController {
  constructor(private readonly rsvpService: RsvpService) {}

  @Post()
  @ApiOperation({ summary: 'Submit or update household RSVP via invitation token' })
  submit(@Param('token') token: string, @Body() dto: SubmitRsvpDto) {
    return this.rsvpService.submitGuestRsvp(token, dto);
  }
}

@ApiTags('RSVP Management')
@Controller('events/:eventId/rsvps')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class HostRsvpController {
  constructor(private readonly rsvpService: RsvpService) {}

  @Get()
  @RequireEventPermissions(CollaboratorPermission.VIEW_RSVP_REPORTS)
  @ApiOperation({ summary: 'List RSVP responses and live attendee totals' })
  list(@Param('eventId') eventId: string, @Query() query: RsvpFilterQueryDto) {
    return this.rsvpService.getEventRsvps(eventId, query);
  }

  @Get('export.csv')
  @RequireEventPermissions(CollaboratorPermission.VIEW_RSVP_REPORTS)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="rsvps.csv"')
  @ApiOperation({ summary: 'Export RSVP responses as CSV' })
  exportCsv(@Param('eventId') eventId: string, @Query() query: RsvpFilterQueryDto) {
    return this.rsvpService.exportRsvpCsv(eventId, query);
  }

  @Patch(':householdId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_GUESTS)
  @ApiOperation({ summary: 'Manually update household RSVP (audited)' })
  override(
    @Param('eventId') eventId: string,
    @Param('householdId') householdId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SubmitRsvpDto,
  ) {
    return this.rsvpService.hostOverrideRsvp(eventId, householdId, user, dto);
  }

  @Post('reopen')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Reopen RSVP submissions until a given timestamp' })
  reopen(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: { until: string },
  ) {
    return this.rsvpService.reopenRsvp(eventId, user.id, body.until);
  }
}

@Module({
  controllers: [PublicRsvpController, HostRsvpController],
  providers: [RsvpService],
})
export class RsvpModule {}
