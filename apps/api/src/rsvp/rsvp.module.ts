import * as crypto from 'crypto';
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
import {
  CollaboratorPermission,
  getEffectiveGuestConfig,
  normalizeGuestExperienceConfig,
  normalizeHouseholdBaseSlug,
} from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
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
import {
  encryptTokenWithPepper,
  escapeCsvCell,
  generateSecureToken,
  hashTokenWithPepper,
} from '../common/utils/crypto.util';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

class FunctionRsvpItemDto {
  @IsUUID()
  functionId!: string;

  @IsBoolean()
  attending!: boolean;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  adultsCount?: number;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  childrenCount?: number;
}

class TravelGroupDto {
  @IsString()
  @MaxLength(64)
  id!: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  label?: string;

  @IsInt()
  @Min(1)
  @Max(50)
  travellersCount!: number;

  @IsDateString()
  @IsOptional()
  arrivalDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  arrivalTime?: string;

  @IsIn(['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'OTHER'])
  transportMode!: 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAR' | 'OTHER';

  @IsString()
  @IsOptional()
  @MaxLength(120)
  departureCity?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  arrivalPoint?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  carrierNumber?: string;

  @IsString()
  @IsOptional()
  @MaxLength(400)
  notes?: string;
}

class SubmitRsvpDto {
  @IsEnum(RsvpStatus)
  status!: RsvpStatus;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  adultsCount?: number;

  @IsInt()
  @Min(0)
  @Max(50)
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

  @IsDateString()
  @IsOptional()
  arrivalDate?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  arrivalTime?: string | null;

  @IsBoolean()
  @IsOptional()
  arrivalUnconfirmed?: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(800)
  travelNote?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TravelGroupDto)
  @IsOptional()
  travelGroups?: TravelGroupDto[];

  @IsBoolean()
  @IsOptional()
  needsAccommodation?: boolean;

  @IsDateString()
  @IsOptional()
  checkInDate?: string | null;

  @IsDateString()
  @IsOptional()
  checkOutDate?: string | null;

  @IsBoolean()
  @IsOptional()
  needsPickup?: boolean;

  @IsBoolean()
  @IsOptional()
  needsDrop?: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  pickupLocation?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  hospitalityNotes?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  specialArrangements?: string | null;

  @IsDateString()
  @IsOptional()
  departureDate?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  departureTime?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  departureMode?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(400)
  departureAssistance?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FunctionRsvpItemDto)
  @IsOptional()
  functionRsvps?: FunctionRsvpItemDto[];
}

class PublicEventRsvpDto extends SubmitRsvpDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  householdName!: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  email?: string;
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

    return this.persistGuestHouseholdRsvp(household, dto);
  }

  async submitGuestRsvpBySlug(eventSlug: string, guestSlug: string, dto: SubmitRsvpDto) {
    if (dto.status === RsvpStatus.PENDING) {
      throw new BadRequestException('Please select Accepted, Declined, or Maybe');
    }

    const household = await this.prisma.guestHousehold.findFirst({
      where: {
        inviteSlug: guestSlug,
        deletedAt: null,
        event: { slug: eventSlug, deletedAt: null },
      },
      include: {
        event: {
          include: {
            owner: { select: { email: true, fullName: true } },
            invitationDesign: { select: { isPublished: true } },
          },
        },
      },
    });

    return this.persistGuestHouseholdRsvp(household, dto);
  }

  async submitPublicEventRsvp(eventSlug: string, dto: PublicEventRsvpDto) {
    if (dto.status === RsvpStatus.PENDING) {
      throw new BadRequestException('Please select Accepted, Declined, or Maybe');
    }

    const event = await this.prisma.event.findUnique({
      where: { slug: eventSlug },
      include: {
        owner: { select: { email: true, fullName: true } },
        invitationDesign: { select: { isPublished: true } },
      },
    });

    if (!event || event.deletedAt || event.status !== EventStatus.PUBLISHED || !event.invitationDesign?.isPublished) {
      throw new NotFoundException('Event invitation is not published');
    }

    const rawToken = generateSecureToken(24);
    const base = normalizeHouseholdBaseSlug(dto.householdName);
    const inviteSlug = `${base}-${crypto.randomBytes(3).toString('hex')}`;

    const household = await this.prisma.guestHousehold.create({
      data: {
        eventId: event.id,
        householdName: dto.householdName.trim(),
        primaryContactName: dto.householdName.trim(),
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim().toLowerCase() || null,
        guestGroup: 'Self RSVP',
        maxAttendees: event.defaultMaxGuests,
        inviteSlug,
        tokenHash: hashTokenWithPepper(rawToken, this.pepper),
        encryptedToken: encryptTokenWithPepper(rawToken, this.pepper),
        tokenIssuedAt: new Date(),
        invitationStatus: InvitationStatus.OPENED,
        firstOpenedAt: new Date(),
        lastOpenedAt: new Date(),
      },
      include: {
        event: {
          include: {
            owner: { select: { email: true, fullName: true } },
            invitationDesign: { select: { isPublished: true } },
          },
        },
      },
    });

    const saved = await this.persistGuestHouseholdRsvp(household, dto);
    const appUrl = (this.config.get<string>('APP_URL') || 'http://localhost:3000').replace(/\/$/, '');
    return {
      ...saved,
      householdName: household.householdName,
      inviteSlug,
      personalInviteUrl: `${appUrl}/${event.slug}/${inviteSlug}`,
    };
  }

  private async persistGuestHouseholdRsvp(household: any, dto: SubmitRsvpDto) {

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

    const rawCfg = (event as unknown as { guestExperienceConfig?: Record<string, unknown> }).guestExperienceConfig;
    const hasExplicitCfg = Boolean(rawCfg && typeof rawCfg === 'object' && Object.keys(rawCfg).length > 0);
    const guestConfig = getEffectiveGuestConfig(
      hasExplicitCfg
        ? normalizeGuestExperienceConfig(rawCfg, (event as unknown as { eventType?: string }).eventType)
        : normalizeGuestExperienceConfig(
            {
              rsvp: {
                collectAdultCount: event.allowAdultsChildren !== false,
                collectChildCount: event.allowAdultsChildren !== false,
                collectTravelInfo: Boolean(event.collectTravelDetails),
                collectHospitality: Boolean(event.collectAccommodation || event.collectPickupDrop),
                collectAccommodation: Boolean(event.collectAccommodation),
                collectPickupRequired: Boolean(event.collectPickupDrop),
                collectDepartureDate: Boolean(event.collectDepartureDetails),
                collectDepartureTime: Boolean(event.collectDepartureDetails),
              } as never,
            },
            (event as unknown as { eventType?: string }).eventType,
          ),
    );

    const isDeclined = dto.status === RsvpStatus.DECLINED;
    if (isDeclined && !guestConfig.rsvp.showDeclineOption) {
      throw new BadRequestException(
        'Regretfully Decline is currently disabled for this invitation',
      );
    }
    const collectAdults = guestConfig.rsvp.collectAdultCount;
    const collectChildren = guestConfig.rsvp.collectChildCount;
    let adultsCount = isDeclined ? 0 : collectAdults ? (dto.adultsCount ?? 0) : 0;
    const childrenCount = isDeclined ? 0 : collectChildren ? (dto.childrenCount ?? 0) : 0;
    if (dto.status === RsvpStatus.ACCEPTED && !collectAdults && !collectChildren) {
      adultsCount = 1;
    }
    const totalRequested = adultsCount + childrenCount;
    const cleanedNames = dto.attendeeNames?.map((n) => n.trim()).filter(Boolean) ?? [];

    if (dto.status === RsvpStatus.ACCEPTED && (collectAdults || collectChildren) && totalRequested < 1) {
      throw new BadRequestException('Please indicate at least 1 attending guest');
    }
    if (
      dto.status === RsvpStatus.ACCEPTED &&
      event.attendeeNamesOptional === false &&
      cleanedNames.length === 0
    ) {
      throw new BadRequestException('Attendee names are required for this event');
    }
    if (totalRequested > 50) {
      throw new BadRequestException('Please contact the host directly for groups larger than 50 guests.');
    }

    const saved = await this.prisma.$transaction(async (tx) => {
      // Lock the household row to serialize concurrent RSVP updates
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM "GuestHousehold"
        WHERE id = ${household.id}::uuid AND "deletedAt" IS NULL
        FOR UPDATE
      `;
      if (!locked || locked.length === 0) {
        throw new NotFoundException('Invitation not found');
      }

      const existingRsvp = await tx.rSVP.findUnique({ where: { householdId: household.id } });

      const travelOn = guestConfig.rsvp.collectTravelInfo;
      const collectTravelNote = guestConfig.rsvp.collectAdditionalTravelDetails;
      const hospOn = guestConfig.rsvp.collectHospitality;

      const arrivalUnconfirmed = isDeclined
        ? false
        : travelOn && guestConfig.rsvp.collectArrivalDate
          ? Boolean(dto.arrivalUnconfirmed)
          : existingRsvp?.arrivalUnconfirmed ?? false;

      const parsedArrivalDate =
        !isDeclined && travelOn && guestConfig.rsvp.collectArrivalDate
          ? !arrivalUnconfirmed && dto.arrivalDate
            ? new Date(dto.arrivalDate)
            : null
          : isDeclined
            ? null
            : existingRsvp?.arrivalDate ?? null;

      const nextArrivalTime =
        !isDeclined && travelOn && guestConfig.rsvp.collectArrivalTime
          ? !arrivalUnconfirmed
            ? dto.arrivalTime?.trim() || null
            : null
          : isDeclined
            ? null
            : existingRsvp?.arrivalTime ?? null;

      const nextTravelNote =
        !isDeclined && travelOn && collectTravelNote
          ? dto.travelNote?.trim() || null
          : isDeclined
            ? null
            : existingRsvp?.travelNote ?? null;

      const parsedDepartureDate =
        !isDeclined && travelOn && guestConfig.rsvp.collectDepartureDate
          ? dto.departureDate
            ? new Date(dto.departureDate)
            : null
          : isDeclined
            ? null
            : existingRsvp?.departureDate ?? null;

      const nextDepartureTime =
        !isDeclined && travelOn && guestConfig.rsvp.collectDepartureTime
          ? dto.departureTime?.trim() || null
          : isDeclined
            ? null
            : existingRsvp?.departureTime ?? null;

      const allowedModes = guestConfig.rsvp.allowedTransportModes ?? [];
      const fallbackTotal = Math.max(1, adultsCount + childrenCount);
      const sanitizeModeDetails = (g: TravelGroupDto) => {
        const transportMode = allowedModes.includes(g.transportMode)
          ? g.transportMode
          : allowedModes[0] || g.transportMode;
        const allowModeFields =
          (transportMode === 'FLIGHT' && guestConfig.rsvp.collectFlightDetails) ||
          (transportMode === 'TRAIN' && guestConfig.rsvp.collectTrainDetails) ||
          (transportMode === 'BUS' && guestConfig.rsvp.collectBusDetails) ||
          (transportMode === 'CAR' && guestConfig.rsvp.collectVehicleDetails);
        const allowOtherNotes =
          transportMode === 'OTHER' && guestConfig.rsvp.collectAdditionalTravelDetails;
        return {
          id: g.id,
          label: guestConfig.rsvp.collectGroupName ? g.label?.trim() || undefined : undefined,
          travellersCount: guestConfig.rsvp.collectTravellerCount
            ? Math.max(1, Number(g.travellersCount) || 1)
            : fallbackTotal,
          arrivalDate: guestConfig.rsvp.collectArrivalDate ? g.arrivalDate || undefined : undefined,
          arrivalTime: guestConfig.rsvp.collectArrivalTime ? g.arrivalTime?.trim() || undefined : undefined,
          transportMode,
          departureCity: allowModeFields ? g.departureCity?.trim() || undefined : undefined,
          arrivalPoint: allowModeFields ? g.arrivalPoint?.trim() || undefined : undefined,
          carrierNumber: allowModeFields ? g.carrierNumber?.trim() || undefined : undefined,
          notes: allowOtherNotes ? g.notes?.trim() || undefined : undefined,
        };
      };

      const sanitizedTravelGroups = isDeclined
        ? []
        : travelOn && guestConfig.rsvp.collectTransportMode
          ? allowedModes.length > 0 && Array.isArray(dto.travelGroups)
            ? dto.travelGroups
                .slice(0, guestConfig.rsvp.allowMultipleTravelGroups ? 10 : 1)
                .map(sanitizeModeDetails)
            : []
          : (existingRsvp?.travelGroups as unknown[]) ?? [];

      const rsvpPayload = {
        status: dto.status,
        adultsCount,
        childrenCount,
        attendeeNames: cleanedNames,
        guestMessage:
          guestConfig.rsvp.collectAdditionalNotes || guestConfig.rsvp.collectDietaryPreferences
            ? dto.guestMessage?.trim() || null
            : existingRsvp?.guestMessage ?? null,
        arrivalDate: parsedArrivalDate,
        arrivalTime: nextArrivalTime,
        arrivalUnconfirmed,
        travelNote: nextTravelNote,
        travelGroups: sanitizedTravelGroups as Prisma.InputJsonValue,
        needsAccommodation: isDeclined
          ? false
          : hospOn && guestConfig.rsvp.collectAccommodation
            ? Boolean(dto.needsAccommodation)
            : existingRsvp?.needsAccommodation ?? false,
        checkInDate:
          !isDeclined && hospOn && guestConfig.rsvp.collectCheckInDate
            ? dto.checkInDate
              ? new Date(dto.checkInDate)
              : null
            : isDeclined
              ? null
              : existingRsvp?.checkInDate ?? null,
        checkOutDate:
          !isDeclined && hospOn && guestConfig.rsvp.collectCheckOutDate
            ? dto.checkOutDate
              ? new Date(dto.checkOutDate)
              : null
            : isDeclined
              ? null
              : existingRsvp?.checkOutDate ?? null,
        needsPickup: isDeclined
          ? false
          : hospOn && guestConfig.rsvp.collectPickupRequired
            ? Boolean(dto.needsPickup)
            : existingRsvp?.needsPickup ?? false,
        needsDrop: isDeclined
          ? false
          : hospOn && guestConfig.rsvp.collectDropRequired
            ? Boolean(dto.needsDrop)
            : existingRsvp?.needsDrop ?? false,
        pickupLocation:
          !isDeclined && hospOn && guestConfig.rsvp.collectPickupLocation
            ? dto.pickupLocation?.trim() || null
            : isDeclined
              ? null
              : existingRsvp?.pickupLocation ?? null,
        hospitalityNotes:
          !isDeclined && hospOn && guestConfig.rsvp.collectHospitalityNotes
            ? dto.hospitalityNotes?.trim() || null
            : isDeclined
              ? null
              : existingRsvp?.hospitalityNotes ?? null,
        specialArrangements:
          !isDeclined && hospOn && guestConfig.rsvp.collectSpecialRequests
            ? dto.specialArrangements?.trim() || null
            : isDeclined
              ? null
              : existingRsvp?.specialArrangements ?? null,
        departureDate: parsedDepartureDate,
        departureTime: nextDepartureTime,
        departureMode:
          !isDeclined && travelOn && (guestConfig.rsvp.collectDepartureDate || guestConfig.rsvp.collectDepartureTime)
            ? dto.departureMode?.trim() || null
            : isDeclined
              ? null
              : existingRsvp?.departureMode ?? null,
        departureAssistance:
          !isDeclined && travelOn && (guestConfig.rsvp.collectDepartureDate || guestConfig.rsvp.collectDepartureTime)
            ? dto.departureAssistance?.trim() || null
            : isDeclined
              ? null
              : existingRsvp?.departureAssistance ?? null,
        submittedByGuest: true,
        lastModifiedBy: household.householdName,
        respondedAt: new Date(),
      };

      const rsvp = await tx.rSVP.upsert({
        where: { householdId: household.id },
        update: rsvpPayload,
        create: {
          eventId: event.id,
          householdId: household.id,
          ...rsvpPayload,
        },
      });

      if (guestConfig.rsvp.collectFunctionAttendance && dto.functionRsvps && dto.functionRsvps.length > 0) {
        await tx.functionRSVP.deleteMany({ where: { rsvpId: rsvp.id } });
        const validFunctions = await tx.eventFunction.findMany({
          where: { eventId: event.id, deletedAt: null, isPublished: true },
          select: { id: true },
        });
        const validIds = new Set(validFunctions.map((f) => f.id));

        const rows = dto.functionRsvps
          .filter((item) => validIds.has(item.functionId))
          .map((item) => {
            const isAttending = dto.status !== RsvpStatus.DECLINED && item.attending;
            if (!isAttending) {
              return {
                rsvpId: rsvp.id,
                functionId: item.functionId,
                attending: false,
                adultsCount: 0,
                childrenCount: 0,
              };
            }
            const fnAdults = item.adultsCount ?? adultsCount;
            const fnChildren =
              event.allowAdultsChildren === false ? 0 : (item.childrenCount ?? childrenCount);
            if (fnAdults + fnChildren > totalRequested) {
              throw new BadRequestException(
                `Function attendee count (${fnAdults + fnChildren}) cannot exceed your household RSVP count (${totalRequested}).`,
              );
            }
            return {
              rsvpId: rsvp.id,
              functionId: item.functionId,
              attending: fnAdults + fnChildren > 0,
              adultsCount: fnAdults,
              childrenCount: fnChildren,
            };
          });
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
    const eventRow = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: {
        eventType: true,
        guestExperienceConfig: true,
        collectTravelDetails: true,
        collectAccommodation: true,
        collectPickupDrop: true,
      },
    });
    const rawCfg = (eventRow?.guestExperienceConfig as Record<string, unknown> | undefined) || {};
    const guestConfig = getEffectiveGuestConfig(
      Object.keys(rawCfg).length > 0
        ? normalizeGuestExperienceConfig(rawCfg, eventRow?.eventType)
        : normalizeGuestExperienceConfig(
            {
              rsvp: {
                collectTravelInfo: Boolean(eventRow?.collectTravelDetails),
                collectHospitality: Boolean(
                  eventRow?.collectAccommodation || eventRow?.collectPickupDrop,
                ),
                collectAccommodation: Boolean(eventRow?.collectAccommodation),
                collectPickupRequired: Boolean(eventRow?.collectPickupDrop),
              } as never,
            },
            eventRow?.eventType,
          ),
    );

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
          fnAdults += match.adultsCount > 0 || match.childrenCount > 0 ? match.adultsCount : h.rsvp.adultsCount;
          fnChildren += match.adultsCount > 0 || match.childrenCount > 0 ? match.childrenCount : h.rsvp.childrenCount;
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

    const arrivalsByDateMap = new Map<string, { households: number; attendees: number }>();
    const transportModes: Record<string, number> = {
      FLIGHT: 0,
      TRAIN: 0,
      BUS: 0,
      CAR: 0,
      OTHER: 0,
    };
    const expectedArrivalTimes: Array<{
      householdName: string;
      arrivalDate: string;
      arrivalTime: string;
    }> = [];
    let travelAssistanceCount = 0;

    let accommodationRequiredCount = 0;
    let pickupRequiredCount = 0;
    let dropRequiredCount = 0;
    const staySchedule: Array<{
      householdName: string;
      checkInDate: string | null;
      checkOutDate: string | null;
      pickupLocation: string | null;
      needsAccommodation: boolean;
      needsPickup: boolean;
      needsDrop: boolean;
    }> = [];

    for (const h of filtered) {
      if (h.rsvp?.status === RsvpStatus.DECLINED || !h.rsvp || h.rsvp.status === RsvpStatus.PENDING) {
        continue;
      }
      const totalParty = (h.rsvp.adultsCount || 0) + (h.rsvp.childrenCount || 0);
      const dateKey = h.rsvp.arrivalUnconfirmed
        ? 'Unconfirmed'
        : h.rsvp.arrivalDate
          ? new Date(h.rsvp.arrivalDate).toISOString().slice(0, 10)
          : 'Not Specified';

      if (h.rsvp.arrivalDate || h.rsvp.arrivalUnconfirmed) {
        const cur = arrivalsByDateMap.get(dateKey) || { households: 0, attendees: 0 };
        arrivalsByDateMap.set(dateKey, {
          households: cur.households + 1,
          attendees: cur.attendees + totalParty,
        });
      }
      if (h.rsvp.arrivalDate && h.rsvp.arrivalTime) {
        expectedArrivalTimes.push({
          householdName: h.householdName,
          arrivalDate: new Date(h.rsvp.arrivalDate).toISOString().slice(0, 10),
          arrivalTime: h.rsvp.arrivalTime,
        });
      }
      const groups = Array.isArray(h.rsvp.travelGroups)
        ? (h.rsvp.travelGroups as Array<{ transportMode?: string; travellersCount?: number }>)
        : [];
      for (const g of groups) {
        const mode = g.transportMode && g.transportMode in transportModes ? g.transportMode : 'OTHER';
        transportModes[mode] += g.travellersCount ?? 1;
      }
      if (groups.length > 0 || h.rsvp.needsPickup || h.rsvp.needsDrop) {
        travelAssistanceCount += 1;
      }

      if (h.rsvp.needsAccommodation) accommodationRequiredCount += 1;
      if (h.rsvp.needsPickup) pickupRequiredCount += 1;
      if (h.rsvp.needsDrop) dropRequiredCount += 1;
      if (
        h.rsvp.needsAccommodation ||
        h.rsvp.needsPickup ||
        h.rsvp.needsDrop ||
        h.rsvp.checkInDate ||
        h.rsvp.checkOutDate
      ) {
        staySchedule.push({
          householdName: h.householdName,
          checkInDate: h.rsvp.checkInDate ? new Date(h.rsvp.checkInDate).toISOString().slice(0, 10) : null,
          checkOutDate: h.rsvp.checkOutDate ? new Date(h.rsvp.checkOutDate).toISOString().slice(0, 10) : null,
          pickupLocation: h.rsvp.pickupLocation || null,
          needsAccommodation: h.rsvp.needsAccommodation,
          needsPickup: h.rsvp.needsPickup,
          needsDrop: h.rsvp.needsDrop,
        });
      }
    }

    return {
      summary: {
        totalHouseholds: filtered.length,
        respondedCount: accepted + declined + maybe,
        accepted,
        declined,
        maybe,
        pending,
        totalAdults,
        totalChildren,
        totalAttendees: totalAdults + totalChildren,
      },
      travelAnalytics: guestConfig.rsvp.collectTravelInfo
        ? {
            arrivalsByDate: Array.from(arrivalsByDateMap.entries())
              .map(([date, counts]) => ({ date, ...counts }))
              .sort((a, b) => a.date.localeCompare(b.date)),
            transportModes,
            expectedArrivalTimes,
            travelAssistanceCount,
          }
        : null,
      hospitalityAnalytics: guestConfig.rsvp.collectHospitality
        ? {
            accommodationRequiredCount,
            pickupRequiredCount,
            dropRequiredCount,
            staySchedule,
          }
        : null,
      functionTotals,
      items: filtered.map((h) => ({
        householdId: h.id,
        householdName: h.householdName,
        guestGroup: h.guestGroup,
        familySide: h.familySide,
        invitationStatus: h.invitationStatus,
        rsvp: h.rsvp ?? {
          status: RsvpStatus.PENDING,
          adultsCount: 0,
          childrenCount: 0,
          attendeeNames: [],
          guestMessage: null,
          arrivalDate: null,
          arrivalTime: null,
          arrivalUnconfirmed: false,
          travelNote: null,
          travelGroups: [],
          needsAccommodation: false,
          checkInDate: null,
          checkOutDate: null,
          needsPickup: false,
          needsDrop: false,
          pickupLocation: null,
          hospitalityNotes: null,
          specialArrangements: null,
          departureDate: null,
          departureTime: null,
          departureMode: null,
          departureAssistance: null,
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
      'RSVP Status',
      'Adults',
      'Children',
      'Total Attending',
      'Attendee Names',
      'Arrival Date',
      'Arrival Time',
      'Travel Note',
      'Travel Modes',
      'Accommodation Needed',
      'Check-In Date',
      'Check-Out Date',
      'Pickup Needed',
      'Drop Needed',
      'Pickup Location',
      'Departure Date',
      'Message',
      'Responded At',
    ].join(',');

    const rows = data.items.map((item) => {
      const groups = Array.isArray(item.rsvp.travelGroups)
        ? (item.rsvp.travelGroups as Array<{ transportMode?: string; travellersCount?: number }>)
        : [];
      const travelSummary = groups
        .map((g) => `${g.transportMode || 'OTHER'} (${g.travellersCount ?? 1})`)
        .join('; ');
      return [
        item.householdName,
        item.guestGroup,
        item.familySide,
        item.rsvp.status,
        item.rsvp.adultsCount,
        item.rsvp.childrenCount,
        item.rsvp.adultsCount + item.rsvp.childrenCount,
        (item.rsvp.attendeeNames || []).join('; '),
        item.rsvp.arrivalUnconfirmed
          ? 'Unconfirmed'
          : item.rsvp.arrivalDate
            ? new Date(item.rsvp.arrivalDate).toISOString().slice(0, 10)
            : '',
        item.rsvp.arrivalTime || '',
        item.rsvp.travelNote || '',
        travelSummary,
        item.rsvp.needsAccommodation ? 'Yes' : 'No',
        item.rsvp.checkInDate
          ? new Date(item.rsvp.checkInDate).toISOString().slice(0, 10)
          : '',
        item.rsvp.checkOutDate
          ? new Date(item.rsvp.checkOutDate).toISOString().slice(0, 10)
          : '',
        item.rsvp.needsPickup ? 'Yes' : 'No',
        item.rsvp.needsDrop ? 'Yes' : 'No',
        item.rsvp.pickupLocation || '',
        item.rsvp.departureDate
          ? new Date(item.rsvp.departureDate).toISOString().slice(0, 10)
          : '',
        item.rsvp.guestMessage,
        item.rsvp.respondedAt ? new Date(item.rsvp.respondedAt).toISOString() : '',
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    return [header, ...rows].join('\n');
  }
}

@ApiTags('Public Guest RSVP')
@Controller('public')
export class PublicRsvpController {
  constructor(private readonly rsvpService: RsvpService) {}

  @Post('invite/:token/rsvp')
  @ApiOperation({ summary: 'Submit or update household RSVP via invitation token' })
  submit(@Param('token') token: string, @Body() dto: SubmitRsvpDto) {
    return this.rsvpService.submitGuestRsvp(token, dto);
  }

  @Post('event/:slug/rsvp')
  @ApiOperation({ summary: 'Submit RSVP directly from branded public event link' })
  submitForEventSlug(@Param('slug') slug: string, @Body() dto: PublicEventRsvpDto) {
    return this.rsvpService.submitPublicEventRsvp(slug, dto);
  }

  @Post('event/:slug/guest/:guestSlug/rsvp')
  @ApiOperation({ summary: 'Submit or update household RSVP via branded guest URL' })
  submitByGuestSlug(
    @Param('slug') slug: string,
    @Param('guestSlug') guestSlug: string,
    @Body() dto: SubmitRsvpDto,
  ) {
    return this.rsvpService.submitGuestRsvpBySlug(slug, guestSlug, dto);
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
  exports: [RsvpService],
})
export class RsvpModule {}
