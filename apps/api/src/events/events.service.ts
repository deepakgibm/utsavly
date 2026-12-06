import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  EventMemberRole,
  EventStatus,
  EventTypeSlug,
  Prisma,
  RsvpStatus,
  TaskStatus,
} from '@prisma/client';
import {
  ALL_COLLABORATOR_PERMISSIONS,
  DEFAULT_PLANNING_CATEGORIES,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { sanitizeSlug } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';
import { CreateEventDto, UpdateEventDto } from './dto/events.dto';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  async listUserEvents(userId: string) {
    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        OR: [
          { ownerId: userId },
          {
            members: {
              some: {
                userId,
                inviteStatus: 'ACCEPTED',
              },
            },
          },
        ],
      },
      include: {
        invitationDesign: {
          select: {
            id: true,
            isPublished: true,
            themeId: true,
            theme: { select: { name: true, slug: true } },
          },
        },
        _count: {
          select: {
            households: { where: { deletedAt: null } },
            functions: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createEvent(user: AuthUser, dto: CreateEventDto) {
    // Enforce centralized subscription limit for active events (respects expiry & event pass)
    await this.subscriptions.assertCanCreateEvent(user.id);

    const template = dto.templateId
      ? await this.prisma.eventTemplate.findUnique({ where: { id: dto.templateId } })
      : await this.prisma.eventTemplate.findFirst({ where: { eventType: dto.eventType, isActive: true } });

    let theme = dto.themeId
      ? await this.prisma.invitationTheme.findUnique({ where: { id: dto.themeId } })
      : await this.prisma.invitationTheme.findFirst({
          where: { category: dto.eventType, isActive: true },
        });
    if (!theme) {
      theme = await this.prisma.invitationTheme.findFirst({ where: { isActive: true } });
    }
    if (!theme) {
      throw new NotFoundException('No active invitation theme available');
    }

    const slug = sanitizeSlug(dto.title);

    const created = await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          ownerId: user.id,
          templateId: template?.id || null,
          eventType: dto.eventType,
          slug,
          title: dto.title.trim(),
          subtitle: dto.subtitle?.trim() || null,
          hostNames: dto.hostNames.trim(),
          honoreePrimaryName: dto.honoreePrimaryName?.trim() || null,
          honoreeSecondaryName: dto.honoreeSecondaryName?.trim() || null,
          familyNames: dto.familyNames?.trim() || null,
          description: dto.description?.trim() || null,
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          timezone: dto.timezone || 'Asia/Kolkata',
          city: dto.city?.trim() || null,
          primaryVenueName: dto.primaryVenueName?.trim() || null,
          coverImageUrl: dto.coverImageUrl?.trim() || theme.previewImageUrl || null,
          status: EventStatus.DRAFT,
          rsvpEnabled: dto.rsvpEnabled ?? true,
          rsvpDeadline: dto.rsvpDeadline ? new Date(dto.rsvpDeadline) : null,
          defaultMaxGuests: dto.defaultMaxGuests ?? 4,
          allowAdultsChildren: dto.allowAdultsChildren ?? true,
          attendeeNamesOptional: dto.attendeeNamesOptional ?? true,
          maybeResponseEnabled: dto.maybeResponseEnabled ?? true,
        },
      });

      await tx.eventMember.create({
        data: {
          eventId: event.id,
          userId: user.id,
          invitedEmail: user.email,
          role: EventMemberRole.OWNER,
          permissions: ALL_COLLABORATOR_PERMISSIONS,
          inviteStatus: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });

      const coupleOrHost =
        dto.eventType === EventTypeSlug.WEDDING && dto.honoreePrimaryName && dto.honoreeSecondaryName
          ? `${dto.honoreePrimaryName} & ${dto.honoreeSecondaryName}`
          : dto.honoreePrimaryName || dto.hostNames;

      await tx.invitationDesign.create({
        data: {
          eventId: event.id,
          themeId: theme.id,
          isPublished: false,
          headline: dto.title.trim(),
          subheadline: dto.subtitle?.trim() || 'Cordially invites you',
          coupleOrHostNames: coupleOrHost,
          familyBlessings: dto.familyNames?.trim() || dto.hostNames.trim(),
          invitationMessage:
            dto.description?.trim() ||
            'Join us as we celebrate this cherished milestone together with family and friends.',
          coverImageUrl: dto.coverImageUrl?.trim() || theme.previewImageUrl || null,
          customPalette: theme.defaultPalette as Prisma.InputJsonValue,
          customFonts: theme.defaultFonts as Prisma.InputJsonValue,
        },
      });

      if (dto.functions && dto.functions.length > 0) {
        for (let i = 0; i < dto.functions.length; i++) {
          const fn = dto.functions[i];
          await tx.eventFunction.create({
            data: {
              eventId: event.id,
              title: fn.title.trim(),
              description: fn.description?.trim() || null,
              functionDate: new Date(fn.functionDate),
              startTime: fn.startTime,
              endTime: fn.endTime || null,
              venueName: fn.venueName?.trim() || dto.primaryVenueName || null,
              address: fn.address?.trim() || null,
              googleMapsUrl: fn.googleMapsUrl?.trim() || null,
              dressCode: fn.dressCode?.trim() || null,
              imageUrl: fn.imageUrl?.trim() || null,
              audienceGroups: fn.audienceGroups || [],
              publishedNotes: fn.publishedNotes?.trim() || null,
              sortOrder: i + 1,
            },
          });
        }
      }

      const categoryList = Array.isArray(template?.defaultCategories)
        ? (template?.defaultCategories as string[])
        : [...DEFAULT_PLANNING_CATEGORIES];

      for (let i = 0; i < categoryList.length; i++) {
        await tx.planningCategory.create({
          data: {
            eventId: event.id,
            name: categoryList[i],
            sortOrder: i + 1,
          },
        });
      }

      return event;
    });

    await this.audit.log({
      actorUserId: user.id,
      eventId: created.id,
      action: 'EVENT_CREATED',
      entityType: 'Event',
      entityId: created.id,
      metadata: { eventType: created.eventType },
    });

    return this.getEventDetails(created.id);
  }

  async getEventDetails(eventId: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      include: {
        template: true,
        invitationDesign: { include: { theme: true } },
        functions: { where: { deletedAt: null }, orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }] },
        venues: { where: { deletedAt: null } },
      },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async updateEvent(eventId: string, userId: string, dto: UpdateEventDto) {
    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle?.trim() || null } : {}),
        ...(dto.hostNames !== undefined ? { hostNames: dto.hostNames.trim() } : {}),
        ...(dto.honoreePrimaryName !== undefined
          ? { honoreePrimaryName: dto.honoreePrimaryName?.trim() || null }
          : {}),
        ...(dto.honoreeSecondaryName !== undefined
          ? { honoreeSecondaryName: dto.honoreeSecondaryName?.trim() || null }
          : {}),
        ...(dto.familyNames !== undefined ? { familyNames: dto.familyNames?.trim() || null } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.startDate !== undefined ? { startDate: new Date(dto.startDate) } : {}),
        ...(dto.endDate !== undefined ? { endDate: new Date(dto.endDate) } : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.primaryVenueName !== undefined
          ? { primaryVenueName: dto.primaryVenueName?.trim() || null }
          : {}),
        ...(dto.coverImageUrl !== undefined
          ? { coverImageUrl: dto.coverImageUrl?.trim() || null }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.rsvpEnabled !== undefined ? { rsvpEnabled: dto.rsvpEnabled } : {}),
        ...(dto.rsvpDeadline !== undefined
          ? { rsvpDeadline: dto.rsvpDeadline ? new Date(dto.rsvpDeadline) : null }
          : {}),
        ...(dto.defaultMaxGuests !== undefined ? { defaultMaxGuests: dto.defaultMaxGuests } : {}),
        ...(dto.allowAdultsChildren !== undefined
          ? { allowAdultsChildren: dto.allowAdultsChildren }
          : {}),
        ...(dto.attendeeNamesOptional !== undefined
          ? { attendeeNamesOptional: dto.attendeeNamesOptional }
          : {}),
        ...(dto.maybeResponseEnabled !== undefined
          ? { maybeResponseEnabled: dto.maybeResponseEnabled }
          : {}),
        ...(dto.travelNotes !== undefined ? { travelNotes: dto.travelNotes?.trim() || null } : {}),
        ...(dto.guestContactPhone !== undefined
          ? { guestContactPhone: dto.guestContactPhone?.trim() || null }
          : {}),
        ...(dto.guestContactEmail !== undefined
          ? { guestContactEmail: dto.guestContactEmail?.trim() || null }
          : {}),
      },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_UPDATED',
      entityType: 'Event',
      entityId: eventId,
    });

    return updated;
  }

  async softDeleteEvent(eventId: string, userId: string, isOwner: boolean) {
    if (!isOwner) {
      throw new ForbiddenException('Only the event owner can delete an event');
    }
    await this.prisma.event.update({
      where: { id: eventId },
      data: { deletedAt: new Date(), status: EventStatus.ARCHIVED },
    });
    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_DELETED',
      entityType: 'Event',
      entityId: eventId,
    });
    return { deleted: true };
  }

  async getEventOverview(eventId: string) {
    const [households, rsvps, upcomingFunctions, pendingTasks, completedTasks] =
      await Promise.all([
        this.prisma.guestHousehold.count({ where: { eventId, deletedAt: null } }),
        this.prisma.rSVP.findMany({
          where: { eventId, household: { deletedAt: null } },
          select: { status: true, adultsCount: true, childrenCount: true },
        }),
        this.prisma.eventFunction.findMany({
          where: { eventId, deletedAt: null, functionDate: { gte: new Date() } },
          orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
          take: 5,
        }),
        this.prisma.planningTask.count({
          where: { eventId, deletedAt: null, status: { not: TaskStatus.COMPLETED } },
        }),
        this.prisma.planningTask.count({
          where: { eventId, deletedAt: null, status: TaskStatus.COMPLETED },
        }),
      ]);

    let accepted = 0;
    let declined = 0;
    let maybe = 0;
    let attendingAdults = 0;
    let attendingChildren = 0;

    for (const r of rsvps) {
      if (r.status === RsvpStatus.ACCEPTED) {
        accepted += 1;
        attendingAdults += r.adultsCount;
        attendingChildren += r.childrenCount;
      } else if (r.status === RsvpStatus.DECLINED) {
        declined += 1;
      } else if (r.status === RsvpStatus.MAYBE) {
        maybe += 1;
      }
    }

    const pendingRsvps = Math.max(0, households - accepted - declined - maybe);

    return {
      totalHouseholds: households,
      acceptedRsvps: accepted,
      declinedRsvps: declined,
      maybeRsvps: maybe,
      pendingRsvps,
      attendingAdults,
      attendingChildren,
      totalAttending: attendingAdults + attendingChildren,
      upcomingFunctions,
      pendingTasks,
      completedTasks,
    };
  }
}
