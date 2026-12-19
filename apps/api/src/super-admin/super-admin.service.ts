import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AbuseReportStatus,
  EventMemberRole,
  EventStatus,
  EventTypeSlug,
  InvitationStatus,
  PaymentTransactionStatus,
  PlanTier,
  PlatformRole,
  Prisma,
  RsvpStatus,
  SubscriptionRecordStatus,
  UpgradeSource,
} from '@prisma/client';
import {
  ALL_COLLABORATOR_PERMISSIONS,
  SUBSCRIPTION_PLAN_CATALOG,
  SubscriptionPlanCode,
  calculatePlanExpiryDate,
  inferPlanCodeFromTier,
  isValidEventSlug,
  isValidHttpUrl,
  normalizeCustomSlug,
  normalizeGuestExperienceConfig,
  normalizeHouseholdBaseSlug,
  V2_FEATURE_FLAG_KEYS,
} from '@utsavly/shared';
import * as crypto from 'crypto';
import { AuditService } from '../audit/audit.service';
import { buildPaginationMeta } from '../common/dto/pagination.dto';
import {
  encryptTokenWithPepper,
  escapeCsvCell,
  generateSecureToken,
  hashTokenWithPepper,
  isValidUuid,
} from '../common/utils/crypto.util';
import { EventsService } from '../events/events.service';
import { FunctionsService } from '../functions/functions.module';
import { HouseholdsService } from '../households/households.module';
import { InvitationsService } from '../invitations/invitations.module';
import { NotificationsService } from '../notifications/notifications.module';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';
import { PrismaService } from '../prisma/prisma.service';
import {
  DashboardQueryDto,
  DeleteUserDto,
  SuperAdminAuditQueryDto,
  SuperAdminCreateEventDto,
  SuperAdminCreateGuestDto,
  SuperAdminCreateUserDto,
  SuperAdminEventFunctionDto,
  SuperAdminEventsQueryDto,
  SuperAdminEventStatusDto,
  SuperAdminInvitationsQueryDto,
  SuperAdminRsvpsQueryDto,
  SuperAdminTravelQueryDto,
  SuperAdminUpdateDesignDto,
  SuperAdminUpdateEventDto,
  SuperAdminUpdateGuestDto,
  SuperAdminUpdateRsvpDto,
  SuperAdminUpdateUserDto,
  SuperAdminUsersQueryDto,
  SuspendUserDto,
  UpdateAbuseReportStatusDto,
  UpdatePlanConfigDto,
} from './dto/super-admin.dto';
import { FirebaseSyncResult, SuperAdminFirebaseService } from './super-admin-firebase.service';

const DEFAULT_PLATFORM_SETTINGS: Array<{
  key: string;
  value: unknown;
  description: string;
}> = [
  {
    key: 'platform.name',
    value: 'Hamara Utsav',
    description: 'Official platform display name shown across notifications and portal chrome.',
  },
  {
    key: 'platform.supportEmail',
    value: 'support@hamarautsav.com',
    description: 'Primary support contact email shown to hosts and guests.',
  },
  {
    key: 'platform.allowNewRegistrations',
    value: true,
    description: 'Controls whether new hosts can self-register on the public platform.',
  },
  {
    key: 'platform.maintenanceMode',
    value: false,
    description: 'Flag for scheduled maintenance banners across host dashboards.',
  },
  {
    key: 'platform.defaultPlanTier',
    value: 'FREE',
    description: 'Default subscription tier assigned to newly registered hosts.',
  },
  {
    key: 'platform.rsvpDefaultMaxGuests',
    value: 4,
    description: 'Default household guest allowance for newly created events.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.CULTURAL_DECOUPLING,
    value: false,
    description: 'V2 Phase 1B: Expose all active cultural/neutral invitation themes and decoupled ceremony defaults.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.PLANNING_V2,
    value: false,
    description: 'V2 Phase 1B: Enable event operational lifecycle, function requirements, M2M dependencies, and Kanban/Calendar checklist.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.MANUAL_VENDORS,
    value: false,
    description: 'V2 Phase 1B: Enable account-free manual event vendor management inside the Host Dashboard.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.STRICT_ENTITLEMENTS,
    value: false,
    description: 'V2 Phase 1B: Enforce plan flags (allowCustomSlug, allowAdvancedReports, allowPremiumThemes) server-side on new mutations.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.CONTACT_INBOX,
    value: false,
    description: 'V2 Phase 1B: Enable Super Admin contact inquiry inbox management.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.BUDGET_CALCULATOR,
    value: false,
    description: 'V2 Phase 2: Enable Public Budget Calculator & saved event budget scenarios.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.EXPENSE_LEDGER,
    value: false,
    description: 'V2 Phase 2: Enable shared event Expense & Payment Ledger and financial exports.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.LIVE_BILLING,
    value: false,
    description: 'V2 Phase 3: Enable Razorpay checkout (sandbox/live); keep false to preserve MVP Preview Mode.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.AGENCY_WORKSPACE,
    value: false,
    description: 'V2 Phase 4: Enable Professional Agency Workspaces, Clients, Portfolio, Templates & Client Portals.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.MARKETPLACE,
    value: false,
    description: 'V2 Phase 5: Enable Service Provider Marketplace onboarding, KYC moderation, discovery & quote enquiries.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.AUTOMATION,
    value: false,
    description: 'V2 Phase 6: Enable durable timezone-aware reminder jobs, notification opt-out & admin delivery monitor.',
  },
  {
    key: V2_FEATURE_FLAG_KEYS.AI_ASSISTANT,
    value: false,
    description: 'V2 Phase 6: Enable PII-minimized, review-before-apply AI checklist, rate-sourced budget & readiness proposals.',
  },
  {
    key: 'ai.dailyEventLimit',
    value: 25,
    description: 'Maximum AI suggestion proposals generated per event per day (cost control).',
  },
  {
    key: 'notification.outboundMode',
    value: 'DRY_RUN',
    description: 'Safe messaging mode: DRY_RUN prevents live external sends from non-production environments.',
  },
  {
    key: 'marketing.whatsappEnabled',
    value: false,
    description: 'Phase 7: Show floating WhatsApp business support button across public marketing pages.',
  },
  {
    key: 'marketing.whatsappNumber',
    value: '',
    description: 'Phase 7: Business WhatsApp number in international format (e.g. +919820011223).',
  },
  {
    key: 'marketing.whatsappDefaultMessage',
    value: 'Hello Hamara Utsav team! I would like to learn more about planning my celebration.',
    description: 'Phase 7: Default prefilled message when opening business WhatsApp support.',
  },
];

@Injectable()
export class SuperAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly firebaseSync: SuperAdminFirebaseService,
    private readonly eventsService: EventsService,
    private readonly functionsService: FunctionsService,
    private readonly householdsService: HouseholdsService,
    private readonly invitationsService: InvitationsService,
    @Optional() private readonly subscriptions?: SubscriptionsService,
  ) {}

  private get pepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

  private get appUrl(): string {
    return (
      this.config.get<string>('PUBLIC_APP_URL') ||
      this.config.get<string>('APP_URL') ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
  }

  private resolveDateRange(query: DashboardQueryDto): { start: Date | null; end: Date } {
    const end = query.endDate ? new Date(query.endDate) : new Date();
    if (query.preset === 'custom' && query.startDate) {
      return { start: new Date(query.startDate), end };
    }
    const now = new Date();
    switch (query.preset) {
      case 'today': {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        return { start, end: now };
      }
      case '7d':
        return { start: new Date(now.getTime() - 7 * 86400000), end: now };
      case '90d':
        return { start: new Date(now.getTime() - 90 * 86400000), end: now };
      case 'all':
        return { start: null, end: now };
      case '30d':
      default:
        return { start: new Date(now.getTime() - 30 * 86400000), end: now };
    }
  }

  private buildDailySeries(
    dates: Date[],
    start: Date | null,
    end: Date,
  ): Array<{ date: string; count: number }> {
    const effectiveStart =
      start || new Date(end.getTime() - 30 * 86400000);
    const spanDays = Math.max(
      1,
      Math.min(90, Math.ceil((end.getTime() - effectiveStart.getTime()) / 86400000) + 1),
    );
    const counts = new Map<string, number>();
    for (let i = spanDays - 1; i >= 0; i--) {
      const d = new Date(end.getTime() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      counts.set(key, 0);
    }
    for (const dt of dates) {
      const key = dt.toISOString().slice(0, 10);
      if (counts.has(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([date, count]) => ({ date, count }));
  }

  private toCsv(headers: string[], rows: Array<Array<unknown>>): string {
    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const row of rows) {
      lines.push(row.map(escapeCsvCell).join(','));
    }
    return lines.join('\n');
  }

  // ---------------------------------------------------------------------------
  // Global Search
  // ---------------------------------------------------------------------------

  async globalSearch(rawQuery: string) {
    const q = (rawQuery || '').trim();
    if (q.length < 2) {
      return { users: [], events: [], guests: [] };
    }

    const [users, events, guests] = await Promise.all([
      this.prisma.user.findMany({
        where: {
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { phone: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          accountStatus: true,
          deletedAt: true,
        },
        take: 5,
      }),
      this.prisma.event.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { slug: { contains: q, mode: 'insensitive' } },
            { honoreePrimaryName: { contains: q, mode: 'insensitive' } },
            { honoreeSecondaryName: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          slug: true,
          eventType: true,
          status: true,
          deletedAt: true,
        },
        take: 5,
      }),
      this.prisma.guestHousehold.findMany({
        where: {
          deletedAt: null,
          OR: [
            { householdName: { contains: q, mode: 'insensitive' } },
            { primaryContactName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { phone: { contains: q, mode: 'insensitive' } },
            { inviteSlug: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          householdName: true,
          eventId: true,
          invitationStatus: true,
          event: { select: { title: true } },
        },
        take: 5,
      }),
    ]);

    return { users, events, guests };
  }

  // ---------------------------------------------------------------------------
  // 1. Dashboard & Reports
  // ---------------------------------------------------------------------------

  async getDashboardStats(query: DashboardQueryDto) {
    const { start, end } = this.resolveDateRange(query);
    const now = new Date();
    const dateFilter = start ? { gte: start, lte: end } : { lte: end };
    const eventFilter: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(query.eventType ? { eventType: query.eventType } : {}),
    };

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      deletedUsers,
      newRegistrations,
      totalEvents,
      publishedEvents,
      draftEvents,
      archivedEvents,
      upcomingEvents,
      completedEvents,
      newEventsInRange,
      totalHouseholds,
      totalGuestMembers,
      issuedInvitations,
      sentInvitations,
      openedInvitations,
      respondedInvitations,
      totalDeliveryLogs,
      rsvpRows,
      eventsByCategoryRaw,
      userTrendRows,
      eventTrendRows,
      rsvpTrendRows,
      recentUsers,
      recentActivity,
      topEventsRaw,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, isSuspended: false, accountStatus: 'ACTIVE' } }),
      this.prisma.user.count({ where: { deletedAt: null, OR: [{ isSuspended: true }, { accountStatus: 'SUSPENDED' }] } }),
      this.prisma.user.count({ where: { deletedAt: { not: null } } }),
      this.prisma.user.count({ where: { deletedAt: null, createdAt: dateFilter } }),
      this.prisma.event.count({ where: eventFilter }),
      this.prisma.event.count({ where: { ...eventFilter, status: EventStatus.PUBLISHED } }),
      this.prisma.event.count({ where: { ...eventFilter, status: EventStatus.DRAFT } }),
      this.prisma.event.count({ where: { ...eventFilter, status: EventStatus.ARCHIVED } }),
      this.prisma.event.count({
        where: {
          ...eventFilter,
          status: { in: [EventStatus.PUBLISHED, EventStatus.DRAFT] },
          OR: [{ mainEventDate: { gte: now } }, { mainEventDate: null, startDate: { gte: now } }],
        },
      }),
      this.prisma.event.count({
        where: {
          ...eventFilter,
          OR: [{ mainEventDate: { lt: now } }, { mainEventDate: null, startDate: { lt: now } }],
        },
      }),
      this.prisma.event.count({ where: { ...eventFilter, createdAt: dateFilter } }),
      this.prisma.guestHousehold.count({
        where: { deletedAt: null, event: eventFilter },
      }),
      this.prisma.guestMember.count({
        where: { household: { deletedAt: null, event: eventFilter } },
      }),
      this.prisma.guestHousehold.count({
        where: { deletedAt: null, tokenIssuedAt: { not: null }, event: eventFilter },
      }),
      this.prisma.guestHousehold.count({
        where: { deletedAt: null, invitationStatus: InvitationStatus.SENT, event: eventFilter },
      }),
      this.prisma.guestHousehold.count({
        where: { deletedAt: null, invitationStatus: InvitationStatus.OPENED, event: eventFilter },
      }),
      this.prisma.guestHousehold.count({
        where: { deletedAt: null, invitationStatus: InvitationStatus.RESPONDED, event: eventFilter },
      }),
      this.prisma.invitationDelivery.count({
        where: { household: { deletedAt: null, event: eventFilter } },
      }),
      this.prisma.rSVP.findMany({
        where: { household: { deletedAt: null, event: eventFilter } },
        select: {
          status: true,
          adultsCount: true,
          childrenCount: true,
          arrivalDate: true,
          needsAccommodation: true,
          needsPickup: true,
          needsDrop: true,
          respondedAt: true,
        },
      }),
      this.prisma.event.groupBy({
        by: ['eventType'],
        where: eventFilter,
        _count: { id: true },
      }),
      this.prisma.user.findMany({
        where: { deletedAt: null, createdAt: dateFilter },
        select: { createdAt: true },
      }),
      this.prisma.event.findMany({
        where: { ...eventFilter, createdAt: dateFilter },
        select: { createdAt: true },
      }),
      this.prisma.rSVP.findMany({
        where: {
          respondedAt: dateFilter,
          household: { deletedAt: null, event: eventFilter },
        },
        select: { respondedAt: true },
      }),
      this.prisma.user.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          fullName: true,
          email: true,
          authProvider: true,
          accountStatus: true,
          role: true,
          planTier: true,
          createdAt: true,
          _count: { select: { ownedEvents: { where: { deletedAt: null } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.event.findMany({
        where: eventFilter,
        select: {
          id: true,
          title: true,
          slug: true,
          eventType: true,
          status: true,
          mainEventDate: true,
          startDate: true,
          owner: { select: { id: true, fullName: true, email: true } },
          _count: {
            select: {
              households: { where: { deletedAt: null } },
              rsvps: true,
            },
          },
        },
        orderBy: { households: { _count: 'desc' } },
        take: 6,
      }),
    ]);

    let acceptedRsvps = 0;
    let declinedRsvps = 0;
    let maybeRsvps = 0;
    let explicitPendingRsvps = 0;
    let adultAttendees = 0;
    let childAttendees = 0;
    let travelSubmissions = 0;
    let accommodationRequested = 0;
    let pickupRequested = 0;
    let dropRequested = 0;

    for (const r of rsvpRows) {
      if (r.status === RsvpStatus.ACCEPTED) {
        acceptedRsvps++;
        adultAttendees += r.adultsCount;
        childAttendees += r.childrenCount;
      } else if (r.status === RsvpStatus.DECLINED) {
        declinedRsvps++;
      } else if (r.status === RsvpStatus.MAYBE) {
        maybeRsvps++;
      } else {
        explicitPendingRsvps++;
      }
      if (r.arrivalDate) travelSubmissions++;
      if (r.needsAccommodation) accommodationRequested++;
      if (r.needsPickup) pickupRequested++;
      if (r.needsDrop) dropRequested++;
    }

    const totalRsvpResponses = acceptedRsvps + declinedRsvps + maybeRsvps;
    const pendingRsvps = Math.max(0, totalHouseholds - totalRsvpResponses);

    const actorIds = Array.from(
      new Set(recentActivity.map((a) => a.actorUserId).filter(Boolean) as string[]),
    );
    const eventIds = Array.from(
      new Set(recentActivity.map((a) => a.eventId).filter(Boolean) as string[]),
    );
    const [actors, logEvents] = await Promise.all([
      actorIds.length
        ? this.prisma.user.findMany({
            where: { id: { in: actorIds } },
            select: { id: true, fullName: true, email: true },
          })
        : Promise.resolve([] as Array<{ id: string; fullName: string; email: string }>),
      eventIds.length
        ? this.prisma.event.findMany({
            where: { id: { in: eventIds } },
            select: { id: true, title: true },
          })
        : Promise.resolve([] as Array<{ id: string; title: string }>),
    ]);
    const actorMap = new Map(actors.map((u) => [u.id, u]));
    const logEventMap = new Map(logEvents.map((e) => [e.id, e]));

    return {
      range: {
        preset: query.preset || '30d',
        startDate: start ? start.toISOString() : null,
        endDate: end.toISOString(),
      },
      kpis: {
        users: {
          total: totalUsers,
          active: activeUsers,
          suspended: suspendedUsers,
          deleted: deletedUsers,
          newRegistrations,
        },
        events: {
          total: totalEvents,
          published: publishedEvents,
          draft: draftEvents,
          archived: archivedEvents,
          upcoming: upcomingEvents,
          completed: completedEvents,
          newInRange: newEventsInRange,
        },
        invitations: {
          totalInvitationsIssued: issuedInvitations,
          totalInvitedHouseholds: totalHouseholds,
          totalInvitedIndividuals: totalGuestMembers,
          sent: sentInvitations,
          opened: openedInvitations,
          responded: respondedInvitations,
          deliveryLogs: totalDeliveryLogs,
        },
        rsvps: {
          totalResponses: totalRsvpResponses,
          accepted: acceptedRsvps,
          declined: declinedRsvps,
          maybe: maybeRsvps,
          pending: pendingRsvps + explicitPendingRsvps - explicitPendingRsvps,
          expectedAttendees: adultAttendees + childAttendees,
          adultAttendees,
          childAttendees,
        },
        logistics: {
          travelSubmissions,
          accommodationRequested,
          pickupRequested,
          dropRequested,
        },
      },
      charts: {
        userRegistrations: this.buildDailySeries(
          userTrendRows.map((u) => u.createdAt),
          start,
          end,
        ),
        eventCreations: this.buildDailySeries(
          eventTrendRows.map((e) => e.createdAt),
          start,
          end,
        ),
        rsvpResponses: this.buildDailySeries(
          rsvpTrendRows.map((r) => r.respondedAt).filter(Boolean) as Date[],
          start,
          end,
        ),
        eventCategories: eventsByCategoryRaw.map((row) => ({
          category: row.eventType,
          count: row._count.id,
        })),
      },
      recentUsers,
      topEvents: topEventsRaw,
      recentActivity: recentActivity.map((log) => ({
        ...log,
        actor: log.actorUserId ? actorMap.get(log.actorUserId) || null : null,
        event: log.eventId ? logEventMap.get(log.eventId) || null : null,
      })),
    };
  }

  async exportPlatformReportCsv(query: DashboardQueryDto): Promise<string> {
    const dashboard = await this.getDashboardStats(query);
    const headers = ['Metric Group', 'Metric', 'Value'];
    const rows: Array<Array<unknown>> = [
      ['Users', 'Total Registered Users', dashboard.kpis.users.total],
      ['Users', 'Active Users', dashboard.kpis.users.active],
      ['Users', 'Suspended Users', dashboard.kpis.users.suspended],
      ['Users', 'New Registrations (Range)', dashboard.kpis.users.newRegistrations],
      ['Events', 'Total Events', dashboard.kpis.events.total],
      ['Events', 'Published Events', dashboard.kpis.events.published],
      ['Events', 'Draft Events', dashboard.kpis.events.draft],
      ['Events', 'Upcoming Events', dashboard.kpis.events.upcoming],
      ['Events', 'Completed Events', dashboard.kpis.events.completed],
      ['Invitations', 'Issued Invitations', dashboard.kpis.invitations.totalInvitationsIssued],
      ['Invitations', 'Invited Households', dashboard.kpis.invitations.totalInvitedHouseholds],
      ['Invitations', 'Registered Individual Members', dashboard.kpis.invitations.totalInvitedIndividuals],
      ['RSVPs', 'Total RSVP Responses', dashboard.kpis.rsvps.totalResponses],
      ['RSVPs', 'Accepted RSVPs', dashboard.kpis.rsvps.accepted],
      ['RSVPs', 'Declined RSVPs', dashboard.kpis.rsvps.declined],
      ['RSVPs', 'Pending RSVPs', dashboard.kpis.rsvps.pending],
      ['RSVPs', 'Expected Attendees', dashboard.kpis.rsvps.expectedAttendees],
      ['RSVPs', 'Adult Attendees', dashboard.kpis.rsvps.adultAttendees],
      ['RSVPs', 'Child Attendees', dashboard.kpis.rsvps.childAttendees],
      ['Logistics', 'Travel Submissions', dashboard.kpis.logistics.travelSubmissions],
      ['Logistics', 'Accommodation Requested', dashboard.kpis.logistics.accommodationRequested],
      ['Logistics', 'Pickup Requested', dashboard.kpis.logistics.pickupRequested],
      ['Logistics', 'Drop Requested', dashboard.kpis.logistics.dropRequested],
    ];
    return this.toCsv(headers, rows);
  }

  // ---------------------------------------------------------------------------
  // 2. User Management
  // ---------------------------------------------------------------------------

  private buildUsersWhere(query: SuperAdminUsersQueryDto): Prisma.UserWhereInput {
    const statusFilter: Prisma.UserWhereInput =
      query.status === 'DELETED'
        ? { deletedAt: { not: null } }
        : query.status === 'SUSPENDED'
          ? { deletedAt: null, OR: [{ isSuspended: true }, { accountStatus: 'SUSPENDED' }] }
          : query.status === 'ACTIVE'
            ? { deletedAt: null, isSuspended: false, accountStatus: 'ACTIVE' }
            : {};

    return {
      ...statusFilter,
      ...(query.provider && query.provider !== 'ALL' ? { authProvider: query.provider } : {}),
      ...(query.role && query.role !== 'ALL' ? { role: query.role as PlatformRole } : {}),
      ...(query.startDate || query.endDate
        ? {
            createdAt: {
              ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
              ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              ...(isValidUuid(query.search.trim()) ? [{ id: query.search.trim() }] : []),
              { fullName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
  }

  async listUsers(query: SuperAdminUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where = this.buildUsersWhere(query);
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';

    const [total, items] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          profileImage: true,
          firebaseUid: true,
          authProvider: true,
          accountStatus: true,
          role: true,
          planTier: true,
          subscriptionPlanCode: true,
          subscriptionStatus: true,
          isSuspended: true,
          suspensionReason: true,
          lastLoginAt: true,
          createdAt: true,
          deletedAt: true,
          _count: {
            select: {
              ownedEvents: { where: { deletedAt: null } },
            },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async exportUsersCsv(query: SuperAdminUsersQueryDto): Promise<string> {
    const where = this.buildUsersWhere(query);
    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        authProvider: true,
        role: true,
        accountStatus: true,
        isSuspended: true,
        planTier: true,
        createdAt: true,
        lastLoginAt: true,
        deletedAt: true,
        _count: { select: { ownedEvents: { where: { deletedAt: null } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    return this.toCsv(
      [
        'User ID',
        'Full Name',
        'Email',
        'Phone',
        'Auth Provider',
        'Role',
        'Status',
        'Plan Tier',
        'Events Created',
        'Registered At',
        'Last Login',
      ],
      users.map((u) => [
        u.id,
        u.fullName,
        u.email,
        u.phone || '',
        u.authProvider,
        u.role,
        u.deletedAt ? 'DELETED' : u.isSuspended ? 'SUSPENDED' : u.accountStatus,
        u.planTier,
        u._count.ownedEvents,
        u.createdAt.toISOString(),
        u.lastLoginAt ? u.lastLoginAt.toISOString() : '',
      ]),
    );
  }

  async createUser(actorUserId: string, dto: SuperAdminCreateUserDto, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('A user with this email already exists.');
    }

    const planTier = dto.planTier ?? PlanTier.FREE;
    const planCode = inferPlanCodeFromTier(planTier);
    const rawSetupToken = generateSecureToken(24);
    const hashedSetupToken = hashTokenWithPepper(rawSetupToken, this.pepper);
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    const setupLink = `${this.appUrl}/login?resetToken=${rawSetupToken}`;

    let firebaseUid: string | null = null;
    if (dto.authMode === 'GOOGLE') {
      const fb = await this.firebaseSync.createUser({
        email,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
      });
      firebaseUid = fb.firebaseUid || null;
    }

    const created = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
        passwordHash: null,
        firebaseUid,
        authProvider: dto.authMode === 'GOOGLE' ? 'GOOGLE' : 'LOCAL',
        accountStatus: 'ACTIVE',
        role: dto.role === PlatformRole.ADMIN ? PlatformRole.ADMIN : PlatformRole.USER,
        planTier,
        subscriptionPlanCode: planCode,
        subscriptionStatus: 'ACTIVE',
        subscriptionActivatedAt: new Date(),
        subscriptionExpiresAt: calculatePlanExpiryDate(planCode),
        emailVerifiedAt: new Date(),
        verificationToken: `pwdreset:${expiresAt}:${hashedSetupToken}`,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        authProvider: true,
        accountStatus: true,
        role: true,
        planTier: true,
        firebaseUid: true,
        createdAt: true,
      },
    });

    if (dto.sendSetupEmail !== false) {
      await this.notifications.sendEmail({
        to: created.email,
        subject: 'Set up your Hamara Utsav account',
        text: `Hello ${created.fullName},\n\nAn administrator created your Hamara Utsav account. Complete setup within 24 hours here: ${setupLink}`,
        templateKey: 'super_admin_user_invite',
      });
    }

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_USER_CREATED',
      entityType: 'User',
      entityId: created.id,
      ipAddress,
      metadata: { email: created.email, authMode: dto.authMode || 'LOCAL', role: created.role },
    });

    return {
      user: created,
      setupLink,
    };
  }

  async getUserDetails(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        profileImage: true,
        firebaseUid: true,
        authProvider: true,
        accountStatus: true,
        role: true,
        planTier: true,
        subscriptionPlanCode: true,
        subscriptionStatus: true,
        subscriptionActivatedAt: true,
        subscriptionExpiresAt: true,
        isSuspended: true,
        suspensionReason: true,
        lastLoginAt: true,
        emailVerifiedAt: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const events = await this.prisma.event.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId, inviteStatus: 'ACCEPTED' } } },
        ],
      },
      include: {
        _count: {
          select: {
            households: { where: { deletedAt: null } },
            functions: { where: { deletedAt: null } },
            rsvps: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const ownedEventIds = events.map((e) => e.id);
    const [households, rsvps, activity] = await Promise.all([
      ownedEventIds.length
        ? this.prisma.guestHousehold.findMany({
            where: { eventId: { in: ownedEventIds }, deletedAt: null },
            include: {
              event: { select: { id: true, title: true, slug: true } },
              members: true,
              deliveries: { orderBy: { createdAt: 'desc' }, take: 3 },
            },
            orderBy: { createdAt: 'desc' },
            take: 150,
          })
        : [],
      ownedEventIds.length
        ? this.prisma.rSVP.findMany({
            where: { eventId: { in: ownedEventIds }, household: { deletedAt: null } },
            include: {
              event: { select: { id: true, title: true } },
              household: { select: { id: true, householdName: true, phone: true, email: true } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 150,
          })
        : [],
      this.prisma.auditLog.findMany({
        where: {
          OR: [
            { actorUserId: userId },
            { entityId: userId },
            ...(ownedEventIds.length ? [{ eventId: { in: ownedEventIds } }] : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    return {
      user,
      events,
      invitations: households.map((h) => ({
        id: h.id,
        householdName: h.householdName,
        inviteSlug: h.inviteSlug,
        invitationStatus: h.invitationStatus,
        tokenIssuedAt: h.tokenIssuedAt,
        tokenRevokedAt: h.tokenRevokedAt,
        firstOpenedAt: h.firstOpenedAt,
        lastOpenedAt: h.lastOpenedAt,
        event: h.event,
        deliveries: h.deliveries,
      })),
      guests: households.map((h) => ({
        id: h.id,
        householdName: h.householdName,
        primaryContactName: h.primaryContactName,
        email: h.email,
        phone: h.phone,
        familySide: h.familySide,
        guestGroup: h.guestGroup,
        maxAttendees: h.maxAttendees,
        invitationStatus: h.invitationStatus,
        event: h.event,
        members: h.members,
      })),
      rsvps,
      activity,
    };
  }

  async updateUser(
    actorUserId: string,
    userId: string,
    dto: SuperAdminUpdateUserDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundException('User not found');

    if (existing.role === PlatformRole.SUPER_ADMIN && dto.role && dto.role !== PlatformRole.SUPER_ADMIN) {
      throw new ForbiddenException('Use the CLI provisioning command to modify Super Admin privileges.');
    }

    let nextEmail: string | undefined;
    if (dto.email !== undefined) {
      nextEmail = dto.email.trim().toLowerCase();
      if (nextEmail !== existing.email) {
        const conflict = await this.prisma.user.findUnique({ where: { email: nextEmail } });
        if (conflict) throw new ConflictException('Email is already in use by another account.');
      }
    }

    const planCode =
      dto.subscriptionPlanCode ||
      (dto.planTier ? inferPlanCodeFromTier(dto.planTier) : undefined);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(nextEmail ? { email: nextEmail } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
        ...(dto.planTier !== undefined ? { planTier: dto.planTier } : {}),
        ...(planCode ? { subscriptionPlanCode: planCode, subscriptionStatus: 'ACTIVE' } : {}),
        ...(dto.role && existing.role !== PlatformRole.SUPER_ADMIN ? { role: dto.role } : {}),
        ...(dto.accountStatus !== undefined
          ? {
              accountStatus: dto.accountStatus,
              isSuspended: dto.accountStatus === 'SUSPENDED',
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        authProvider: true,
        accountStatus: true,
        isSuspended: true,
        role: true,
        planTier: true,
        subscriptionPlanCode: true,
      },
    });

    if (existing.firebaseUid && (nextEmail || dto.fullName || dto.accountStatus)) {
      await this.firebaseSync.syncUserEmailAndStatus({
        firebaseUid: existing.firebaseUid,
        email: nextEmail,
        fullName: dto.fullName?.trim(),
        disabled: dto.accountStatus ? dto.accountStatus === 'SUSPENDED' : undefined,
      });
    }

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_USER_UPDATED',
      entityType: 'User',
      entityId: userId,
      ipAddress,
      metadata: { fields: Object.keys(dto) },
    });

    return updated;
  }

  async suspendUser(
    actorUserId: string,
    userId: string,
    dto: SuspendUserDto,
    ipAddress?: string,
  ) {
    if (actorUserId === userId) {
      throw new BadRequestException('You cannot suspend your own Super Admin account.');
    }
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundException('User not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          isSuspended: dto.suspend,
          accountStatus: dto.suspend ? 'SUSPENDED' : 'ACTIVE',
          suspensionReason: dto.suspend ? dto.reason?.trim() || 'Suspended by Super Admin' : null,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          isSuspended: true,
          accountStatus: true,
          suspensionReason: true,
        },
      });

      if (dto.suspend) {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        if (dto.unpublishEvents) {
          await tx.event.updateMany({
            where: { ownerId: userId, deletedAt: null, status: EventStatus.PUBLISHED },
            data: { status: EventStatus.DRAFT },
          });
        }
      }
      return user;
    });

    if (existing.firebaseUid) {
      await this.firebaseSync.syncUserEmailAndStatus({
        firebaseUid: existing.firebaseUid,
        disabled: dto.suspend,
      });
    }

    await this.audit.log({
      actorUserId,
      action: dto.suspend ? 'SUPER_ADMIN_USER_SUSPENDED' : 'SUPER_ADMIN_USER_REACTIVATED',
      entityType: 'User',
      entityId: userId,
      ipAddress,
      metadata: { reason: dto.reason, unpublishEvents: Boolean(dto.unpublishEvents) },
    });

    return updated;
  }

  async getUserDeleteImpact(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, fullName: true, email: true, firebaseUid: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const ownedEvents = await this.prisma.event.findMany({
      where: { ownerId: userId, deletedAt: null },
      select: { id: true },
    });
    const ownedEventIds = ownedEvents.map((e) => e.id);

    const [householdsCount, rsvpsCount, deliveriesCount] = ownedEventIds.length
      ? await Promise.all([
          this.prisma.guestHousehold.count({
            where: { eventId: { in: ownedEventIds }, deletedAt: null },
          }),
          this.prisma.rSVP.count({ where: { eventId: { in: ownedEventIds } } }),
          this.prisma.invitationDelivery.count({
            where: { household: { eventId: { in: ownedEventIds } } },
          }),
        ])
      : [0, 0, 0];

    return {
      user,
      ownedEventsCount: ownedEventIds.length,
      householdsCount,
      rsvpsCount,
      deliveriesCount,
      hasFirebaseAccount: Boolean(user.firebaseUid),
    };
  }

  async softDeleteUser(
    actorUserId: string,
    userId: string,
    dto: DeleteUserDto,
    ipAddress?: string,
  ) {
    if (actorUserId === userId) {
      throw new BadRequestException('You cannot delete your own Super Admin account.');
    }
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundException('User not found');

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          deletedAt: now,
          isSuspended: true,
          accountStatus: 'SUSPENDED',
          suspensionReason: dto.reason?.trim() || 'Soft-deleted by Super Admin',
        },
      });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      if (dto.archiveOwnedEvents) {
        await tx.event.updateMany({
          where: { ownerId: userId, deletedAt: null },
          data: { deletedAt: now, status: EventStatus.ARCHIVED },
        });
      }
    });

    let firebaseDeleteResult: FirebaseSyncResult | null = null;
    if (dto.deleteFirebaseAccount && existing.firebaseUid) {
      firebaseDeleteResult = await this.firebaseSync.deleteFirebaseUser(existing.firebaseUid);
    } else if (existing.firebaseUid) {
      await this.firebaseSync.syncUserEmailAndStatus({
        firebaseUid: existing.firebaseUid,
        disabled: true,
      });
    }

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_USER_SOFT_DELETED',
      entityType: 'User',
      entityId: userId,
      ipAddress,
      metadata: {
        archiveOwnedEvents: Boolean(dto.archiveOwnedEvents),
        deleteFirebaseAccount: Boolean(dto.deleteFirebaseAccount),
      },
    });

    return { deleted: true, firebaseDeleteResult };
  }

  async restoreUser(actorUserId: string, userId: string, ipAddress?: string) {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundException('User not found');

    const restored = await this.prisma.user.update({
      where: { id: userId },
      data: {
        deletedAt: null,
        isSuspended: false,
        accountStatus: 'ACTIVE',
        suspensionReason: null,
      },
      select: { id: true, email: true, fullName: true, accountStatus: true, deletedAt: true },
    });

    if (existing.firebaseUid) {
      await this.firebaseSync.syncUserEmailAndStatus({
        firebaseUid: existing.firebaseUid,
        disabled: false,
      });
    }

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_USER_RESTORED',
      entityType: 'User',
      entityId: userId,
      ipAddress,
    });

    return restored;
  }

  // ---------------------------------------------------------------------------
  // 3. Event Management
  // ---------------------------------------------------------------------------

  private buildEventsWhere(query: SuperAdminEventsQueryDto): Prisma.EventWhereInput {
    return {
      ...(query.includeDeleted ? {} : { deletedAt: null }),
      ...(query.eventType ? { eventType: query.eventType } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.startDate || query.endDate
        ? {
            createdAt: {
              ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
              ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              ...(isValidUuid(query.search.trim()) ? [{ id: query.search.trim() }] : []),
              { title: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
              { honoreePrimaryName: { contains: query.search, mode: 'insensitive' } },
              { honoreeSecondaryName: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { owner: { is: { fullName: { contains: query.search, mode: 'insensitive' } } } },
              { owner: { is: { email: { contains: query.search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };
  }

  async listEvents(query: SuperAdminEventsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where = this.buildEventsWhere(query);
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';

    const [total, items] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        include: {
          owner: {
            select: { id: true, fullName: true, email: true, isSuspended: true },
          },
          invitationDesign: {
            select: { id: true, isPublished: true, theme: { select: { name: true, slug: true } } },
          },
          _count: {
            select: {
              households: { where: { deletedAt: null } },
              functions: { where: { deletedAt: null } },
              rsvps: true,
            },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async exportEventsCsv(query: SuperAdminEventsQueryDto): Promise<string> {
    const where = this.buildEventsWhere(query);
    const events = await this.prisma.event.findMany({
      where,
      include: {
        owner: { select: { fullName: true, email: true } },
        _count: {
          select: {
            households: { where: { deletedAt: null } },
            rsvps: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    return this.toCsv(
      [
        'Event ID',
        'Title',
        'Slug',
        'Type',
        'Status',
        'Main Date',
        'City',
        'Venue',
        'Owner Name',
        'Owner Email',
        'Households',
        'RSVPs',
        'Created At',
      ],
      events.map((e) => [
        e.id,
        e.title,
        e.slug,
        e.eventType,
        e.deletedAt ? 'DELETED' : e.status,
        (e.mainEventDate || e.startDate).toISOString().slice(0, 10),
        e.city || '',
        e.primaryVenueName || '',
        e.owner?.fullName || '',
        e.owner?.email || '',
        e._count.households,
        e._count.rsvps,
        e.createdAt.toISOString(),
      ]),
    );
  }

  async createEvent(actorUserId: string, dto: SuperAdminCreateEventDto, ipAddress?: string) {
    const owner = await this.prisma.user.findFirst({
      where: { id: dto.ownerId, deletedAt: null },
    });
    if (!owner) {
      throw new NotFoundException('Selected event owner account was not found.');
    }

    if (dto.directionsUrl?.trim() && !isValidHttpUrl(dto.directionsUrl)) {
      throw new BadRequestException('Google Maps URL must start with http:// or https://.');
    }

    const isWedding = dto.eventType === EventTypeSlug.WEDDING;
    const rawMain = dto.mainEventDate || dto.startDate;
    if (!rawMain) {
      throw new BadRequestException('Main Event Date or Start Date is required.');
    }

    // Reuse EventsService when not bypassing plan limits; otherwise create transactionally with full defaults
    let slug = dto.slug ? normalizeCustomSlug(dto.slug) : '';
    if (slug && !isValidEventSlug(slug)) {
      throw new BadRequestException('Custom slug must be 3–60 lowercase letters, numbers, or hyphens.');
    }
    if (slug) {
      const check = await this.eventsService.checkSlugAvailability(slug);
      if (!check.available) {
        throw new ConflictException(check.reason || 'Slug is already taken.');
      }
    } else {
      const avail = await this.eventsService.checkSlugAvailability(
        `${dto.honoreePrimaryName || dto.title}-${crypto.randomBytes(2).toString('hex')}`,
      );
      slug = avail.slug || `celebration-${crypto.randomBytes(3).toString('hex')}`;
    }

    const parsedMain = new Date(rawMain);
    const parsedStart = dto.startDate ? new Date(dto.startDate) : parsedMain;
    const parsedEnd = dto.endDate ? new Date(dto.endDate) : parsedMain;

    const theme =
      (await this.prisma.invitationTheme.findFirst({ where: { isActive: true } })) || null;
    const template =
      (await this.prisma.eventTemplate.findFirst({
        where: { eventType: dto.eventType, isActive: true },
      })) || null;

    const created = await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          ownerId: owner.id,
          templateId: template?.id || null,
          eventType: dto.eventType,
          slug,
          title: dto.title.trim(),
          subtitle: dto.subtitle?.trim() || null,
          hostNames:
            dto.hostNames?.trim() ||
            (isWedding && dto.honoreePrimaryName && dto.honoreeSecondaryName
              ? `${dto.honoreePrimaryName.trim()} & ${dto.honoreeSecondaryName.trim()} Families`
              : dto.title.trim()),
          honoreePrimaryName: dto.honoreePrimaryName?.trim() || null,
          honoreeSecondaryName: dto.honoreeSecondaryName?.trim() || null,
          description: dto.description?.trim() || null,
          startDate: parsedStart,
          mainEventDate: parsedMain,
          endDate: parsedEnd,
          timezone: 'Asia/Kolkata',
          city: dto.city?.trim() || null,
          primaryVenueName: dto.primaryVenueName?.trim() || null,
          directionsUrl: dto.directionsUrl?.trim() || null,
          metadata: {
            ...(dto.venueAddress ? { venueAddress: dto.venueAddress.trim() } : {}),
            ...(dto.mainWeddingTime ? { mainWeddingTime: dto.mainWeddingTime.trim() } : {}),
          } as Prisma.InputJsonValue,
          status: dto.status ?? EventStatus.DRAFT,
          rsvpEnabled: dto.rsvpEnabled ?? true,
          guestExperienceConfig: normalizeGuestExperienceConfig(
            undefined,
            dto.eventType,
          ) as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.eventMember.create({
        data: {
          eventId: event.id,
          userId: owner.id,
          invitedEmail: owner.email,
          role: EventMemberRole.OWNER,
          permissions: [...ALL_COLLABORATOR_PERMISSIONS],
          inviteStatus: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });

      if (theme) {
        await tx.invitationDesign.create({
          data: {
            eventId: event.id,
            themeId: theme.id,
            headline: event.title,
            subheadline: event.subtitle || undefined,
            invitationMessage:
              event.description || 'We joyfully invite you to celebrate this special occasion with us.',
            coupleOrHostNames: event.hostNames || event.title,
            customPalette: (theme.defaultPalette ?? {}) as Prisma.InputJsonValue,
            customFonts: (theme.defaultFonts ?? {}) as Prisma.InputJsonValue,
            isPublished: event.status === EventStatus.PUBLISHED,
          },
        });
      }

      return event;
    });

    await this.audit.log({
      actorUserId,
      eventId: created.id,
      action: 'SUPER_ADMIN_EVENT_CREATED',
      entityType: 'Event',
      entityId: created.id,
      ipAddress,
      metadata: { ownerId: owner.id, slug: created.slug },
    });

    return created;
  }

  async getEventDetails(eventId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        owner: {
          select: { id: true, fullName: true, email: true, phone: true, planTier: true },
        },
        template: true,
        invitationDesign: { include: { theme: true } },
        functions: {
          where: { deletedAt: null },
          orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
        },
        households: {
          where: { deletedAt: null },
          include: {
            members: { orderBy: { createdAt: 'asc' } },
            rsvp: { include: { functionRsvps: true } },
            deliveries: { orderBy: { createdAt: 'desc' }, take: 5 },
          },
          orderBy: { createdAt: 'desc' },
        },
        venues: { where: { deletedAt: null } },
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    const [activity, themes] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { eventId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.invitationTheme.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const rsvps = event.households.filter((h) => Boolean(h.rsvp)).map((h) => ({
      ...h.rsvp!,
      householdName: h.householdName,
      phone: h.phone,
      email: h.email,
    }));

    return {
      event,
      publicUrl: `${this.appUrl}/e/${event.slug}`,
      themes,
      activity,
      rsvps,
    };
  }

  async updateEvent(
    actorUserId: string,
    eventId: string,
    dto: SuperAdminUpdateEventDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) throw new NotFoundException('Event not found');

    if (dto.directionsUrl && !isValidHttpUrl(dto.directionsUrl)) {
      throw new BadRequestException('Google Maps URL must start with http:// or https://.');
    }

    if (dto.slug) {
      const cleaned = normalizeCustomSlug(dto.slug);
      if (cleaned !== existing.slug) {
        const avail = await this.eventsService.checkSlugAvailability(cleaned, eventId);
        if (!avail.valid || !avail.available) {
          throw new BadRequestException(avail.reason || 'Slug unavailable');
        }
      }
    }

    if (dto.transferOwnerId && dto.transferOwnerId !== existing.ownerId) {
      const newOwner = await this.prisma.user.findFirst({
        where: { id: dto.transferOwnerId, deletedAt: null },
      });
      if (!newOwner) throw new NotFoundException('Target owner account not found');
    }

    const existingMeta =
      existing.metadata && typeof existing.metadata === 'object'
        ? { ...(existing.metadata as Record<string, unknown>) }
        : {};
    if (dto.venueAddress !== undefined) existingMeta.venueAddress = dto.venueAddress;
    if (dto.mainWeddingTime !== undefined) existingMeta.mainWeddingTime = dto.mainWeddingTime;

    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle?.trim() || null } : {}),
        ...(dto.eventType !== undefined ? { eventType: dto.eventType } : {}),
        ...(dto.slug !== undefined ? { slug: normalizeCustomSlug(dto.slug) } : {}),
        ...(dto.honoreePrimaryName !== undefined
          ? { honoreePrimaryName: dto.honoreePrimaryName?.trim() || null }
          : {}),
        ...(dto.honoreeSecondaryName !== undefined
          ? { honoreeSecondaryName: dto.honoreeSecondaryName?.trim() || null }
          : {}),
        ...(dto.hostNames !== undefined && dto.hostNames !== null && dto.hostNames.trim()
          ? { hostNames: dto.hostNames.trim() }
          : {}),
        ...(dto.mainEventDate !== undefined
          ? { mainEventDate: dto.mainEventDate ? new Date(dto.mainEventDate) : null }
          : {}),
        ...(dto.startDate !== undefined ? { startDate: new Date(dto.startDate) } : {}),
        ...(dto.endDate ? { endDate: new Date(dto.endDate) } : {}),
        ...(dto.primaryVenueName !== undefined
          ? { primaryVenueName: dto.primaryVenueName?.trim() || null }
          : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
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
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.rsvpEnabled !== undefined ? { rsvpEnabled: dto.rsvpEnabled } : {}),
        ...(dto.rsvpDeadline !== undefined
          ? { rsvpDeadline: dto.rsvpDeadline ? new Date(dto.rsvpDeadline) : null }
          : {}),
        ...(dto.defaultMaxGuests !== undefined ? { defaultMaxGuests: dto.defaultMaxGuests } : {}),
        ...(dto.guestExperienceConfig !== undefined
          ? {
              guestExperienceConfig: normalizeGuestExperienceConfig(
                dto.guestExperienceConfig,
                dto.eventType ?? existing.eventType,
              ) as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(dto.transferOwnerId ? { owner: { connect: { id: dto.transferOwnerId } } } : {}),
        metadata: existingMeta as Prisma.InputJsonValue,
      },
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
      },
    });

    await this.audit.log({
      actorUserId,
      eventId,
      action: 'SUPER_ADMIN_EVENT_UPDATED',
      entityType: 'Event',
      entityId: eventId,
      ipAddress,
      metadata: { fields: Object.keys(dto) },
    });

    return updated;
  }

  async setEventStatus(
    actorUserId: string,
    eventId: string,
    dto: SuperAdminEventStatusDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) throw new NotFoundException('Event not found');

    if (dto.status === EventStatus.PUBLISHED) {
      await this.invitationsService.publish(eventId, actorUserId).catch(async () => {
        await this.prisma.event.update({
          where: { id: eventId },
          data: { status: EventStatus.PUBLISHED },
        });
      });
    } else if (dto.status === EventStatus.DRAFT) {
      await this.invitationsService.unpublish(eventId, actorUserId).catch(async () => {
        await this.prisma.event.update({
          where: { id: eventId },
          data: { status: EventStatus.DRAFT },
        });
      });
    } else {
      await this.prisma.event.update({
        where: { id: eventId },
        data: { status: dto.status },
      });
    }

    await this.audit.log({
      actorUserId,
      eventId,
      action: `SUPER_ADMIN_EVENT_STATUS_${dto.status}`,
      entityType: 'Event',
      entityId: eventId,
      ipAddress,
      metadata: { reason: dto.reason },
    });

    return this.prisma.event.findUnique({ where: { id: eventId } });
  }

  async softDeleteEvent(actorUserId: string, eventId: string, ipAddress?: string) {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) throw new NotFoundException('Event not found');

    await this.prisma.event.update({
      where: { id: eventId },
      data: { deletedAt: new Date(), status: EventStatus.ARCHIVED },
    });

    await this.audit.log({
      actorUserId,
      eventId,
      action: 'SUPER_ADMIN_EVENT_SOFT_DELETED',
      entityType: 'Event',
      entityId: eventId,
      ipAddress,
    });

    return { deleted: true };
  }

  async restoreEvent(actorUserId: string, eventId: string, ipAddress?: string) {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) throw new NotFoundException('Event not found');

    const restored = await this.prisma.event.update({
      where: { id: eventId },
      data: { deletedAt: null, status: EventStatus.DRAFT },
    });

    await this.audit.log({
      actorUserId,
      eventId,
      action: 'SUPER_ADMIN_EVENT_RESTORED',
      entityType: 'Event',
      entityId: eventId,
      ipAddress,
    });

    return restored;
  }

  async upsertEventFunction(
    actorUserId: string,
    eventId: string,
    dto: SuperAdminEventFunctionDto,
    functionId?: string,
    ipAddress?: string,
  ) {
    const result = functionId
      ? await this.functionsService.update(eventId, functionId, dto)
      : await this.functionsService.create(eventId, dto);

    await this.audit.log({
      actorUserId,
      eventId,
      action: functionId ? 'SUPER_ADMIN_FUNCTION_UPDATED' : 'SUPER_ADMIN_FUNCTION_CREATED',
      entityType: 'EventFunction',
      entityId: result.id,
      ipAddress,
    });
    return result;
  }

  async deleteEventFunction(
    actorUserId: string,
    eventId: string,
    functionId: string,
    ipAddress?: string,
  ) {
    await this.functionsService.remove(eventId, functionId);
    await this.audit.log({
      actorUserId,
      eventId,
      action: 'SUPER_ADMIN_FUNCTION_DELETED',
      entityType: 'EventFunction',
      entityId: functionId,
      ipAddress,
    });
    return { deleted: true };
  }

  async updateEventDesign(
    actorUserId: string,
    eventId: string,
    dto: SuperAdminUpdateDesignDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.invitationDesign.findUnique({ where: { eventId } });
    if (!existing) throw new NotFoundException('Invitation design not found');

    const draft =
      existing.draftPayload && typeof existing.draftPayload === 'object'
        ? { ...(existing.draftPayload as Record<string, unknown>) }
        : {};

    if (dto.envelopeConfig !== undefined) draft.hinduWeddingEnvelope = dto.envelopeConfig;
    if (dto.hinduCardConfig !== undefined) draft.hinduWeddingCard = dto.hinduCardConfig;
    if (dto.heroConfig !== undefined) draft.cinematicHero = dto.heroConfig;
    if (dto.customConfig !== undefined) draft.templateConfig = dto.customConfig;

    const updated = await this.prisma.invitationDesign.update({
      where: { eventId },
      data: {
        ...(dto.themeId !== undefined ? { themeId: dto.themeId } : {}),
        ...(dto.headline !== undefined ? { headline: dto.headline } : {}),
        ...(dto.subheadline !== undefined ? { subheadline: dto.subheadline } : {}),
        ...(dto.storyText !== undefined ? { invitationMessage: dto.storyText } : {}),
        ...(dto.coupleHashtag !== undefined ? { coupleOrHostNames: dto.coupleHashtag } : {}),
        ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
        draftPayload: draft as Prisma.InputJsonValue,
      },
      include: { theme: true },
    });

    await this.audit.log({
      actorUserId,
      eventId,
      action: 'SUPER_ADMIN_DESIGN_UPDATED',
      entityType: 'InvitationDesign',
      entityId: updated.id,
      ipAddress,
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // 4. Invitations & Guests Management
  // ---------------------------------------------------------------------------

  async listInvitations(query: SuperAdminInvitationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where: Prisma.GuestHouseholdWhereInput = {
      deletedAt: null,
      event: { deletedAt: null },
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.invitationStatus ? { invitationStatus: query.invitationStatus } : {}),
      ...(query.revokedOnly ? { tokenRevokedAt: { not: null } } : {}),
      ...(query.search
        ? {
            OR: [
              ...(isValidUuid(query.search.trim()) ? [{ id: query.search.trim() }] : []),
              { householdName: { contains: query.search, mode: 'insensitive' } },
              { inviteSlug: { contains: query.search, mode: 'insensitive' } },
              { event: { is: { title: { contains: query.search, mode: 'insensitive' } } } },
              {
                event: {
                  is: { owner: { is: { fullName: { contains: query.search, mode: 'insensitive' } } } },
                },
              },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.guestHousehold.count({ where }),
      this.prisma.guestHousehold.findMany({
        where,
        include: {
          event: {
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
              owner: { select: { id: true, fullName: true, email: true } },
            },
          },
          deliveries: { orderBy: { createdAt: 'desc' }, take: 3 },
          rsvp: { select: { status: true, adultsCount: true, childrenCount: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: items.map((h) => ({
        id: h.id,
        householdName: h.householdName,
        primaryContactName: h.primaryContactName,
        phone: h.phone,
        email: h.email,
        inviteSlug: h.inviteSlug,
        shareUrl: `${this.appUrl}/e/${h.event.slug}${h.inviteSlug ? `/${h.inviteSlug}` : ''}`,
        invitationStatus: h.invitationStatus,
        tokenIssuedAt: h.tokenIssuedAt,
        tokenExpiresAt: h.tokenExpiresAt,
        tokenRevokedAt: h.tokenRevokedAt,
        firstOpenedAt: h.firstOpenedAt,
        lastOpenedAt: h.lastOpenedAt,
        event: h.event,
        deliveries: h.deliveries,
        rsvp: h.rsvp,
      })),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async reissueInvitation(actorUserId: string, householdId: string, ipAddress?: string) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, deletedAt: null },
      select: { id: true, eventId: true },
    });
    if (!existing) throw new NotFoundException('Invitation not found');

    const rawToken = generateSecureToken(24);
    const tokenHash = hashTokenWithPepper(rawToken, this.pepper);
    const encryptedToken = encryptTokenWithPepper(rawToken, this.pepper);

    const updated = await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: {
        tokenHash,
        encryptedToken,
        tokenIssuedAt: new Date(),
        tokenRevokedAt: null,
        tokenExpiresAt: new Date(Date.now() + 180 * 86400000),
      },
      include: { event: { select: { slug: true } } },
    });

    await this.audit.log({
      actorUserId,
      eventId: existing.eventId,
      action: 'SUPER_ADMIN_INVITATION_REISSUED',
      entityType: 'GuestHousehold',
      entityId: householdId,
      ipAddress,
    });

    return {
      id: updated.id,
      shareUrl: `${this.appUrl}/e/${updated.event.slug}${updated.inviteSlug ? `/${updated.inviteSlug}` : ''}`,
      tokenRevokedAt: updated.tokenRevokedAt,
    };
  }

  async revokeInvitation(actorUserId: string, householdId: string, ipAddress?: string) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, deletedAt: null },
      select: { id: true, eventId: true },
    });
    if (!existing) throw new NotFoundException('Invitation not found');

    const updated = await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: { tokenRevokedAt: new Date() },
      select: { id: true, tokenRevokedAt: true },
    });

    await this.audit.log({
      actorUserId,
      eventId: existing.eventId,
      action: 'SUPER_ADMIN_INVITATION_REVOKED',
      entityType: 'GuestHousehold',
      entityId: householdId,
      ipAddress,
    });

    return updated;
  }

  async listGuests(query: SuperAdminInvitationsQueryDto & { familySide?: string; guestGroup?: string }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where: Prisma.GuestHouseholdWhereInput = {
      deletedAt: null,
      event: { deletedAt: null },
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.invitationStatus ? { invitationStatus: query.invitationStatus } : {}),
      ...(query.familySide ? { familySide: query.familySide } : {}),
      ...(query.guestGroup ? { guestGroup: query.guestGroup } : {}),
      ...(query.search
        ? {
            OR: [
              { householdName: { contains: query.search, mode: 'insensitive' } },
              { primaryContactName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
              { event: { is: { title: { contains: query.search, mode: 'insensitive' } } } },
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
          rsvp: { select: { status: true, adultsCount: true, childrenCount: true } },
          event: {
            select: {
              id: true,
              title: true,
              slug: true,
              owner: { select: { id: true, fullName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: items.map((h) => ({ ...h, tokenHash: undefined, encryptedToken: undefined })),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async createGuest(actorUserId: string, dto: SuperAdminCreateGuestDto, ipAddress?: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: dto.eventId, deletedAt: null },
    });
    if (!event) throw new NotFoundException('Event not found');

    const rawToken = generateSecureToken(24);
    const tokenHash = hashTokenWithPepper(rawToken, this.pepper);
    const encryptedToken = encryptTokenWithPepper(rawToken, this.pepper);
    const base = normalizeHouseholdBaseSlug(dto.householdName);
    const inviteSlug = dto.inviteSlug?.trim()
      ? normalizeHouseholdBaseSlug(dto.inviteSlug)
      : `${base}-${crypto.randomBytes(3).toString('hex')}`;

    const created = await this.prisma.guestHousehold.create({
      data: {
        eventId: event.id,
        householdName: dto.householdName.trim(),
        primaryContactName: dto.primaryContactName?.trim() || null,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim().toLowerCase() || null,
        familySide: dto.familySide?.trim() || null,
        guestGroup: dto.guestGroup?.trim() || 'Family & Friends',
        maxAttendees: dto.maxAttendees ?? 4,
        internalNotes: dto.internalNotes?.trim() || null,
        inviteSlug,
        tokenHash,
        encryptedToken,
        tokenIssuedAt: new Date(),
        tokenExpiresAt: new Date(Date.now() + 180 * 86400000),
        members: dto.members?.length
          ? {
              create: dto.members.map((m) => ({
                fullName: m.fullName.trim(),
                isChild: Boolean(m.isChild),
                relationship: m.relationship?.trim() || null,
                dietaryNotes: m.dietaryNotes?.trim() || null,
              })),
            }
          : undefined,
      },
      include: { members: true, event: { select: { id: true, title: true, slug: true } } },
    });

    await this.audit.log({
      actorUserId,
      eventId: event.id,
      action: 'SUPER_ADMIN_GUEST_CREATED',
      entityType: 'GuestHousehold',
      entityId: created.id,
      ipAddress,
    });

    return {
      ...created,
      tokenHash: undefined,
      encryptedToken: undefined,
      shareUrl: `${this.appUrl}/e/${event.slug}/${created.inviteSlug}`,
    };
  }

  async updateGuest(
    actorUserId: string,
    householdId: string,
    dto: SuperAdminUpdateGuestDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Guest household not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.members !== undefined) {
        await tx.guestMember.deleteMany({ where: { householdId } });
        if (dto.members.length > 0) {
          await tx.guestMember.createMany({
            data: dto.members.map((m) => ({
              householdId,
              fullName: m.fullName.trim(),
              isChild: Boolean(m.isChild),
              relationship: m.relationship?.trim() || null,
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
          ...(dto.guestGroup !== undefined && dto.guestGroup !== null
            ? { guestGroup: dto.guestGroup.trim() || 'Family & Friends' }
            : {}),
          ...(dto.maxAttendees !== undefined ? { maxAttendees: dto.maxAttendees } : {}),
          ...(dto.inviteSlug !== undefined
            ? { inviteSlug: dto.inviteSlug ? normalizeHouseholdBaseSlug(dto.inviteSlug) : null }
            : {}),
          ...(dto.invitationStatus !== undefined ? { invitationStatus: dto.invitationStatus } : {}),
          ...(dto.internalNotes !== undefined
            ? { internalNotes: dto.internalNotes?.trim() || null }
            : {}),
        },
        include: { members: true, event: { select: { id: true, title: true } } },
      });
    });

    await this.audit.log({
      actorUserId,
      eventId: existing.eventId,
      action: 'SUPER_ADMIN_GUEST_UPDATED',
      entityType: 'GuestHousehold',
      entityId: householdId,
      ipAddress,
    });

    return { ...updated, tokenHash: undefined, encryptedToken: undefined };
  }

  async deleteGuest(actorUserId: string, householdId: string, ipAddress?: string) {
    const existing = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Guest household not found');

    await this.prisma.guestHousehold.update({
      where: { id: householdId },
      data: { deletedAt: new Date(), tokenRevokedAt: new Date() },
    });

    await this.audit.log({
      actorUserId,
      eventId: existing.eventId,
      action: 'SUPER_ADMIN_GUEST_DELETED',
      entityType: 'GuestHousehold',
      entityId: householdId,
      ipAddress,
    });

    return { deleted: true };
  }

  async exportGuestsCsv(eventId?: string): Promise<string> {
    const items = await this.prisma.guestHousehold.findMany({
      where: { deletedAt: null, event: { deletedAt: null }, ...(eventId ? { eventId } : {}) },
      include: {
        members: true,
        rsvp: true,
        event: { select: { title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 3000,
    });

    return this.toCsv(
      [
        'Household ID',
        'Event',
        'Household Name',
        'Contact Name',
        'Email',
        'Phone',
        'Family Side',
        'Group',
        'Max Guests',
        'Named Members',
        'Invitation Status',
        'RSVP Status',
      ],
      items.map((h) => [
        h.id,
        h.event.title,
        h.householdName,
        h.primaryContactName || '',
        h.email || '',
        h.phone || '',
        h.familySide || '',
        h.guestGroup || '',
        h.maxAttendees,
        h.members.map((m) => m.fullName).join('; '),
        h.invitationStatus,
        h.rsvp?.status || 'PENDING',
      ]),
    );
  }

  // ---------------------------------------------------------------------------
  // 5. RSVPs & Travel / Hospitality
  // ---------------------------------------------------------------------------

  async listRsvps(query: SuperAdminRsvpsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where: Prisma.RSVPWhereInput = {
      household: { deletedAt: null },
      event: { deletedAt: null },
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { household: { is: { householdName: { contains: query.search, mode: 'insensitive' } } } },
              { household: { is: { phone: { contains: query.search, mode: 'insensitive' } } } },
              { event: { is: { title: { contains: query.search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const sortBy = query.sortBy || 'updatedAt';
    const sortOrder = query.sortOrder || 'desc';

    const [total, items] = await Promise.all([
      this.prisma.rSVP.count({ where }),
      this.prisma.rSVP.findMany({
        where,
        include: {
          household: {
            select: {
              id: true,
              householdName: true,
              primaryContactName: true,
              phone: true,
              email: true,
              familySide: true,
            },
          },
          event: {
            select: {
              id: true,
              title: true,
              slug: true,
              owner: { select: { id: true, fullName: true } },
            },
          },
          functionRsvps: {
            include: { eventFunction: { select: { id: true, title: true } } },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { items, meta: buildPaginationMeta(total, page, limit) };
  }

  async updateRsvp(
    actorUserId: string,
    actorName: string,
    householdId: string,
    dto: SuperAdminUpdateRsvpDto,
    ipAddress?: string,
  ) {
    const household = await this.prisma.guestHousehold.findFirst({
      where: { id: householdId, deletedAt: null },
    });
    if (!household) throw new NotFoundException('Guest household not found');

    const adultsCount = dto.status === RsvpStatus.DECLINED ? 0 : (dto.adultsCount ?? 1);
    const childrenCount = dto.status === RsvpStatus.DECLINED ? 0 : (dto.childrenCount ?? 0);

    const logisticsData = {
      ...(dto.arrivalDate !== undefined
        ? { arrivalDate: dto.arrivalDate ? new Date(dto.arrivalDate) : null }
        : {}),
      ...(dto.arrivalTime !== undefined ? { arrivalTime: dto.arrivalTime || null } : {}),
      ...(dto.travelNote !== undefined ? { travelNote: dto.travelNote || null } : {}),
      ...(dto.travelGroups !== undefined
        ? { travelGroups: dto.travelGroups as Prisma.InputJsonValue }
        : {}),
      ...(dto.departureDate !== undefined
        ? { departureDate: dto.departureDate ? new Date(dto.departureDate) : null }
        : {}),
      ...(dto.departureTime !== undefined ? { departureTime: dto.departureTime || null } : {}),
      ...(dto.departureMode !== undefined ? { departureMode: dto.departureMode || null } : {}),
      ...(dto.departureAssistance !== undefined
        ? { departureAssistance: dto.departureAssistance || null }
        : {}),
      ...(dto.needsAccommodation !== undefined
        ? { needsAccommodation: dto.needsAccommodation }
        : {}),
      ...(dto.checkInDate !== undefined
        ? { checkInDate: dto.checkInDate ? new Date(dto.checkInDate) : null }
        : {}),
      ...(dto.checkOutDate !== undefined
        ? { checkOutDate: dto.checkOutDate ? new Date(dto.checkOutDate) : null }
        : {}),
      ...(dto.needsPickup !== undefined ? { needsPickup: dto.needsPickup } : {}),
      ...(dto.needsDrop !== undefined ? { needsDrop: dto.needsDrop } : {}),
      ...(dto.pickupLocation !== undefined ? { pickupLocation: dto.pickupLocation || null } : {}),
      ...(dto.hospitalityNotes !== undefined
        ? { hospitalityNotes: dto.hospitalityNotes || null }
        : {}),
      ...(dto.specialArrangements !== undefined
        ? { specialArrangements: dto.specialArrangements || null }
        : {}),
    };

    const rsvp = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.rSVP.upsert({
        where: { householdId },
        update: {
          status: dto.status,
          adultsCount,
          childrenCount,
          ...(dto.attendeeNames !== undefined ? { attendeeNames: dto.attendeeNames } : {}),
          ...(dto.guestMessage !== undefined ? { guestMessage: dto.guestMessage } : {}),
          ...logisticsData,
          submittedByGuest: false,
          lastModifiedBy: `${actorName} (Super Admin)`,
          respondedAt: new Date(),
        },
        create: {
          eventId: household.eventId,
          householdId,
          status: dto.status,
          adultsCount,
          childrenCount,
          attendeeNames: dto.attendeeNames ?? [],
          guestMessage: dto.guestMessage ?? null,
          ...logisticsData,
          submittedByGuest: false,
          lastModifiedBy: `${actorName} (Super Admin)`,
          respondedAt: new Date(),
        },
      });

      await tx.guestHousehold.update({
        where: { id: householdId },
        data: { invitationStatus: InvitationStatus.RESPONDED },
      });

      return saved;
    });

    await this.audit.log({
      actorUserId,
      eventId: household.eventId,
      action: 'SUPER_ADMIN_RSVP_UPDATED',
      entityType: 'RSVP',
      entityId: rsvp.id,
      ipAddress,
      metadata: { householdId, status: dto.status, adultsCount, childrenCount },
    });

    return rsvp;
  }

  async deleteRsvp(actorUserId: string, householdId: string, ipAddress?: string) {
    const existing = await this.prisma.rSVP.findUnique({ where: { householdId } });
    if (!existing) throw new NotFoundException('RSVP record not found');

    await this.prisma.$transaction([
      this.prisma.rSVP.delete({ where: { householdId } }),
      this.prisma.guestHousehold.update({
        where: { id: householdId },
        data: { invitationStatus: InvitationStatus.OPENED },
      }),
    ]);

    await this.audit.log({
      actorUserId,
      eventId: existing.eventId,
      action: 'SUPER_ADMIN_RSVP_DELETED',
      entityType: 'RSVP',
      entityId: existing.id,
      ipAddress,
      metadata: { householdId },
    });

    return { deleted: true };
  }

  async listTravelHospitality(query: SuperAdminTravelQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where: Prisma.RSVPWhereInput = {
      household: { deletedAt: null },
      event: { deletedAt: null },
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.needsAccommodation ? { needsAccommodation: true } : {}),
      ...(query.needsPickup ? { needsPickup: true } : {}),
      ...(query.needsDrop ? { needsDrop: true } : {}),
      ...(query.arrivalDate
        ? {
            arrivalDate: {
              gte: new Date(`${query.arrivalDate.slice(0, 10)}T00:00:00.000Z`),
              lte: new Date(`${query.arrivalDate.slice(0, 10)}T23:59:59.999Z`),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { household: { is: { householdName: { contains: query.search, mode: 'insensitive' } } } },
              { event: { is: { title: { contains: query.search, mode: 'insensitive' } } } },
              { pickupLocation: { contains: query.search, mode: 'insensitive' } },
              { travelNote: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.rSVP.count({ where }),
      this.prisma.rSVP.findMany({
        where,
        include: {
          household: {
            select: {
              id: true,
              householdName: true,
              phone: true,
              email: true,
            },
          },
          event: { select: { id: true, title: true, slug: true } },
        },
        orderBy: [{ arrivalDate: 'asc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { items, meta: buildPaginationMeta(total, page, limit) };
  }

  async exportRsvpsCsv(eventId?: string): Promise<string> {
    const rows = await this.prisma.rSVP.findMany({
      where: { household: { deletedAt: null }, event: { deletedAt: null }, ...(eventId ? { eventId } : {}) },
      include: {
        household: { select: { householdName: true, phone: true, email: true } },
        event: { select: { title: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 3000,
    });

    return this.toCsv(
      [
        'RSVP ID',
        'Event',
        'Household',
        'Phone',
        'Status',
        'Adults',
        'Children',
        'Arrival Date',
        'Arrival Time',
        'Accommodation',
        'Pickup',
        'Drop',
        'Pickup Location',
        'Hospitality Notes',
        'Responded At',
      ],
      rows.map((r) => [
        r.id,
        r.event.title,
        r.household.householdName,
        r.household.phone || '',
        r.status,
        r.adultsCount,
        r.childrenCount,
        r.arrivalDate ? r.arrivalDate.toISOString().slice(0, 10) : '',
        r.arrivalTime || '',
        r.needsAccommodation ? 'Yes' : 'No',
        r.needsPickup ? 'Yes' : 'No',
        r.needsDrop ? 'Yes' : 'No',
        r.pickupLocation || '',
        r.hospitalityNotes || '',
        r.respondedAt ? r.respondedAt.toISOString() : '',
      ]),
    );
  }

  // ---------------------------------------------------------------------------
  // 6. Audit Logs & Platform Settings
  // ---------------------------------------------------------------------------

  async listAuditLogs(query: SuperAdminAuditQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 30;
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: { contains: query.action, mode: 'insensitive' } } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.actorUserId ? { actorUserId: query.actorUserId } : {}),
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.startDate || query.endDate
        ? {
            createdAt: {
              ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
              ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { action: { contains: query.search, mode: 'insensitive' } },
              { entityType: { contains: query.search, mode: 'insensitive' } },
              { entityId: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const actorIds = Array.from(new Set(items.map((l) => l.actorUserId).filter(Boolean) as string[]));
    const eventIds = Array.from(new Set(items.map((l) => l.eventId).filter(Boolean) as string[]));
    const [actors, events] = await Promise.all([
      actorIds.length
        ? this.prisma.user.findMany({
            where: { id: { in: actorIds } },
            select: { id: true, fullName: true, email: true, role: true },
          })
        : Promise.resolve([] as Array<{ id: string; fullName: string; email: string; role: PlatformRole }>),
      eventIds.length
        ? this.prisma.event.findMany({
            where: { id: { in: eventIds } },
            select: { id: true, title: true, slug: true },
          })
        : Promise.resolve([] as Array<{ id: string; title: string; slug: string }>),
    ]);
    const actorMap = new Map(actors.map((a) => [a.id, a]));
    const eventMap = new Map(events.map((e) => [e.id, e]));

    return {
      items: items.map((l) => ({
        ...l,
        actor: l.actorUserId ? actorMap.get(l.actorUserId) || null : null,
        event: l.eventId ? eventMap.get(l.eventId) || null : null,
      })),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getPlatformSettings() {
    const [storedSettings, planConfigs, templates, themes, abuseReports] = await Promise.all([
      this.prisma.platformSetting.findMany({ orderBy: { key: 'asc' } }),
      this.prisma.planConfig.findMany({ orderBy: { maxActiveEvents: 'asc' } }),
      this.prisma.eventTemplate.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.invitationTheme.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.abuseReport.findMany({
        include: {
          event: { select: { id: true, title: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    const storedMap = new Map(storedSettings.map((s) => [s.key, s]));
    const settings = DEFAULT_PLATFORM_SETTINGS.map((def) => {
      const existing = storedMap.get(def.key);
      return {
        key: def.key,
        value: existing ? existing.value : def.value,
        description: existing?.description || def.description,
        updatedAt: existing?.updatedAt || null,
      };
    });

    for (const extra of storedSettings) {
      if (!DEFAULT_PLATFORM_SETTINGS.some((d) => d.key === extra.key)) {
        settings.push({
          key: extra.key,
          value: extra.value,
          description: extra.description || '',
          updatedAt: extra.updatedAt,
        });
      }
    }

    return { settings, planConfigs, templates, themes, abuseReports };
  }

  async updatePlatformSettings(
    actorUserId: string,
    settingsInput: Record<string, unknown>,
    ipAddress?: string,
  ) {
    const entries = Object.entries(settingsInput || {});
    await this.prisma.$transaction(
      entries.map(([key, value]) =>
        this.prisma.platformSetting.upsert({
          where: { key },
          update: { value: value as Prisma.InputJsonValue, updatedById: actorUserId },
          create: {
            key,
            value: value as Prisma.InputJsonValue,
            description:
              DEFAULT_PLATFORM_SETTINGS.find((d) => d.key === key)?.description || null,
            updatedById: actorUserId,
          },
        }),
      ),
    );

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_PLATFORM_SETTINGS_UPDATED',
      entityType: 'PlatformSetting',
      ipAddress,
      metadata: { keys: entries.map(([k]) => k) },
    });

    return this.getPlatformSettings();
  }

  async updatePlanConfig(
    actorUserId: string,
    tier: PlanTier,
    dto: UpdatePlanConfigDto,
    ipAddress?: string,
  ) {
    const updated = await this.prisma.planConfig.update({
      where: { tier },
      data: {
        ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.maxActiveEvents !== undefined ? { maxActiveEvents: dto.maxActiveEvents } : {}),
        ...(dto.maxHouseholdsPerEvent !== undefined
          ? { maxHouseholdsPerEvent: dto.maxHouseholdsPerEvent }
          : {}),
        ...(dto.maxCollaborators !== undefined ? { maxCollaborators: dto.maxCollaborators } : {}),
        ...(dto.maxMediaStorageMb !== undefined
          ? { maxMediaStorageMb: dto.maxMediaStorageMb }
          : {}),
        ...(dto.allowPremiumThemes !== undefined
          ? { allowPremiumThemes: dto.allowPremiumThemes }
          : {}),
        ...(dto.allowCustomSlug !== undefined ? { allowCustomSlug: dto.allowCustomSlug } : {}),
        ...(dto.allowAdvancedReports !== undefined
          ? { allowAdvancedReports: dto.allowAdvancedReports }
          : {}),
      },
    });

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_PLAN_CONFIG_UPDATED',
      entityType: 'PlanConfig',
      entityId: tier,
      ipAddress,
    });

    return updated;
  }

  async toggleTemplateActive(
    actorUserId: string,
    templateId: string,
    isActive: boolean,
    ipAddress?: string,
  ) {
    const updated = await this.prisma.eventTemplate.update({
      where: { id: templateId },
      data: { isActive },
    });
    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_TEMPLATE_TOGGLED',
      entityType: 'EventTemplate',
      entityId: templateId,
      ipAddress,
      metadata: { isActive },
    });
    return updated;
  }

  async toggleThemeActive(
    actorUserId: string,
    themeId: string,
    body: { isActive?: boolean; isPremium?: boolean },
    ipAddress?: string,
  ) {
    const updated = await this.prisma.invitationTheme.update({
      where: { id: themeId },
      data: {
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        ...(body.isPremium !== undefined ? { isPremium: body.isPremium } : {}),
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_THEME_UPDATED',
      entityType: 'InvitationTheme',
      entityId: themeId,
      ipAddress,
      metadata: body,
    });
    return updated;
  }

  async updateAbuseReportStatus(
    actorUserId: string,
    reportId: string,
    dto: UpdateAbuseReportStatusDto,
    ipAddress?: string,
  ) {
    const updated = await this.prisma.abuseReport.update({
      where: { id: reportId },
      data: { status: dto.status as AbuseReportStatus },
    });
    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_ABUSE_REPORT_UPDATED',
      entityType: 'AbuseReport',
      entityId: reportId,
      ipAddress,
      metadata: { status: dto.status },
    });
    return updated;
  }

  async listContactInquiries(status?: string) {
    return this.prisma.contactInquiry.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateContactInquiryStatus(
    actorUserId: string,
    id: string,
    status: string,
    ipAddress?: string,
  ) {
    const allowed = new Set(['NEW', 'REVIEWED', 'RESOLVED']);
    if (!allowed.has(status)) {
      throw new BadRequestException('Invalid inquiry status');
    }
    const leadStatus = status === 'NEW' ? 'NEW' : status === 'REVIEWED' ? 'CONTACTED' : 'WON';
    const updated = await this.prisma.contactInquiry.update({
      where: { id },
      data: { status, leadStatus },
    });
    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_CONTACT_INQUIRY_UPDATED',
      entityType: 'ContactInquiry',
      entityId: id,
      ipAddress,
      metadata: { status, leadStatus },
    });
    return updated;
  }

  private buildLeadsWhereClause(filters: {
    q?: string;
    leadType?: string;
    customerType?: string;
    leadStatus?: string;
    conversionStatus?: string;
    assignedToUserId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Prisma.ContactInquiryWhereInput {
    const where: Prisma.ContactInquiryWhereInput = {};
    if (filters.leadType) where.leadType = filters.leadType;
    if (filters.customerType) where.customerType = filters.customerType;
    if (filters.leadStatus) where.leadStatus = filters.leadStatus;
    if (filters.conversionStatus) where.conversionStatus = filters.conversionStatus;
    if (filters.assignedToUserId === 'UNASSIGNED') {
      where.assignedToUserId = null;
    } else if (filters.assignedToUserId && isValidUuid(filters.assignedToUserId)) {
      where.assignedToUserId = filters.assignedToUserId;
    }
    if (filters.dateFrom || filters.dateTo) {
      where.createdAt = {};
      if (filters.dateFrom) {
        const d = new Date(filters.dateFrom);
        if (!Number.isNaN(d.getTime())) where.createdAt.gte = d;
      }
      if (filters.dateTo) {
        const d = new Date(filters.dateTo);
        if (!Number.isNaN(d.getTime())) where.createdAt.lte = d;
      }
    }
    if (filters.q?.trim()) {
      const q = filters.q.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { companyName: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { eventType: { contains: q, mode: 'insensitive' } },
        { utmCampaign: { contains: q, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  async listLeads(filters: {
    q?: string;
    leadType?: string;
    customerType?: string;
    leadStatus?: string;
    conversionStatus?: string;
    assignedToUserId?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const where = this.buildLeadsWhereClause(filters);
    const [items, assignees, totalCount, newCount, qualifiedCount, wonCount, convertedCount] =
      await Promise.all([
        this.prisma.contactInquiry.findMany({
          where,
          include: {
            assignedToUser: { select: { id: true, fullName: true, email: true } },
            convertedUser: { select: { id: true, fullName: true, email: true } },
            notes: {
              include: { author: { select: { id: true, fullName: true, email: true } } },
              orderBy: { createdAt: 'desc' },
              take: 15,
            },
          },
          orderBy: [{ lastSubmittedAt: 'desc' }, { createdAt: 'desc' }],
          take: 200,
        }),
        this.prisma.user.findMany({
          where: { role: PlatformRole.ADMIN, deletedAt: null },
          select: { id: true, fullName: true, email: true },
          orderBy: { fullName: 'asc' },
        }),
        this.prisma.contactInquiry.count({ where }),
        this.prisma.contactInquiry.count({ where: { ...where, leadStatus: 'NEW' } }),
        this.prisma.contactInquiry.count({ where: { ...where, leadStatus: 'QUALIFIED' } }),
        this.prisma.contactInquiry.count({ where: { ...where, leadStatus: 'WON' } }),
        this.prisma.contactInquiry.count({
          where: { ...where, conversionStatus: { not: 'NOT_CONVERTED' } },
        }),
      ]);

    // Dynamically reconcile matching registered hosts for unconverted leads
    const emailsToCheck = Array.from(
      new Set(items.filter((i) => i.conversionStatus === 'NOT_CONVERTED').map((i) => i.email)),
    );
    if (emailsToCheck.length > 0) {
      const matchedUsers = await this.prisma.user.findMany({
        where: { email: { in: emailsToCheck }, deletedAt: null },
        select: {
          id: true,
          email: true,
          fullName: true,
          upgradeSource: true,
          _count: { select: { ownedEvents: true } },
        },
      });
      const userByEmail = new Map(matchedUsers.map((u) => [u.email.toLowerCase(), u]));
      for (const lead of items) {
        const matched = userByEmail.get(lead.email.toLowerCase());
        if (matched) {
          const derivedStatus =
            matched.upgradeSource === 'GATEWAY'
              ? 'PAID_CUSTOMER'
              : matched._count.ownedEvents > 0
                ? 'ACTIVE_HOST'
                : 'REGISTERED';
          lead.conversionStatus = derivedStatus;
          lead.convertedUserId = matched.id;
          lead.convertedUser = {
            id: matched.id,
            fullName: matched.fullName,
            email: matched.email,
          };
          await this.prisma.contactInquiry
            .update({
              where: { id: lead.id },
              data: { convertedUserId: matched.id, conversionStatus: derivedStatus },
            })
            .catch(() => {});
        }
      }
    }

    return {
      items,
      total: totalCount,
      assignees,
      summary: {
        total: totalCount,
        newCount,
        qualifiedCount,
        wonCount,
        convertedCount,
      },
    };
  }

  async updateLead(
    actorUserId: string,
    leadId: string,
    payload: {
      leadStatus?: string;
      conversionStatus?: string;
      assignedToUserId?: string | null;
      followUpAt?: string | null;
    },
    ipAddress?: string,
  ) {
    if (!isValidUuid(leadId)) {
      throw new BadRequestException('Invalid lead ID');
    }
    const existing = await this.prisma.contactInquiry.findUnique({ where: { id: leadId } });
    if (!existing) throw new NotFoundException('Lead not found');

    const data: Prisma.ContactInquiryUpdateInput = {};
    if (payload.leadStatus !== undefined) {
      const allowedStatus = new Set([
        'NEW',
        'CONTACTED',
        'QUALIFIED',
        'PROPOSAL_SENT',
        'WON',
        'LOST',
      ]);
      if (!allowedStatus.has(payload.leadStatus)) {
        throw new BadRequestException('Invalid leadStatus');
      }
      data.leadStatus = payload.leadStatus;
      data.status =
        payload.leadStatus === 'NEW'
          ? 'NEW'
          : payload.leadStatus === 'WON' || payload.leadStatus === 'LOST'
            ? 'RESOLVED'
            : 'REVIEWED';
    }
    if (payload.conversionStatus !== undefined) {
      const allowedConversion = new Set([
        'NOT_CONVERTED',
        'REGISTERED',
        'ACTIVE_HOST',
        'PAID_CUSTOMER',
      ]);
      if (!allowedConversion.has(payload.conversionStatus)) {
        throw new BadRequestException('Invalid conversionStatus');
      }
      data.conversionStatus = payload.conversionStatus;
    }
    if (payload.assignedToUserId !== undefined) {
      if (!payload.assignedToUserId) {
        data.assignedToUser = { disconnect: true };
      } else {
        if (!isValidUuid(payload.assignedToUserId)) {
          throw new BadRequestException('Invalid assignedToUserId');
        }
        data.assignedToUser = { connect: { id: payload.assignedToUserId } };
      }
    }
    if (payload.followUpAt !== undefined) {
      if (!payload.followUpAt) {
        data.followUpAt = null;
      } else {
        const dt = new Date(payload.followUpAt);
        if (Number.isNaN(dt.getTime())) throw new BadRequestException('Invalid followUpAt');
        data.followUpAt = dt;
      }
    }

    const updated = await this.prisma.contactInquiry.update({
      where: { id: leadId },
      data,
      include: {
        assignedToUser: { select: { id: true, fullName: true, email: true } },
        convertedUser: { select: { id: true, fullName: true, email: true } },
        notes: {
          include: { author: { select: { id: true, fullName: true, email: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_LEAD_UPDATED',
      entityType: 'ContactInquiry',
      entityId: leadId,
      ipAddress,
      metadata: payload as Record<string, unknown>,
    });
    return updated;
  }

  async addLeadNote(
    actorUserId: string,
    leadId: string,
    body: string,
    ipAddress?: string,
  ) {
    if (!isValidUuid(leadId)) {
      throw new BadRequestException('Invalid lead ID');
    }
    const trimmed = body?.trim();
    if (!trimmed || trimmed.length < 2 || trimmed.length > 2000) {
      throw new BadRequestException('Note must be between 2 and 2000 characters');
    }
    const existing = await this.prisma.contactInquiry.findUnique({ where: { id: leadId } });
    if (!existing) throw new NotFoundException('Lead not found');

    const note = await this.prisma.leadNote.create({
      data: {
        id: crypto.randomUUID(),
        leadId,
        authorUserId: actorUserId,
        body: trimmed,
      },
      include: { author: { select: { id: true, fullName: true, email: true } } },
    });

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_LEAD_NOTE_ADDED',
      entityType: 'LeadNote',
      entityId: note.id,
      ipAddress,
      metadata: { leadId },
    });
    return note;
  }

  async exportLeadsCsv(filters: {
    q?: string;
    leadType?: string;
    customerType?: string;
    leadStatus?: string;
    conversionStatus?: string;
    assignedToUserId?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const result = await this.listLeads(filters);
    const header = [
      'Lead ID',
      'Full Name',
      'Email',
      'Phone',
      'Company / Brand',
      'Lead Type',
      'Customer Type',
      'Event Type',
      'Event Date',
      'Lead Status',
      'Conversion Status',
      'Assigned To',
      'Follow Up Date',
      'Lead Source',
      'Source Path',
      'UTM Source',
      'UTM Medium',
      'UTM Campaign',
      'Marketing Consent',
      'Submissions',
      'Created At',
      'Latest Message',
    ];
    const rows = result.items.map((lead) => [
      lead.id,
      lead.fullName,
      lead.email,
      lead.phone || '',
      lead.companyName || '',
      lead.leadType,
      lead.customerType,
      lead.eventType || '',
      lead.eventDate ? new Date(lead.eventDate).toISOString().slice(0, 10) : '',
      lead.leadStatus,
      lead.conversionStatus,
      lead.assignedToUser?.fullName || '',
      lead.followUpAt ? new Date(lead.followUpAt).toISOString().slice(0, 10) : '',
      lead.leadSource,
      lead.sourcePath || '',
      lead.utmSource || '',
      lead.utmMedium || '',
      lead.utmCampaign || '',
      lead.marketingConsent ? 'Yes' : 'No',
      String(lead.duplicateCount),
      new Date(lead.createdAt).toISOString(),
      lead.message.replace(/\r?\n/g, ' '),
    ]);

    return [header, ...rows]
      .map((line) => line.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');
  }

  async getBillingOverview() {
    const [transactions, webhookEvents, subscriptionRecords] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          subscriptionRecord: { select: { upgradeSource: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.gatewayWebhookEvent.findMany({
        orderBy: { processedAt: 'desc' },
        take: 50,
      }),
      this.prisma.subscriptionRecord.findMany({
        select: { upgradeSource: true, status: true, planCode: true, isGrandfathered: true },
      }),
    ]);

    // Commercial revenue STRICTLY aggregates GATEWAY transactions only — never PREVIEW upgrades!
    let grossCapturedInr = 0;
    let totalRefundedInr = 0;
    let capturedCount = 0;
    let failedCount = 0;
    let pendingCount = 0;

    for (const tx of transactions) {
      if (tx.status === PaymentTransactionStatus.CAPTURED) {
        grossCapturedInr += Number(tx.amountInr);
        capturedCount += 1;
      } else if (tx.status === PaymentTransactionStatus.REFUNDED) {
        grossCapturedInr += Number(tx.amountInr);
        totalRefundedInr += Number(tx.refundAmountInr ?? tx.amountInr);
      } else if (tx.status === PaymentTransactionStatus.FAILED) {
        failedCount += 1;
      } else if (tx.status === PaymentTransactionStatus.PENDING) {
        pendingCount += 1;
      }
    }

    const previewSubscriptionsCount = subscriptionRecords.filter(
      (r) => r.upgradeSource === UpgradeSource.PREVIEW,
    ).length;
    const paidGatewaySubscriptionsCount = subscriptionRecords.filter(
      (r) => r.upgradeSource === UpgradeSource.GATEWAY && r.status === SubscriptionRecordStatus.ACTIVE,
    ).length;
    const adminGrantedCount = subscriptionRecords.filter(
      (r) => r.upgradeSource === UpgradeSource.ADMIN_GRANT,
    ).length;

    return {
      kpis: {
        grossCapturedInr: Number(grossCapturedInr.toFixed(2)),
        totalRefundedInr: Number(totalRefundedInr.toFixed(2)),
        netCommercialRevenueInr: Number((grossCapturedInr - totalRefundedInr).toFixed(2)),
        capturedTransactions: capturedCount,
        failedTransactions: failedCount,
        pendingTransactions: pendingCount,
        previewSubscriptionsExcludedFromRevenue: previewSubscriptionsCount,
        activeGatewaySubscriptions: paidGatewaySubscriptionsCount,
        adminGrantedSubscriptions: adminGrantedCount,
      },
      transactions: transactions.map((t) => ({
        ...t,
        amountInr: Number(t.amountInr),
        refundAmountInr: t.refundAmountInr !== null ? Number(t.refundAmountInr) : null,
      })),
      webhookEvents,
    };
  }

  async refundBillingTransaction(
    actorUserId: string,
    txId: string,
    refundAmountInr: number,
    reason: string,
  ) {
    if (!this.subscriptions) {
      throw new BadRequestException('Subscriptions service unavailable');
    }
    return this.subscriptions.refundTransaction(txId, actorUserId, refundAmountInr, reason);
  }

  async grantUserPlan(
    actorUserId: string,
    userId: string,
    planCode: SubscriptionPlanCode,
    notes?: string,
    ipAddress?: string,
  ) {
    const planDef = SUBSCRIPTION_PLAN_CATALOG[planCode];
    if (!planDef) throw new BadRequestException('Invalid plan code');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const now = new Date();
    const expiresAt = calculatePlanExpiryDate(planCode, now);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          planTier: planDef.tier as PlanTier,
          subscriptionPlanCode: planCode,
          subscriptionStatus: 'ACTIVE',
          subscriptionActivatedAt: now,
          subscriptionExpiresAt: expiresAt,
          subscriptionAutoRenew: false,
          upgradeSource: UpgradeSource.ADMIN_GRANT,
        },
      });
      await tx.subscriptionRecord.create({
        data: {
          id: crypto.randomUUID(),
          userId,
          planCode,
          tier: planDef.tier as PlanTier,
          upgradeSource: UpgradeSource.ADMIN_GRANT,
          status: SubscriptionRecordStatus.ACTIVE,
          amountInr: new Prisma.Decimal('0.00'),
          currency: 'INR',
          activatedAt: now,
          expiresAt,
          notes: notes?.trim() || `Granted by Super Admin`,
        },
      });
    });

    await this.audit.log({
      actorUserId,
      action: 'SUPER_ADMIN_PLAN_GRANTED',
      entityType: 'User',
      entityId: userId,
      ipAddress,
      metadata: { planCode, upgradeSource: 'ADMIN_GRANT', notes },
    });

    return { granted: true, userId, planCode, expiresAt };
  }
}
