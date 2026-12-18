import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EventMemberRole,
  EventStatus,
  EventTypeSlug,
  EventVendorStatus,
  OrganizationMembershipStatus,
  OrganizationRole,
  OrganizationStatus,
  Prisma,
  RequirementStatus,
  RsvpStatus,
  TaskStatus,
} from '@prisma/client';
import {
  ALL_COLLABORATOR_PERMISSIONS,
  computeFunctionReadiness,
  DEFAULT_PLANNING_CATEGORIES,
  getDefaultEnvelopeDesignConfig,
  getDefaultHinduWeddingCardConfig,
  getEffectiveGuestConfig,
  getOrganizationRoleCapabilities,
  getRamMandirThemeFonts,
  getRamMandirThemePalette,
  getStandardThemeFonts,
  getStandardThemePalette,
  isValidEventSlug,
  isValidHttpUrl,
  normalizeCustomSlug,
  normalizeGuestExperienceConfig,
  RAM_MANDIR_THEME_META,
  RESERVED_EVENT_SLUGS,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  suggestEventSlug,
  V2_FEATURE_FLAG_KEYS,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { sanitizeSlug } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';
import { CreateEventDto, UpdateEventDto, UpdateEventLifecycleDto } from './dto/events.dto';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  async listUserEvents(userId: string, organizationIdFilter?: string) {
    // Load user's active organization memberships to enforce org-level revocation
    const activeOrgMemberships = await this.prisma.organizationMember.findMany({
      where: {
        userId,
        status: OrganizationMembershipStatus.ACTIVE,
        organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
      },
      select: { organizationId: true, role: true },
    });
    const orgRoleMap = new Map(activeOrgMemberships.map((m) => [m.organizationId, m.role]));
    const activeOrgIds = [...orgRoleMap.keys()];
    const adminOrgIds = activeOrgMemberships
      .filter((m) => m.role === OrganizationRole.OWNER || m.role === OrganizationRole.ADMIN)
      .map((m) => m.organizationId);

    const events = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        ...(organizationIdFilter === 'personal'
          ? { organizationId: null }
          : organizationIdFilter
            ? { organizationId: organizationIdFilter }
            : {}),
        OR: [
          { ownerId: userId },
          ...(adminOrgIds.length > 0 ? [{ organizationId: { in: adminOrgIds } }] : []),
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
        organization: { select: { id: true, name: true, slug: true } },
        client: { select: { id: true, name: true } },
        members: {
          where: { userId, inviteStatus: 'ACCEPTED' },
          select: { id: true, role: true },
        },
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

    return events.filter((ev) => {
      if (!ev.organizationId) {
        return true;
      }
      const role = orgRoleMap.get(ev.organizationId);
      if (!role) {
        return false;
      }
      if (role === OrganizationRole.OWNER || role === OrganizationRole.ADMIN) {
        return true;
      }
      return ev.members.length > 0;
    });
  }

  private async resolveUniqueEventSlug(
    desiredRaw: string | undefined,
    fallback: { primaryName?: string | null; secondaryName?: string | null; title?: string | null },
    excludeEventId?: string,
  ): Promise<string> {
    if (desiredRaw !== undefined && desiredRaw.trim().length > 0) {
      const cleaned = normalizeCustomSlug(desiredRaw);
      if (!isValidEventSlug(cleaned)) {
        throw new BadRequestException(
          RESERVED_EVENT_SLUGS.has(cleaned)
            ? `"${cleaned}" is a reserved platform path. Please choose another link name.`
            : 'Custom invitation link must be 3–60 lowercase letters, numbers, or hyphens.',
        );
      }
      const conflict = await this.prisma.event.findFirst({
        where: {
          slug: cleaned,
          ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
        },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictException(
          `The invitation link "${cleaned}" is already taken. Try adding a city or year.`,
        );
      }
      return cleaned;
    }

    const base = suggestEventSlug(fallback);
    const candidates = [base];
    for (let i = 2; i <= 15; i++) {
      candidates.push(`${base}${i}`);
    }
    const existing = await this.prisma.event.findMany({
      where: { slug: { in: candidates } },
      select: { slug: true },
    });
    const taken = new Set(existing.map((e) => e.slug));
    const available = candidates.find((c) => !taken.has(c) && isValidEventSlug(c));
    return available || sanitizeSlug(base);
  }

  async checkSlugAvailability(rawSlug: string, excludeEventId?: string) {
    const slug = normalizeCustomSlug(rawSlug || '');
    if (!isValidEventSlug(slug)) {
      return {
        slug,
        valid: false,
        available: false,
        reason: RESERVED_EVENT_SLUGS.has(slug)
          ? 'This name is reserved by Hamara Utsav. Please try a different name.'
          : 'Use 3–60 lowercase letters, numbers, or hyphens.',
      };
    }
    const conflict = await this.prisma.event.findFirst({
      where: {
        slug,
        ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
      },
      select: { id: true },
    });
    return {
      slug,
      valid: true,
      available: !conflict,
      reason: conflict ? 'Already in use by another celebration.' : undefined,
    };
  }

  async createEvent(user: AuthUser, dto: CreateEventDto) {
    let orgQuotaOwnerId: string | null = null;
    if (dto.organizationId) {
      const orgMember = await this.prisma.organizationMember.findFirst({
        where: {
          organizationId: dto.organizationId,
          userId: user.id,
          status: OrganizationMembershipStatus.ACTIVE,
          organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
        },
        include: { organization: { select: { createdById: true } } },
      });
      if (!orgMember || !getOrganizationRoleCapabilities(orgMember.role).canCreateEvents) {
        throw new ForbiddenException(
          'You do not have permission to create events in this organization',
        );
      }
      orgQuotaOwnerId = orgMember.organization.createdById;

      if (dto.clientId) {
        const client = await this.prisma.agencyClient.findFirst({
          where: { id: dto.clientId, organizationId: dto.organizationId, deletedAt: null },
          select: { id: true },
        });
        if (!client) {
          throw new BadRequestException('Selected client does not belong to this organization');
        }
      }
      if (dto.leadManagerId) {
        const managerMember = await this.prisma.organizationMember.findFirst({
          where: {
            organizationId: dto.organizationId,
            userId: dto.leadManagerId,
            status: OrganizationMembershipStatus.ACTIVE,
          },
          select: { id: true },
        });
        if (!managerMember) {
          throw new BadRequestException('Lead manager must be an active member of this organization');
        }
      }
    }

    // Enforce centralized subscription limit for active events (respects expiry & event pass)
    await this.subscriptions.assertCanCreateEvent(user.id, orgQuotaOwnerId);
    if (dto.slug?.trim()) {
      await this.subscriptions.assertCanUseCustomSlug(user.id, dto.slug);
    }

    const template = dto.templateId
      ? await this.prisma.eventTemplate.findUnique({ where: { id: dto.templateId } })
      : await this.prisma.eventTemplate.findFirst({ where: { eventType: dto.eventType, isActive: true } });

    const isWedding = dto.eventType === EventTypeSlug.WEDDING;
    const culturalDecoupled = await this.subscriptions.isFeatureEnabled(
      V2_FEATURE_FLAG_KEYS.CULTURAL_DECOUPLING,
    );
    const activeAllowedSlugs = [RAM_MANDIR_THEME_META.slug, STANDARD_THEME_SLUG];
    let theme = dto.themeId
      ? await this.prisma.invitationTheme.findFirst({
          where: {
            id: dto.themeId,
            isActive: true,
            ...(culturalDecoupled ? {} : { slug: { in: activeAllowedSlugs } }),
          },
        })
      : null;

    if (theme && theme.isPremium) {
      const strict = await this.subscriptions.isFeatureEnabled(
        V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS,
      );
      if (strict) {
        const ent = await this.subscriptions.resolveEntitlements(user.id);
        if (!ent.limits.allowPremiumThemes) {
          throw new ForbiddenException(
            `Selected theme requires a Premium or Professional plan (current: ${ent.limits.displayName}).`,
          );
        }
      }
    }

    if (!theme) {
      theme = await this.prisma.invitationTheme.findUnique({
        where: { slug: isWedding ? STANDARD_THEME_SLUG : RAM_MANDIR_THEME_META.slug },
      });
    }
    if (!theme) {
      theme = await this.prisma.invitationTheme.findUnique({
        where: { slug: RAM_MANDIR_THEME_META.slug },
      });
    }
    if (!theme) {
      theme = await this.prisma.invitationTheme.create({
        data: {
          slug: RAM_MANDIR_THEME_META.slug,
          name: RAM_MANDIR_THEME_META.name,
          category: EventTypeSlug.WEDDING,
          description:
            'Inspired by Shri Ram Janmabhoomi Mandir, Ayodhya: Nagara shikhara arches, carved sandstone pillars, marigold & lotus motifs, saffron-ivory-gold palette, and optional Sanskrit shloka.',
          previewImageUrl: RAM_MANDIR_THEME_META.previewImageUrl,
          isPremium: false,
          isActive: true,
          defaultPalette: getRamMandirThemePalette(),
          defaultFonts: getRamMandirThemeFonts(),
          layoutConfig: { variant: 'ram-mandir-nagara-arch', motif: 'ayodhya-sandstone-saffron' },
        },
      });
    }
    const defaultPalette =
      theme.slug === STANDARD_THEME_SLUG
        ? getStandardThemePalette()
        : (theme.defaultPalette as Record<string, string>) || getRamMandirThemePalette();
    const defaultFonts =
      theme.slug === STANDARD_THEME_SLUG
        ? getStandardThemeFonts()
        : (theme.defaultFonts as Record<string, string>) || getRamMandirThemeFonts();

    const slug = await this.resolveUniqueEventSlug(dto.slug, {
      primaryName: dto.honoreePrimaryName,
      secondaryName: dto.honoreeSecondaryName,
      title: dto.title,
    });
    const initialGuestConfig = normalizeGuestExperienceConfig(
      dto.guestExperienceConfig,
      dto.eventType,
    );

    if (dto.directionsUrl?.trim() && !isValidHttpUrl(dto.directionsUrl)) {
      throw new BadRequestException(
        'Please provide a valid Google Maps or directions URL starting with http:// or https://.',
      );
    }

    const rawMainOrStart = dto.mainEventDate || dto.startDate;
    if (!rawMainOrStart) {
      throw new BadRequestException(
        isWedding ? 'Main Wedding Date is required.' : 'Event start date is required.',
      );
    }
    if (!isWedding && (!dto.startDate || !dto.endDate)) {
      throw new BadRequestException('Start date and end date are required for this event type.');
    }
    const resolvedHostNames =
      dto.hostNames?.trim() ||
      (isWedding && dto.honoreePrimaryName && dto.honoreeSecondaryName
        ? `${dto.honoreePrimaryName.trim()} & ${dto.honoreeSecondaryName.trim()} Families`
        : dto.title.trim());

    const created = await this.prisma.$transaction(async (tx) => {
      const parsedMainEventDate = new Date(rawMainOrStart);
      const functionDatesMs = (dto.functions || [])
        .map((fn) => new Date(fn.functionDate).getTime())
        .filter((ms) => Number.isFinite(ms));
      const allDatesMs = [parsedMainEventDate.getTime(), ...functionDatesMs];
      const parsedStartDate = dto.startDate
        ? new Date(dto.startDate)
        : new Date(Math.min(...allDatesMs));
      const parsedEndDate = dto.endDate
        ? new Date(dto.endDate)
        : new Date(Math.max(...allDatesMs));
      const weddingMetadata: Record<string, string> = {
        ...(dto.venueAddress?.trim() ? { venueAddress: dto.venueAddress.trim() } : {}),
        ...(dto.mainWeddingTime?.trim() ? { mainWeddingTime: dto.mainWeddingTime.trim() } : {}),
      };

      const event = await tx.event.create({
        data: {
          ownerId: user.id,
          organizationId: dto.organizationId || null,
          clientId: dto.organizationId ? dto.clientId || null : null,
          leadManagerId: dto.organizationId ? dto.leadManagerId || user.id : null,
          isProfessionalEvent: Boolean(dto.organizationId),
          templateId: template?.id || null,
          eventType: dto.eventType,
          slug,
          title: dto.title.trim(),
          subtitle: dto.subtitle?.trim() || null,
          hostNames: resolvedHostNames,
          honoreePrimaryName: dto.honoreePrimaryName?.trim() || null,
          honoreeSecondaryName: dto.honoreeSecondaryName?.trim() || null,
          familyNames: isWedding ? null : dto.familyNames?.trim() || null,
          description: isWedding ? null : dto.description?.trim() || null,
          startDate: parsedStartDate,
          mainEventDate: parsedMainEventDate,
          endDate: parsedEndDate,
          timezone: isWedding ? 'Asia/Kolkata' : dto.timezone || 'Asia/Kolkata',
          city: dto.city?.trim() || null,
          primaryVenueName: dto.primaryVenueName?.trim() || null,
          directionsUrl: dto.directionsUrl?.trim() || null,
          directionsLabel: dto.directionsLabel?.trim() || 'Get Directions',
          directionsNotes: dto.directionsNotes?.trim() || null,
          parkingNotes: dto.parkingNotes?.trim() || null,
          coverImageUrl: isWedding
            ? null
            : dto.coverImageUrl?.trim() || theme.previewImageUrl || null,
          metadata: weddingMetadata as Prisma.InputJsonValue,
          status: EventStatus.DRAFT,
          ...(dto.operationalStatus ? { operationalStatus: dto.operationalStatus } : {}),
          ...(dto.traditionCode !== undefined ? { traditionCode: dto.traditionCode?.trim() || null } : {}),
          ...(dto.country !== undefined ? { country: dto.country?.trim() || 'India' } : {}),
          ...(dto.state !== undefined ? { state: dto.state?.trim() || null } : {}),
          ...(dto.estimatedGuests !== undefined ? { estimatedGuests: dto.estimatedGuests } : {}),
          ...(dto.budgetTier !== undefined ? { budgetTier: dto.budgetTier?.trim() || null } : {}),
          rsvpEnabled: dto.rsvpEnabled ?? true,
          rsvpDeadline: dto.rsvpDeadline ? new Date(dto.rsvpDeadline) : null,
          defaultMaxGuests: dto.defaultMaxGuests ?? 4,
          allowAdultsChildren: dto.allowAdultsChildren ?? true,
          attendeeNamesOptional: dto.attendeeNamesOptional ?? true,
          maybeResponseEnabled: dto.maybeResponseEnabled ?? true,
          collectTravelDetails:
            dto.collectTravelDetails ?? initialGuestConfig.rsvp.collectTravelInfo,
          collectAccommodation:
            dto.collectAccommodation ?? initialGuestConfig.rsvp.collectAccommodation,
          collectPickupDrop:
            dto.collectPickupDrop ?? initialGuestConfig.rsvp.collectPickupRequired,
          collectDepartureDetails:
            dto.collectDepartureDetails ??
            (initialGuestConfig.rsvp.collectDepartureDate ||
              initialGuestConfig.rsvp.collectDepartureTime),
          guestExperienceConfig: initialGuestConfig as unknown as Prisma.InputJsonValue,
        },
      });

      if (dto.primaryVenueName?.trim() || dto.venueAddress?.trim()) {
        await tx.venue.create({
          data: {
            eventId: event.id,
            name: dto.primaryVenueName?.trim() || 'Wedding Venue',
            addressLine: dto.venueAddress?.trim() || dto.primaryVenueName?.trim() || '',
            city: dto.city?.trim() || null,
            googleMapsUrl: dto.directionsUrl?.trim() || null,
          },
        });
      }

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

      const createdFunctions: Array<{ id: string; title: string }> = [];
      if (dto.functions && dto.functions.length > 0) {
        for (let i = 0; i < dto.functions.length; i++) {
          const fn = dto.functions[i];
          const createdFn = await tx.eventFunction.create({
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
              dressCodeTitle: fn.dressCodeTitle?.trim() || fn.dressCode?.trim() || null,
              dressCodeColors: fn.dressCodeColors?.trim() || null,
              dressCodeDescription: fn.dressCodeDescription?.trim() || null,
              dressCodeImages: Array.isArray(fn.dressCodeImages)
                ? fn.dressCodeImages.map((u) => u.trim()).filter(Boolean).slice(0, 6)
                : [],
              imageUrl: fn.imageUrl?.trim() || null,
              audienceGroups: fn.audienceGroups || [],
              publishedNotes: fn.publishedNotes?.trim() || null,
              sortOrder: i + 1,
            },
          });
          createdFunctions.push({ id: createdFn.id, title: createdFn.title });
        }
      }

      const coupleOrHost =
        isWedding && dto.honoreePrimaryName && dto.honoreeSecondaryName
          ? `${dto.honoreePrimaryName.trim()} & ${dto.honoreeSecondaryName.trim()}`
          : dto.honoreePrimaryName?.trim() || resolvedHostNames;

      const weddingDraftPayload = isWedding
        ? {
            hinduWeddingEnvelope: getDefaultEnvelopeDesignConfig({
              eventType: dto.eventType,
              title: dto.title.trim(),
              hostNames: resolvedHostNames,
              honoreePrimaryName: dto.honoreePrimaryName,
              honoreeSecondaryName: dto.honoreeSecondaryName,
              mainEventDate: parsedMainEventDate.toISOString(),
            }),
            hinduWeddingCard: getDefaultHinduWeddingCardConfig({
              eventType: dto.eventType,
              title: dto.title.trim(),
              hostNames: resolvedHostNames,
              honoreePrimaryName: dto.honoreePrimaryName,
              honoreeSecondaryName: dto.honoreeSecondaryName,
              mainEventDate: parsedMainEventDate.toISOString(),
              primaryVenueName: dto.primaryVenueName,
              city: dto.city,
              directionsUrl: dto.directionsUrl,
              venueAddress: dto.venueAddress,
              mainWeddingTime: dto.mainWeddingTime,
              functions: createdFunctions,
            }),
          }
        : undefined;

      await tx.invitationDesign.create({
        data: {
          eventId: event.id,
          themeId: theme.id,
          isPublished: false,
          headline: dto.title.trim(),
          subheadline: dto.subtitle?.trim() || 'With the Divine Blessings of Lord Ganesha',
          coupleOrHostNames: coupleOrHost,
          familyBlessings: isWedding ? null : dto.familyNames?.trim() || null,
          invitationMessage: isWedding
            ? 'With the blessings of our elders and the grace of the Almighty, we cordially invite you to join us in celebrating the auspicious wedding ceremony of our beloved children.'
            : dto.description?.trim() ||
              'Join us as we celebrate this cherished milestone together with family and friends.',
          coverImageUrl: isWedding
            ? null
            : dto.coverImageUrl?.trim() || theme.previewImageUrl || null,
          customPalette: defaultPalette as Prisma.InputJsonValue,
          customFonts: defaultFonts as Prisma.InputJsonValue,
          ...(weddingDraftPayload
            ? { draftPayload: weddingDraftPayload as unknown as Prisma.InputJsonValue }
            : {}),
        },
      });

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
    const normalizedGuestConfig = normalizeGuestExperienceConfig(
      event.guestExperienceConfig as Record<string, unknown>,
      event.eventType,
    );
    const meta =
      event.metadata && typeof event.metadata === 'object'
        ? (event.metadata as Record<string, unknown>)
        : {};
    const venueAddress =
      typeof meta.venueAddress === 'string' && meta.venueAddress.trim()
        ? meta.venueAddress
        : event.venues?.[0]?.addressLine || null;
    const mainWeddingTime =
      typeof meta.mainWeddingTime === 'string' && meta.mainWeddingTime.trim()
        ? meta.mainWeddingTime
        : null;
    return {
      ...event,
      venueAddress,
      mainWeddingTime,
      guestExperienceConfig: normalizedGuestConfig,
    };
  }

  async updateEvent(eventId: string, userId: string, dto: UpdateEventDto) {
    const existing = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: {
        slug: true,
        eventType: true,
        guestExperienceConfig: true,
        honoreePrimaryName: true,
        honoreeSecondaryName: true,
        title: true,
        metadata: true,
      },
    });
    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    const existingMeta =
      existing.metadata && typeof existing.metadata === 'object'
        ? (existing.metadata as Record<string, unknown>)
        : {};
    const hasMetaUpdates =
      dto.venueAddress !== undefined || dto.mainWeddingTime !== undefined;
    const nextMeta = hasMetaUpdates
      ? {
          ...existingMeta,
          ...(dto.venueAddress !== undefined
            ? { venueAddress: dto.venueAddress?.trim() || null }
            : {}),
          ...(dto.mainWeddingTime !== undefined
            ? { mainWeddingTime: dto.mainWeddingTime?.trim() || null }
            : {}),
        }
      : undefined;

    const resolvedSlug =
      dto.slug !== undefined
        ? (await this.subscriptions.assertCanUseCustomSlug(userId, dto.slug, existing.slug),
          await this.resolveUniqueEventSlug(
            dto.slug,
            {
              primaryName: dto.honoreePrimaryName ?? existing.honoreePrimaryName,
              secondaryName: dto.honoreeSecondaryName ?? existing.honoreeSecondaryName,
              title: dto.title ?? existing.title,
            },
            eventId,
          ))
        : undefined;

    const nextGuestConfig = dto.guestExperienceConfig
      ? normalizeGuestExperienceConfig(dto.guestExperienceConfig, existing.eventType)
      : undefined;
    const effectiveConfig = nextGuestConfig ? getEffectiveGuestConfig(nextGuestConfig) : undefined;

    if (dto.directionsUrl !== undefined && dto.directionsUrl?.trim()) {
      if (!isValidHttpUrl(dto.directionsUrl)) {
        throw new BadRequestException(
          'Please provide a valid Google Maps or directions URL starting with http:// or https://.',
        );
      }
    }

    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        ...(resolvedSlug !== undefined ? { slug: resolvedSlug } : {}),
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
        ...(dto.mainEventDate !== undefined
          ? { mainEventDate: dto.mainEventDate ? new Date(dto.mainEventDate) : null }
          : {}),
        ...(dto.endDate !== undefined ? { endDate: new Date(dto.endDate) } : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.primaryVenueName !== undefined
          ? { primaryVenueName: dto.primaryVenueName?.trim() || null }
          : {}),
        ...(nextMeta !== undefined ? { metadata: nextMeta as Prisma.InputJsonValue } : {}),
        ...(dto.directionsUrl !== undefined
          ? { directionsUrl: dto.directionsUrl?.trim() || null }
          : {}),
        ...(dto.directionsLabel !== undefined
          ? { directionsLabel: dto.directionsLabel?.trim() || null }
          : {}),
        ...(dto.directionsNotes !== undefined
          ? { directionsNotes: dto.directionsNotes?.trim() || null }
          : {}),
        ...(dto.parkingNotes !== undefined
          ? { parkingNotes: dto.parkingNotes?.trim() || null }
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
        ...(dto.collectTravelDetails !== undefined
          ? { collectTravelDetails: dto.collectTravelDetails }
          : {}),
        ...(dto.collectAccommodation !== undefined
          ? { collectAccommodation: dto.collectAccommodation }
          : {}),
        ...(dto.collectPickupDrop !== undefined
          ? { collectPickupDrop: dto.collectPickupDrop }
          : {}),
        ...(dto.collectDepartureDetails !== undefined
          ? { collectDepartureDetails: dto.collectDepartureDetails }
          : {}),
        ...(nextGuestConfig !== undefined && effectiveConfig !== undefined
          ? {
              guestExperienceConfig: nextGuestConfig as unknown as Prisma.InputJsonValue,
              allowAdultsChildren:
                effectiveConfig.rsvp.collectAdultCount || effectiveConfig.rsvp.collectChildCount,
              collectTravelDetails: effectiveConfig.rsvp.collectTravelInfo,
              collectAccommodation: effectiveConfig.rsvp.collectAccommodation,
              collectPickupDrop:
                effectiveConfig.rsvp.collectPickupRequired ||
                effectiveConfig.rsvp.collectDropRequired,
              collectDepartureDetails:
                effectiveConfig.rsvp.collectDepartureDate ||
                effectiveConfig.rsvp.collectDepartureTime,
            }
          : {}),
        ...(dto.travelNotes !== undefined ? { travelNotes: dto.travelNotes?.trim() || null } : {}),
        ...(dto.guestContactPhone !== undefined
          ? { guestContactPhone: dto.guestContactPhone?.trim() || null }
          : {}),
        ...(dto.guestContactEmail !== undefined
          ? { guestContactEmail: dto.guestContactEmail?.trim() || null }
          : {}),
        ...(dto.operationalStatus !== undefined ? { operationalStatus: dto.operationalStatus } : {}),
        ...(dto.traditionCode !== undefined
          ? { traditionCode: dto.traditionCode?.trim() || null }
          : {}),
        ...(dto.country !== undefined ? { country: dto.country?.trim() || null } : {}),
        ...(dto.state !== undefined ? { state: dto.state?.trim() || null } : {}),
        ...(dto.estimatedGuests !== undefined ? { estimatedGuests: dto.estimatedGuests } : {}),
        ...(dto.budgetTier !== undefined ? { budgetTier: dto.budgetTier?.trim() || null } : {}),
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

  async updateLifecycle(eventId: string, userId: string, dto: UpdateEventLifecycleDto) {
    const existing = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Event not found');

    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        ...(dto.operationalStatus !== undefined ? { operationalStatus: dto.operationalStatus } : {}),
        ...(dto.traditionCode !== undefined
          ? { traditionCode: dto.traditionCode?.trim() || null }
          : {}),
        ...(dto.country !== undefined ? { country: dto.country?.trim() || null } : {}),
        ...(dto.state !== undefined ? { state: dto.state?.trim() || null } : {}),
        ...(dto.estimatedGuests !== undefined ? { estimatedGuests: dto.estimatedGuests } : {}),
        ...(dto.budgetTier !== undefined ? { budgetTier: dto.budgetTier?.trim() || null } : {}),
      },
    });

    await this.audit.log({
      actorUserId: userId,
      eventId,
      action: 'EVENT_LIFECYCLE_UPDATED',
      entityType: 'Event',
      entityId: eventId,
      metadata: { operationalStatus: updated.operationalStatus, traditionCode: updated.traditionCode },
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
    const [
      eventRow,
      households,
      rsvps,
      allFunctions,
      allTasks,
      allRequirements,
      allVendors,
    ] = await Promise.all([
      this.prisma.event.findUnique({
        where: { id: eventId },
        select: {
          operationalStatus: true,
          traditionCode: true,
          estimatedGuests: true,
          budgetTier: true,
          status: true,
        },
      }),
      this.prisma.guestHousehold.count({ where: { eventId, deletedAt: null } }),
      this.prisma.rSVP.findMany({
        where: { eventId, household: { deletedAt: null } },
        select: { status: true, adultsCount: true, childrenCount: true },
      }),
      this.prisma.eventFunction.findMany({
        where: { eventId, deletedAt: null },
        orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.planningTask.findMany({
        where: { eventId, deletedAt: null },
        select: { status: true, functionId: true, dueDate: true },
      }),
      this.prisma.functionRequirement.findMany({
        where: { eventId },
        select: { eventFunctionId: true, isRequired: true, status: true },
      }),
      this.prisma.eventVendor.findMany({
        where: { eventId, deletedAt: null },
        select: { eventFunctionId: true, status: true },
      }),
    ]);

    const now = new Date();
    const upcomingFunctions = allFunctions.filter((f) => f.functionDate >= now).slice(0, 5);
    const activeTasksList = allTasks.filter((t) => t.status !== TaskStatus.CANCELLED);
    const completedTasks = activeTasksList.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const blockedTasks = activeTasksList.filter((t) => t.status === TaskStatus.BLOCKED).length;
    const waitingConfirmation = activeTasksList.filter(
      (t) => t.status === TaskStatus.WAITING_CONFIRMATION,
    ).length;
    const inProgress = activeTasksList.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
    const todo = activeTasksList.filter((t) => t.status === TaskStatus.TODO).length;
    const overdueTasks = activeTasksList.filter(
      (t) => t.status !== TaskStatus.COMPLETED && t.dueDate && t.dueDate < now,
    ).length;
    const pendingTasks = activeTasksList.length - completedTasks;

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
    const functionReadiness = allFunctions.map((fn) => {
      const fnTasks = activeTasksList.filter((t) => t.functionId === fn.id);
      const fnReqs = allRequirements.filter(
        (r) =>
          r.eventFunctionId === fn.id &&
          r.isRequired &&
          r.status !== RequirementStatus.NOT_APPLICABLE,
      );
      const fnConfirmedVendors = allVendors.filter(
        (v) =>
          (v.eventFunctionId === fn.id || v.eventFunctionId === null) &&
          v.status === EventVendorStatus.CONFIRMED,
      ).length;
      const readiness = computeFunctionReadiness({
        activeTasks: fnTasks.length,
        completedTasks: fnTasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
        blockedTasks: fnTasks.filter((t) => t.status === TaskStatus.BLOCKED).length,
        requiredItems: fnReqs.length,
        arrangedRequiredItems: fnReqs.filter((r) => r.status === RequirementStatus.ARRANGED).length,
        confirmedVendors: fnConfirmedVendors,
      });
      return {
        functionId: fn.id,
        title: fn.title,
        functionDate: fn.functionDate,
        ...readiness,
      };
    });

    return {
      operationalStatus: eventRow?.operationalStatus ?? 'PLANNING',
      publicationStatus: eventRow?.status ?? 'DRAFT',
      traditionCode: eventRow?.traditionCode ?? null,
      estimatedGuests: eventRow?.estimatedGuests ?? null,
      budgetTier: eventRow?.budgetTier ?? null,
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
      taskBreakdown: {
        total: activeTasksList.length,
        todo,
        inProgress,
        waitingConfirmation,
        blocked: blockedTasks,
        completed: completedTasks,
        overdue: overdueTasks,
      },
      manualVendorSummary: {
        total: allVendors.length,
        confirmed: allVendors.filter((v) => v.status === EventVendorStatus.CONFIRMED).length,
        shortlisted: allVendors.filter((v) => v.status === EventVendorStatus.SHORTLISTED).length,
      },
      functionReadiness,
    };
  }
}
