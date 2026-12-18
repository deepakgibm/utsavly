import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EventMemberRole,
  InvitationStatus,
  OrganizationMembershipStatus,
  OrganizationRole,
  OrganizationStatus,
  Prisma,
  RsvpStatus,
} from '@prisma/client';
import {
  CollaboratorPermission,
  ExpenseStatus as SharedExpenseStatus,
  PaymentRecordStatus as SharedPayStatus,
  PaymentRecordType as SharedPayType,
  computeExpenseReconciliation,
  normalizeGuestExperienceConfig,
} from '@utsavly/shared';
import { AuditService } from '../audit/audit.service';
import { escapeCsvCell, isValidUuid } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import {
  HostReportFiltersDto,
  HostReportPreviewDto,
  HostReportType,
} from './dto/host-reports.dto';

export interface ReportColumn {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date';
  width?: number;
  category?:
    | 'guest'
    | 'invitation'
    | 'rsvp'
    | 'functions'
    | 'travel'
    | 'hospitality'
    | 'event';
}

export interface BuiltReportTable {
  reportType: HostReportType;
  sheetName: string;
  title: string;
  orientation: 'portrait' | 'landscape';
  columns: ReportColumn[];
  rows: Array<Record<string, unknown>>;
  totals?: Record<string, unknown>;
  notes?: string[];
}

export function sanitizeSpreadsheetValue(value: unknown): unknown {
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

@Injectable()
export class HostReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  private get appUrl(): string {
    return (
      this.config.get<string>('PUBLIC_APP_URL') ||
      this.config.get<string>('APP_URL') ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
  }

  private formatInTimezone(date: Date | string | null | undefined, tz = 'Asia/Kolkata', withTime = false): string {
    if (!date) return 'Not Provided';
    const dt = typeof date === 'string' ? new Date(date) : date;
    if (Number.isNaN(dt.getTime())) return 'Not Provided';
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: tz || 'Asia/Kolkata',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
      }).format(dt);
    } catch {
      return dt.toISOString().slice(0, withTime ? 16 : 10);
    }
  }

  /**
   * Resolves ONLY events owned by or explicitly authorised (VIEW_RSVP_REPORTS) for userId.
   */
  async resolveAuthorisedEvents(userId: string, eventIdParam: string, requireFinance = false) {
    if (eventIdParam !== 'all' && !isValidUuid(eventIdParam)) {
      throw new ForbiddenException('You do not have permission to access reports for this event');
    }

    const activeOrgMemberships = this.prisma.organizationMember?.findMany
      ? await this.prisma.organizationMember.findMany({
          where: {
            userId,
            status: OrganizationMembershipStatus.ACTIVE,
            organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
          },
          select: { organizationId: true, role: true },
        })
      : [];
    const orgRoleMap = new Map(activeOrgMemberships.map((m) => [m.organizationId, m.role]));
    const adminOrgIds = activeOrgMemberships
      .filter((m) => m.role === OrganizationRole.OWNER || m.role === OrganizationRole.ADMIN)
      .map((m) => m.organizationId);

    const candidates = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        ...(eventIdParam !== 'all' ? { id: eventIdParam } : {}),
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
        members: {
          where: { userId, inviteStatus: 'ACCEPTED' },
          select: { role: true, permissions: true },
        },
        functions: {
          where: { deletedAt: null },
          orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const authorised = candidates.filter((ev) => {
      if (ev.organizationId) {
        const orgRole = orgRoleMap.get(ev.organizationId);
        if (!orgRole) return false;
        if (orgRole === OrganizationRole.OWNER || orgRole === OrganizationRole.ADMIN) {
          return true;
        }
        const m = ev.members[0];
        if (!m) return false;
        if (!m.permissions.includes(CollaboratorPermission.VIEW_RSVP_REPORTS)) return false;
        if (requireFinance && !m.permissions.includes(CollaboratorPermission.MANAGE_FINANCE)) {
          return false;
        }
        return true;
      }
      if (ev.ownerId === userId) return true;
      const m = ev.members[0];
      if (!m) return false;
      if (m.role === EventMemberRole.OWNER) return true;
      if (!m.permissions.includes(CollaboratorPermission.VIEW_RSVP_REPORTS)) return false;
      if (requireFinance && !m.permissions.includes(CollaboratorPermission.MANAGE_FINANCE)) {
        return false;
      }
      return true;
    });

    if (eventIdParam !== 'all' && authorised.length === 0) {
      throw new ForbiddenException(
        requireFinance
          ? 'Missing MANAGE_FINANCE permission to access financial reports for this event'
          : 'You do not have permission to access reports for this event',
      );
    }

    return authorised;
  }

  private mergeFeatureConfig(events: Awaited<ReturnType<HostReportsService['resolveAuthorisedEvents']>>) {
    const flags = {
      hasFunctions: events.some((e) => e.functions.length > 0),
      collectFunctionAttendance: false,
      collectTravelInfo: false,
      collectArrivalDate: false,
      collectArrivalTime: false,
      collectTransportMode: false,
      collectFlightDetails: false,
      collectTrainDetails: false,
      collectBusDetails: false,
      collectVehicleDetails: false,
      collectAdditionalTravelDetails: false,
      collectGroupName: false,
      collectTravellerCount: false,
      allowMultipleTravelGroups: false,
      collectDepartureDate: false,
      collectDepartureTime: false,
      collectHospitality: false,
      collectAccommodation: false,
      collectCheckInDate: false,
      collectCheckOutDate: false,
      collectPickupRequired: false,
      collectDropRequired: false,
      collectPickupLocation: false,
      collectHospitalityNotes: false,
      collectSpecialRequests: false,
    };

    for (const ev of events) {
      const cfg = normalizeGuestExperienceConfig(
        ev.guestExperienceConfig && typeof ev.guestExperienceConfig === 'object'
          ? (ev.guestExperienceConfig as Record<string, unknown>)
          : null,
        ev.eventType,
      ).rsvp;
      if (cfg.collectFunctionAttendance) flags.collectFunctionAttendance = true;
      if (cfg.collectTravelInfo) {
        flags.collectTravelInfo = true;
        if (cfg.collectArrivalDate) flags.collectArrivalDate = true;
        if (cfg.collectArrivalTime) flags.collectArrivalTime = true;
        if (cfg.collectTransportMode) flags.collectTransportMode = true;
        if (cfg.collectFlightDetails) flags.collectFlightDetails = true;
        if (cfg.collectTrainDetails) flags.collectTrainDetails = true;
        if (cfg.collectBusDetails) flags.collectBusDetails = true;
        if (cfg.collectVehicleDetails) flags.collectVehicleDetails = true;
        if (cfg.collectAdditionalTravelDetails) flags.collectAdditionalTravelDetails = true;
        if (cfg.collectGroupName) flags.collectGroupName = true;
        if (cfg.collectTravellerCount) flags.collectTravellerCount = true;
        if (cfg.allowMultipleTravelGroups) flags.allowMultipleTravelGroups = true;
        if (cfg.collectDepartureDate) flags.collectDepartureDate = true;
        if (cfg.collectDepartureTime) flags.collectDepartureTime = true;
      }
      if (cfg.collectHospitality) {
        flags.collectHospitality = true;
        if (cfg.collectAccommodation) flags.collectAccommodation = true;
        if (cfg.collectCheckInDate) flags.collectCheckInDate = true;
        if (cfg.collectCheckOutDate) flags.collectCheckOutDate = true;
        if (cfg.collectPickupRequired) flags.collectPickupRequired = true;
        if (cfg.collectDropRequired) flags.collectDropRequired = true;
        if (cfg.collectPickupLocation) flags.collectPickupLocation = true;
        if (cfg.collectHospitalityNotes) flags.collectHospitalityNotes = true;
        if (cfg.collectSpecialRequests) flags.collectSpecialRequests = true;
      }
    }

    return flags;
  }

  private async loadSnapshot(userId: string, eventIdParam: string, includeFinance = false) {
    const events = await this.resolveAuthorisedEvents(userId, eventIdParam, includeFinance);
    const eventIds = events.map((e) => e.id);
    const featureFlags = this.mergeFeatureConfig(events);

    const eventMap = new Map(events.map((e) => [e.id, e]));
    if (eventIds.length === 0) {
      return { events, featureFlags, households: [], expenses: [] };
    }

    const [households, expenses] = await this.prisma.$transaction(async (tx) => {
      const hh = await tx.guestHousehold.findMany({
        where: { eventId: { in: eventIds }, deletedAt: null },
        include: {
          members: { orderBy: { createdAt: 'asc' } },
          rsvp: {
            include: {
              functionRsvps: {
                include: {
                  eventFunction: { select: { id: true, title: true, functionDate: true, startTime: true, venueName: true } },
                },
              },
            },
          },
          deliveries: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { status: true, createdAt: true, channel: true },
          },
        },
        orderBy: { householdName: 'asc' },
      });
      const exp = includeFinance
        ? await tx.expense.findMany({
            where: { eventId: { in: eventIds }, deletedAt: null },
            include: {
              eventVendor: { select: { vendorName: true } },
              eventFunction: { select: { title: true } },
              allocations: { include: { eventFunction: { select: { title: true } } } },
              payments: true,
            },
            orderBy: [{ category: 'asc' }, { createdAt: 'asc' }],
          })
        : [];
      return [hh, exp] as const;
    });

    return {
      events,
      featureFlags,
      households: households.map((h) => ({
        ...h,
        event: eventMap.get(h.eventId)!,
      })),
      expenses: expenses.map((e) => ({
        ...e,
        event: eventMap.get(e.eventId)!,
      })),
    };
  }

  getAvailableCustomColumns(featureFlags: ReturnType<HostReportsService['mergeFeatureConfig']>): ReportColumn[] {
    const cols: ReportColumn[] = [
      { key: 'guestId', label: 'Guest ID', type: 'text', width: 22, category: 'guest' },
      { key: 'guestName', label: 'Guest Name', type: 'text', width: 24, category: 'guest' },
      { key: 'householdName', label: 'Family / Household Name', type: 'text', width: 26, category: 'guest' },
      { key: 'email', label: 'Email', type: 'text', width: 26, category: 'guest' },
      { key: 'phone', label: 'Mobile Number', type: 'text', width: 18, category: 'guest' },
      { key: 'invitedCount', label: 'Invited Guests', type: 'number', width: 14, category: 'guest' },
      { key: 'familySide', label: 'Family Side', type: 'text', width: 16, category: 'guest' },
      { key: 'guestGroup', label: 'Guest Group', type: 'text', width: 18, category: 'guest' },

      { key: 'invitationStatus', label: 'Invitation Status', type: 'text', width: 18, category: 'invitation' },
      { key: 'invitationSharedAt', label: 'Invitation Shared Date', type: 'date', width: 20, category: 'invitation' },
      { key: 'lastOpenedAt', label: 'Last Activity', type: 'date', width: 20, category: 'invitation' },
      { key: 'inviteLink', label: 'Personalised Invitation Link', type: 'text', width: 42, category: 'invitation' },

      { key: 'rsvpStatus', label: 'RSVP Status', type: 'text', width: 15, category: 'rsvp' },
      { key: 'adultsCount', label: 'Adults', type: 'number', width: 10, category: 'rsvp' },
      { key: 'childrenCount', label: 'Children', type: 'number', width: 10, category: 'rsvp' },
      { key: 'confirmedAttendees', label: 'Total Confirmed', type: 'number', width: 15, category: 'rsvp' },
      { key: 'guestMessage', label: 'Guest Notes', type: 'text', width: 32, category: 'rsvp' },
      { key: 'respondedAt', label: 'RSVP Submitted At', type: 'date', width: 20, category: 'rsvp' },
      { key: 'rsvpUpdatedAt', label: 'Last Updated', type: 'date', width: 20, category: 'rsvp' },
      { key: 'responseSource', label: 'Response Source', type: 'text', width: 18, category: 'rsvp' },

      { key: 'eventName', label: 'Event Name', type: 'text', width: 26, category: 'event' },
      { key: 'eventDate', label: 'Main Event Date', type: 'date', width: 18, category: 'event' },
      { key: 'eventCity', label: 'City', type: 'text', width: 16, category: 'event' },
    ];

    if (featureFlags.hasFunctions) {
      cols.push({
        key: 'functionAttendance',
        label: 'Function-wise Attendance',
        type: 'text',
        width: 34,
        category: 'functions',
      });
    }

    if (featureFlags.collectTravelInfo) {
      if (featureFlags.collectTransportMode) {
        cols.push({ key: 'transportMode', label: 'Transport Mode', type: 'text', width: 16, category: 'travel' });
      }
      if (featureFlags.collectArrivalDate) {
        cols.push({ key: 'arrivalDate', label: 'Arrival Date', type: 'date', width: 16, category: 'travel' });
      }
      if (featureFlags.collectArrivalTime) {
        cols.push({ key: 'arrivalTime', label: 'Arrival Time', type: 'text', width: 16, category: 'travel' });
      }
      if (featureFlags.collectAdditionalTravelDetails || featureFlags.collectFlightDetails || featureFlags.collectTrainDetails) {
        cols.push({ key: 'travelDetails', label: 'Travel Details', type: 'text', width: 30, category: 'travel' });
      }
    }

    if (featureFlags.collectHospitality) {
      if (featureFlags.collectPickupRequired || featureFlags.collectDropRequired) {
        cols.push({ key: 'pickupAssistance', label: 'Pickup / Drop Assistance', type: 'text', width: 22, category: 'hospitality' });
      }
      if (featureFlags.collectAccommodation) {
        cols.push({ key: 'accommodation', label: 'Accommodation', type: 'text', width: 18, category: 'hospitality' });
      }
      if (featureFlags.collectCheckInDate) {
        cols.push({ key: 'checkInDate', label: 'Check-In Date', type: 'date', width: 16, category: 'hospitality' });
      }
      if (featureFlags.collectCheckOutDate) {
        cols.push({ key: 'checkOutDate', label: 'Check-Out Date', type: 'date', width: 16, category: 'hospitality' });
      }
      if (featureFlags.collectHospitalityNotes || featureFlags.collectSpecialRequests) {
        cols.push({ key: 'hospitalityNotes', label: 'Hospitality Notes', type: 'text', width: 28, category: 'hospitality' });
      }
    }

    return cols;
  }

  private computeSummaryStats(snapshot: Awaited<ReturnType<HostReportsService['loadSnapshot']>>) {
    const { events, households, featureFlags } = snapshot;
    let totalInvitedIndividuals = 0;
    let hasIndividualMemberCounts = false;
    let accepted = 0;
    let declined = 0;
    let maybe = 0;
    let pending = 0;
    let confirmedAdults = 0;
    let confirmedChildren = 0;
    let guestsWithTravel = 0;
    let pickupRequired = 0;
    let accommodationRequired = 0;

    for (const h of households) {
      if (h.members.length > 0) {
        hasIndividualMemberCounts = true;
        totalInvitedIndividuals += h.members.length;
      }
      const st = h.rsvp?.status ?? RsvpStatus.PENDING;
      if (st === RsvpStatus.ACCEPTED) {
        accepted += 1;
        confirmedAdults += h.rsvp?.adultsCount ?? 0;
        confirmedChildren += h.rsvp?.childrenCount ?? 0;
      } else if (st === RsvpStatus.DECLINED) {
        declined += 1;
      } else if (st === RsvpStatus.MAYBE) {
        maybe += 1;
      } else {
        pending += 1;
      }

      if (h.rsvp) {
        const hasGroups = Array.isArray(h.rsvp.travelGroups) && h.rsvp.travelGroups.length > 0;
        if (featureFlags.collectTravelInfo && (h.rsvp.arrivalDate || h.rsvp.travelNote || hasGroups)) {
          guestsWithTravel += 1;
        }
        if (featureFlags.collectHospitality && (h.rsvp.needsPickup || h.rsvp.needsDrop)) {
          pickupRequired += 1;
        }
        if (featureFlags.collectHospitality && h.rsvp.needsAccommodation) {
          accommodationRequired += 1;
        }
      }
    }

    const totalHouseholds = households.length;
    const respondedCount = accepted + declined + maybe;
    const responseRate = totalHouseholds > 0 ? Math.round((respondedCount / totalHouseholds) * 100) : 0;

    // Function-wise actual attendance (only from recorded FunctionRSVP rows; never assumed!)
    const allFunctions = events.flatMap((ev) =>
      ev.functions.map((fn) => ({ ...fn, eventTitle: ev.title, timezone: ev.timezone })),
    );
    const functionAttendance = allFunctions.map((fn) => {
      let attendingHouseholds = 0;
      let adultsCount = 0;
      let childrenCount = 0;
      let recordedRows = 0;

      for (const h of households) {
        if (h.eventId !== fn.eventId || !h.rsvp) continue;
        const match = h.rsvp.functionRsvps.find((fr) => fr.functionId === fn.id);
        if (match) {
          recordedRows += 1;
          if (match.attending && h.rsvp.status === RsvpStatus.ACCEPTED) {
            attendingHouseholds += 1;
            const hasFnCounts = match.adultsCount > 0 || match.childrenCount > 0;
            adultsCount += hasFnCounts ? match.adultsCount : h.rsvp.adultsCount;
            childrenCount += hasFnCounts ? match.childrenCount : h.rsvp.childrenCount;
          }
        }
      }

      return {
        functionId: fn.id,
        eventId: fn.eventId,
        eventTitle: fn.eventTitle,
        title: fn.title,
        functionDate: this.formatInTimezone(fn.functionDate, fn.timezone),
        startTime: fn.startTime,
        venueName: fn.venueName || 'Not Provided',
        isCollected: featureFlags.collectFunctionAttendance || recordedRows > 0,
        attendingHouseholds,
        adultsCount: featureFlags.collectFunctionAttendance || recordedRows > 0 ? adultsCount : null,
        childrenCount: featureFlags.collectFunctionAttendance || recordedRows > 0 ? childrenCount : null,
        totalAttendees:
          featureFlags.collectFunctionAttendance || recordedRows > 0
            ? adultsCount + childrenCount
            : null,
      };
    });

    return {
      totalInvitedHouseholds: totalHouseholds,
      totalInvitedIndividuals: hasIndividualMemberCounts ? totalInvitedIndividuals : null,
      acceptedRsvps: accepted,
      declinedRsvps: declined,
      pendingRsvps: pending,
      maybeRsvps: maybe,
      rsvpResponseRate: responseRate,
      confirmedAdults,
      confirmedChildren,
      totalExpectedAttendees: confirmedAdults + confirmedChildren,
      functionAttendance,
      guestsWithTravel: featureFlags.collectTravelInfo ? guestsWithTravel : null,
      pickupRequired: featureFlags.collectHospitality ? pickupRequired : null,
      accommodationRequired: featureFlags.collectHospitality ? accommodationRequired : null,
    };
  }

  async getMetadata(userId: string, eventIdParam = 'all') {
    const allAuthorisedEvents = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        OR: [
          { ownerId: userId },
          { members: { some: { userId, inviteStatus: 'ACCEPTED' } } },
        ],
      },
      include: {
        members: {
          where: { userId, inviteStatus: 'ACCEPTED' },
          select: { role: true, permissions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const accessibleEvents = allAuthorisedEvents
      .filter((ev) => {
        if (ev.ownerId === userId) return true;
        const m = ev.members[0];
        return Boolean(
          m && (m.role === EventMemberRole.OWNER || m.permissions.includes(CollaboratorPermission.VIEW_RSVP_REPORTS)),
        );
      })
      .map((ev) => ({
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        eventType: ev.eventType,
        status: ev.status,
        mainEventDate: ev.mainEventDate || ev.startDate,
        city: ev.city,
      }));

    const snapshot = await this.loadSnapshot(userId, eventIdParam);
    const summary = this.computeSummaryStats(snapshot);
    const functionsList = snapshot.events.flatMap((ev) =>
      ev.functions.map((f) => ({
        id: f.id,
        eventId: ev.id,
        eventTitle: ev.title,
        title: f.title,
      })),
    );

    return {
      events: accessibleEvents,
      functions: functionsList,
      featureFlags: snapshot.featureFlags,
      summary,
      customColumns: this.getAvailableCustomColumns(snapshot.featureFlags),
    };
  }

  private filterAndSortHouseholds(
    snapshot: Awaited<ReturnType<HostReportsService['loadSnapshot']>>,
    filters?: HostReportFiltersDto,
    sortBy: HostReportPreviewDto['sortBy'] = 'householdName',
    sortOrder: 'asc' | 'desc' = 'asc',
  ) {
    let rows = [...snapshot.households];

    if (filters) {
      const guestQ = filters.guestName?.trim().toLowerCase();
      const familyQ = filters.familyName?.trim().toLowerCase();

      rows = rows.filter((h) => {
        const st = h.rsvp?.status ?? RsvpStatus.PENDING;
        if (filters.rsvpStatus && st !== filters.rsvpStatus) return false;
        if (filters.invitationStatus && h.invitationStatus !== filters.invitationStatus) return false;
        if (familyQ && !h.householdName.toLowerCase().includes(familyQ)) return false;

        if (guestQ) {
          const primaryMatch = h.primaryContactName?.toLowerCase().includes(guestQ);
          const householdMatch = h.householdName.toLowerCase().includes(guestQ);
          const memberMatch = h.members.some((m) => m.fullName.toLowerCase().includes(guestQ));
          if (!primaryMatch && !householdMatch && !memberMatch) return false;
        }

        if (filters.functionId) {
          const attended = h.rsvp?.functionRsvps.some(
            (fr) => fr.functionId === filters.functionId && fr.attending,
          );
          if (!attended) return false;
        }

        if (filters.rsvpFrom || filters.rsvpTo) {
          const submitted = h.rsvp?.respondedAt;
          if (!submitted) return false;
          if (filters.rsvpFrom && submitted < new Date(filters.rsvpFrom)) return false;
          if (filters.rsvpTo && submitted > new Date(`${filters.rsvpTo.slice(0, 10)}T23:59:59.999Z`)) return false;
        }

        if (filters.arrivalFrom || filters.arrivalTo) {
          const arr = h.rsvp?.arrivalDate;
          if (!arr) return false;
          if (filters.arrivalFrom && arr < new Date(filters.arrivalFrom)) return false;
          if (filters.arrivalTo && arr > new Date(`${filters.arrivalTo.slice(0, 10)}T23:59:59.999Z`)) return false;
        }

        if (filters.transportMode) {
          const groups = Array.isArray(h.rsvp?.travelGroups)
            ? (h.rsvp!.travelGroups as Array<{ transportMode?: string }>)
            : [];
          const hasMode =
            groups.some((g) => g.transportMode === filters.transportMode) ||
            h.rsvp?.departureMode === filters.transportMode;
          if (!hasMode) return false;
        }

        if (filters.pickupRequired && !(h.rsvp?.needsPickup || h.rsvp?.needsDrop)) return false;
        if (filters.accommodationRequired && !h.rsvp?.needsAccommodation) return false;

        return true;
      });
    }

    const dir = sortOrder === 'desc' ? -1 : 1;
    rows.sort((a, b) => {
      switch (sortBy) {
        case 'rsvpStatus':
          return (a.rsvp?.status ?? 'PENDING').localeCompare(b.rsvp?.status ?? 'PENDING') * dir;
        case 'arrivalDate':
          return (
            ((a.rsvp?.arrivalDate ? new Date(a.rsvp.arrivalDate).getTime() : Number.MAX_SAFE_INTEGER) -
              (b.rsvp?.arrivalDate ? new Date(b.rsvp.arrivalDate).getTime() : Number.MAX_SAFE_INTEGER)) *
            dir
          );
        case 'arrivalTime':
          return (a.rsvp?.arrivalTime || 'zzz').localeCompare(b.rsvp?.arrivalTime || 'zzz') * dir;
        case 'respondedAt':
          return (
            ((a.rsvp?.respondedAt ? new Date(a.rsvp.respondedAt).getTime() : 0) -
              (b.rsvp?.respondedAt ? new Date(b.rsvp.respondedAt).getTime() : 0)) *
            dir
          );
        case 'updatedAt':
          return (
            ((a.rsvp?.updatedAt || a.updatedAt).getTime() -
              (b.rsvp?.updatedAt || b.updatedAt).getTime()) *
            dir
          );
        case 'householdName':
        default:
          return a.householdName.localeCompare(b.householdName) * dir;
      }
    });

    return rows;
  }

  private buildHouseholdProjectedRow(
    h: Awaited<ReturnType<HostReportsService['loadSnapshot']>>['households'][number],
    featureFlags: ReturnType<HostReportsService['mergeFeatureConfig']>,
    includeContactDetails: boolean,
    includeInviteLinks: boolean,
  ): Record<string, unknown> {
    const ev = h.event;
    const tz = ev?.timezone || 'Asia/Kolkata';
    const st = h.rsvp?.status ?? RsvpStatus.PENDING;
    const isAccepted = st === RsvpStatus.ACCEPTED;
    const groups = Array.isArray(h.rsvp?.travelGroups)
      ? (h.rsvp!.travelGroups as Array<{
          label?: string;
          travellersCount?: number;
          transportMode?: string;
          arrivalDate?: string;
          arrivalTime?: string;
          carrierNumber?: string;
          notes?: string;
          departureCity?: string;
          arrivalPoint?: string;
        }>)
      : [];

    const primaryGuestName =
      h.primaryContactName || h.members[0]?.fullName || h.householdName;
    const functionAttendanceText = h.rsvp?.functionRsvps.length
      ? h.rsvp.functionRsvps
          .filter((fr) => fr.attending)
          .map((fr) => fr.eventFunction.title)
          .join(', ') || 'None Selected'
      : featureFlags.collectFunctionAttendance
        ? 'Not Provided'
        : 'Not Collected';

    const transportModesText = Array.from(
      new Set(groups.map((g) => g.transportMode).filter(Boolean)),
    ).join(', ');
    const travelDetailsText = [
      h.rsvp?.travelNote,
      ...groups.map((g) => [g.carrierNumber, g.departureCity, g.arrivalPoint, g.notes].filter(Boolean).join(' - ')),
    ]
      .filter(Boolean)
      .join(' | ');

    const pickupParts: string[] = [];
    if (h.rsvp?.needsPickup) pickupParts.push('Pickup');
    if (h.rsvp?.needsDrop) pickupParts.push('Drop');
    const pickupText = pickupParts.length
      ? `${pickupParts.join(' & ')}${h.rsvp?.pickupLocation ? ` (${h.rsvp.pickupLocation})` : ''}`
      : h.rsvp
        ? 'No'
        : 'Not Provided';

    return {
      guestId: h.id,
      guestName: primaryGuestName,
      householdName: h.householdName,
      email: includeContactDetails ? h.email || 'Not Provided' : 'Hidden',
      phone: includeContactDetails ? h.phone || 'Not Provided' : 'Hidden',
      invitedCount: h.members.length > 0 ? h.members.length : h.maxAttendees,
      familySide: h.familySide || 'Not Provided',
      guestGroup: h.guestGroup || 'Not Provided',
      invitationStatus: h.invitationStatus,
      invitationSharedAt: h.deliveries[0]?.createdAt
        ? this.formatInTimezone(h.deliveries[0].createdAt, tz, true)
        : h.tokenIssuedAt
          ? this.formatInTimezone(h.tokenIssuedAt, tz, true)
          : 'Not Shared',
      lastOpenedAt: h.lastOpenedAt
        ? this.formatInTimezone(h.lastOpenedAt, tz, true)
        : 'Not Opened',
      inviteLink:
        includeInviteLinks && ev?.slug
          ? `${this.appUrl}/e/${ev.slug}${h.inviteSlug ? `/${h.inviteSlug}` : ''}`
          : 'Excluded',
      rsvpStatus: st,
      adultsCount: st === RsvpStatus.PENDING ? 'Not Provided' : isAccepted ? h.rsvp?.adultsCount ?? 0 : 0,
      childrenCount: st === RsvpStatus.PENDING ? 'Not Provided' : isAccepted ? h.rsvp?.childrenCount ?? 0 : 0,
      confirmedAttendees:
        st === RsvpStatus.PENDING
          ? 'Not Provided'
          : isAccepted
            ? (h.rsvp?.adultsCount ?? 0) + (h.rsvp?.childrenCount ?? 0)
            : 0,
      functionAttendance: functionAttendanceText,
      transportMode: transportModesText || 'Not Provided',
      arrivalDate: h.rsvp?.arrivalUnconfirmed
        ? 'Unconfirmed'
        : h.rsvp?.arrivalDate
          ? this.formatInTimezone(h.rsvp.arrivalDate, tz)
          : 'Not Provided',
      arrivalTime: h.rsvp?.arrivalTime || 'Not Provided',
      travelDetails: travelDetailsText || 'Not Provided',
      pickupAssistance: pickupText,
      accommodation: h.rsvp
        ? h.rsvp.needsAccommodation
          ? 'Required'
          : 'Not Required'
        : 'Not Provided',
      checkInDate: h.rsvp?.checkInDate
        ? this.formatInTimezone(h.rsvp.checkInDate, tz)
        : 'Not Provided',
      checkOutDate: h.rsvp?.checkOutDate
        ? this.formatInTimezone(h.rsvp.checkOutDate, tz)
        : 'Not Provided',
      hospitalityNotes:
        [h.rsvp?.hospitalityNotes, h.rsvp?.specialArrangements].filter(Boolean).join(' | ') ||
        'Not Provided',
      guestMessage: h.rsvp?.guestMessage || 'Not Provided',
      respondedAt: h.rsvp?.respondedAt
        ? this.formatInTimezone(h.rsvp.respondedAt, tz, true)
        : 'Not Provided',
      rsvpUpdatedAt: h.rsvp?.updatedAt
        ? this.formatInTimezone(h.rsvp.updatedAt, tz, true)
        : this.formatInTimezone(h.updatedAt, tz, true),
      responseSource: h.rsvp
        ? h.rsvp.submittedByGuest
          ? 'Guest Portal'
          : h.rsvp.lastModifiedBy || 'Host Override'
        : 'No Response',
      eventName: ev?.title || 'Event',
      eventDate: this.formatInTimezone(ev?.mainEventDate || ev?.startDate, tz),
      eventCity: ev?.city || 'Not Provided',
    };
  }

  buildReportTables(params: {
    reportTypes: HostReportType[];
    snapshot: Awaited<ReturnType<HostReportsService['loadSnapshot']>>;
    filteredHouseholds: Awaited<ReturnType<HostReportsService['loadSnapshot']>>['households'];
    selectedColumns?: string[];
    includeContactDetails: boolean;
    includeInviteLinks: boolean;
  }): BuiltReportTable[] {
    const {
      reportTypes,
      snapshot,
      filteredHouseholds,
      selectedColumns,
      includeContactDetails,
      includeInviteLinks,
    } = params;
    const { events, featureFlags } = snapshot;
    const summaryStats = this.computeSummaryStats(snapshot);
    const expandedTypes: HostReportType[] = [];

    for (const rt of reportTypes) {
      if (rt === 'COMPLETE') {
        expandedTypes.push('SUMMARY', 'MASTER_GUEST_LIST', 'RSVP');
        if (featureFlags.hasFunctions && (featureFlags.collectFunctionAttendance || summaryStats.functionAttendance.some((f) => f.isCollected))) {
          expandedTypes.push('FUNCTION_ATTENDANCE');
        }
        if (featureFlags.collectTravelInfo) expandedTypes.push('TRAVEL');
        if (featureFlags.collectHospitality) expandedTypes.push('HOSPITALITY');
        expandedTypes.push('PENDING_RSVP', 'DECLINED_RSVP');
      } else {
        expandedTypes.push(rt);
      }
    }

    const uniqueTypes = Array.from(new Set(expandedTypes));
    const tables: BuiltReportTable[] = [];

    for (const type of uniqueTypes) {
      if (type === 'SUMMARY') {
        const primaryEvent = events[0];
        const tz = primaryEvent?.timezone || 'Asia/Kolkata';
        const rows: Array<Record<string, unknown>> = [
          { metric: 'Event Name', value: events.length === 1 ? primaryEvent.title : `All Authorised Events (${events.length})` },
          { metric: 'Event Type', value: events.length === 1 ? primaryEvent.eventType : 'Mixed' },
          { metric: 'Host / Family Name', value: events.length === 1 ? primaryEvent.hostNames : 'Multiple Hosts' },
          {
            metric: 'Main Event Date',
            value: events.length === 1 ? this.formatInTimezone(primaryEvent.mainEventDate || primaryEvent.startDate, tz) : 'Various',
          },
          {
            metric: 'Venue',
            value:
              events.length === 1
                ? [primaryEvent.primaryVenueName, primaryEvent.city].filter(Boolean).join(', ') || 'Not Provided'
                : 'Multiple Venues',
          },
          { metric: 'Configured Functions', value: summaryStats.functionAttendance.map((f) => f.title).join(', ') || 'None' },
          { metric: 'Total Invited Households', value: summaryStats.totalInvitedHouseholds },
          {
            metric: 'Total Invited Individuals',
            value: summaryStats.totalInvitedIndividuals ?? 'Not Provided',
          },
          { metric: 'Accepted RSVPs', value: summaryStats.acceptedRsvps },
          { metric: 'Declined RSVPs', value: summaryStats.declinedRsvps },
          { metric: 'Pending RSVPs', value: summaryStats.pendingRsvps },
          { metric: 'RSVP Response Rate', value: `${summaryStats.rsvpResponseRate}%` },
          { metric: 'Confirmed Adults', value: summaryStats.confirmedAdults },
          { metric: 'Confirmed Children', value: summaryStats.confirmedChildren },
          { metric: 'Total Expected Attendees', value: summaryStats.totalExpectedAttendees },
          ...(featureFlags.collectTravelInfo
            ? [{ metric: 'Guests with Travel Details', value: summaryStats.guestsWithTravel ?? 0 }]
            : []),
          ...(featureFlags.collectHospitality
            ? [
                { metric: 'Guests Requiring Pickup/Drop', value: summaryStats.pickupRequired ?? 0 },
                { metric: 'Guests Requiring Accommodation', value: summaryStats.accommodationRequired ?? 0 },
              ]
            : []),
          { metric: 'Report Generated At', value: this.formatInTimezone(new Date(), tz, true) },
        ];
        tables.push({
          reportType: 'SUMMARY',
          sheetName: 'Event Summary',
          title: 'Event Summary Report',
          orientation: 'portrait',
          columns: [
            { key: 'metric', label: 'Metric', type: 'text', width: 32 },
            { key: 'value', label: 'Value', type: 'text', width: 48 },
          ],
          rows,
        });
      } else if (type === 'MASTER_GUEST_LIST') {
        const allCols = this.getAvailableCustomColumns(featureFlags);
        const masterCols = allCols.filter((c) => {
          if (!includeContactDetails && (c.key === 'email' || c.key === 'phone')) return false;
          if (!includeInviteLinks && c.key === 'inviteLink') return false;
          return [
            'guestId',
            'guestName',
            'householdName',
            'email',
            'phone',
            'invitedCount',
            'invitationStatus',
            'rsvpStatus',
            'adultsCount',
            'childrenCount',
            'confirmedAttendees',
            'functionAttendance',
            'transportMode',
            'arrivalDate',
            'arrivalTime',
            'travelDetails',
            'pickupAssistance',
            'accommodation',
            'guestMessage',
            'respondedAt',
            'rsvpUpdatedAt',
            'inviteLink',
          ].includes(c.key);
        });
        const projected = filteredHouseholds.map((h) =>
          this.buildHouseholdProjectedRow(h, featureFlags, includeContactDetails, includeInviteLinks),
        );
        const totalAdults = filteredHouseholds.reduce(
          (s, h) => s + (h.rsvp?.status === RsvpStatus.ACCEPTED ? h.rsvp.adultsCount : 0),
          0,
        );
        const totalChildren = filteredHouseholds.reduce(
          (s, h) => s + (h.rsvp?.status === RsvpStatus.ACCEPTED ? h.rsvp.childrenCount : 0),
          0,
        );
        tables.push({
          reportType: 'MASTER_GUEST_LIST',
          sheetName: 'Master Guest List',
          title: 'Master Guest List Report',
          orientation: 'landscape',
          columns: masterCols,
          rows: projected,
          totals: {
            guestName: `Total Households: ${filteredHouseholds.length}`,
            adultsCount: totalAdults,
            childrenCount: totalChildren,
            confirmedAttendees: totalAdults + totalChildren,
          },
        });
      } else if (type === 'RSVP') {
        const cols: ReportColumn[] = [
          { key: 'householdName', label: 'Guest / Family Name', type: 'text', width: 26 },
          { key: 'rsvpStatus', label: 'RSVP Status', type: 'text', width: 15 },
          { key: 'adultsCount', label: 'Adults Attending', type: 'number', width: 15 },
          { key: 'childrenCount', label: 'Children Attending', type: 'number', width: 16 },
          { key: 'confirmedAttendees', label: 'Total Confirmed', type: 'number', width: 16 },
          ...(featureFlags.hasFunctions
            ? [{ key: 'functionAttendance', label: 'Function Attendance', type: 'text' as const, width: 30 }]
            : []),
          { key: 'guestMessage', label: 'Guest Notes', type: 'text', width: 28 },
          { key: 'respondedAt', label: 'RSVP Submission Date', type: 'date', width: 20 },
          { key: 'rsvpUpdatedAt', label: 'Last Updated Date', type: 'date', width: 20 },
          { key: 'responseSource', label: 'Response Source', type: 'text', width: 18 },
        ];
        const rows = filteredHouseholds.map((h) =>
          this.buildHouseholdProjectedRow(h, featureFlags, includeContactDetails, includeInviteLinks),
        );
        tables.push({
          reportType: 'RSVP',
          sheetName: 'RSVP Responses',
          title: 'RSVP Responses Report',
          orientation: 'landscape',
          columns: cols,
          rows,
          totals: {
            householdName: `Households: ${filteredHouseholds.length}`,
            adultsCount: summaryStats.confirmedAdults,
            childrenCount: summaryStats.confirmedChildren,
            confirmedAttendees: summaryStats.totalExpectedAttendees,
          },
        });
      } else if (type === 'FUNCTION_ATTENDANCE') {
        const fnRows: Array<Record<string, unknown>> = [];
        for (const ev of events) {
          const tz = ev.timezone || 'Asia/Kolkata';
          const cfg = normalizeGuestExperienceConfig(
        ev.guestExperienceConfig && typeof ev.guestExperienceConfig === 'object'
          ? (ev.guestExperienceConfig as Record<string, unknown>)
          : null,
        ev.eventType,
      ).rsvp;
          const evHouseholds = filteredHouseholds.filter((h) => h.eventId === ev.id);

          for (const fn of ev.functions) {
            const attendingRows = evHouseholds.filter(
              (h) =>
                h.rsvp?.status === RsvpStatus.ACCEPTED &&
                h.rsvp.functionRsvps.some((fr) => fr.functionId === fn.id && fr.attending),
            );
            const hasAnyRecorded = evHouseholds.some((h) =>
              h.rsvp?.functionRsvps.some((fr) => fr.functionId === fn.id),
            );

            if (!cfg.collectFunctionAttendance && !hasAnyRecorded) {
              fnRows.push({
                functionName: fn.title,
                functionDate: this.formatInTimezone(fn.functionDate, tz),
                functionTime: fn.startTime,
                functionVenue: fn.venueName || 'Not Provided',
                householdName: 'Function-wise attendance unavailable (not collected)',
                adultsCount: 'Not Provided',
                childrenCount: 'Not Provided',
                totalAttendees: 'Not Provided',
              });
              continue;
            }

            if (attendingRows.length === 0) {
              fnRows.push({
                functionName: fn.title,
                functionDate: this.formatInTimezone(fn.functionDate, tz),
                functionTime: fn.startTime,
                functionVenue: fn.venueName || 'Not Provided',
                householdName: 'No confirmed attendees yet',
                adultsCount: 0,
                childrenCount: 0,
                totalAttendees: 0,
              });
            } else {
              for (const h of attendingRows) {
                const fr = h.rsvp!.functionRsvps.find((x) => x.functionId === fn.id)!;
                const hasSplit = fr.adultsCount > 0 || fr.childrenCount > 0;
                const adults = hasSplit ? fr.adultsCount : h.rsvp!.adultsCount;
                const children = hasSplit ? fr.childrenCount : h.rsvp!.childrenCount;
                fnRows.push({
                  functionName: fn.title,
                  functionDate: this.formatInTimezone(fn.functionDate, tz),
                  functionTime: fn.startTime,
                  functionVenue: fn.venueName || 'Not Provided',
                  householdName: h.householdName,
                  adultsCount: adults,
                  childrenCount: children,
                  totalAttendees: adults + children,
                });
              }
            }
          }
        }
        tables.push({
          reportType: 'FUNCTION_ATTENDANCE',
          sheetName: 'Function-wise Attendance',
          title: 'Function-wise Attendance Report',
          orientation: 'landscape',
          columns: [
            { key: 'functionName', label: 'Function Name', type: 'text', width: 22 },
            { key: 'functionDate', label: 'Function Date', type: 'date', width: 16 },
            { key: 'functionTime', label: 'Function Time', type: 'text', width: 14 },
            { key: 'functionVenue', label: 'Function Venue', type: 'text', width: 24 },
            { key: 'householdName', label: 'Guest / Family Name', type: 'text', width: 28 },
            { key: 'adultsCount', label: 'Adults', type: 'number', width: 12 },
            { key: 'childrenCount', label: 'Children', type: 'number', width: 12 },
            { key: 'totalAttendees', label: 'Total Expected', type: 'number', width: 15 },
          ],
          rows: fnRows,
        });
      } else if (type === 'TRAVEL') {
        const travelCols: ReportColumn[] = [
          { key: 'householdName', label: 'Guest / Family Name', type: 'text', width: 26 },
          { key: 'rsvpStatus', label: 'RSVP Status', type: 'text', width: 14 },
          ...(featureFlags.collectTransportMode
            ? [{ key: 'transportMode', label: 'Transport Mode', type: 'text' as const, width: 16 }]
            : []),
          ...(featureFlags.collectArrivalDate
            ? [{ key: 'arrivalDate', label: 'Arrival Date', type: 'date' as const, width: 16 }]
            : []),
          ...(featureFlags.collectArrivalTime
            ? [{ key: 'arrivalTime', label: 'Approximate Arrival Time', type: 'text' as const, width: 20 }]
            : []),
          ...(featureFlags.collectFlightDetails || featureFlags.collectTrainDetails
            ? [{ key: 'carrierDetails', label: 'Flight / Train Details', type: 'text' as const, width: 24 }]
            : []),
          ...(featureFlags.collectAdditionalTravelDetails
            ? [{ key: 'additionalTravel', label: 'Additional Travel Details', type: 'text' as const, width: 28 }]
            : []),
          ...(featureFlags.collectGroupName || featureFlags.allowMultipleTravelGroups
            ? [{ key: 'groupLabel', label: 'Travel Group', type: 'text' as const, width: 20 }]
            : []),
          ...(featureFlags.collectTravellerCount
            ? [{ key: 'travellersCount', label: 'Number of Travellers', type: 'number' as const, width: 18 }]
            : []),
          ...(featureFlags.collectHospitality && (featureFlags.collectPickupRequired || featureFlags.collectDropRequired)
            ? [{ key: 'pickupAssistance', label: 'Pickup Assistance', type: 'text' as const, width: 22 }]
            : []),
        ];

        const travelRows: Array<Record<string, unknown>> = [];
        if (featureFlags.collectTravelInfo) {
          for (const h of filteredHouseholds) {
            if (!h.rsvp) continue;
            const tz = h.event?.timezone || 'Asia/Kolkata';
            const groups = Array.isArray(h.rsvp.travelGroups)
              ? (h.rsvp.travelGroups as Array<{
                  label?: string;
                  travellersCount?: number;
                  transportMode?: string;
                  arrivalDate?: string;
                  arrivalTime?: string;
                  carrierNumber?: string;
                  departureCity?: string;
                  arrivalPoint?: string;
                  notes?: string;
                }>)
              : [];

            const hasTravel =
              Boolean(h.rsvp.arrivalDate || h.rsvp.arrivalTime || h.rsvp.travelNote || h.rsvp.arrivalUnconfirmed) ||
              groups.length > 0;
            if (!hasTravel) continue;

            const expanded =
              featureFlags.allowMultipleTravelGroups && groups.length > 0
                ? groups
                : [groups[0] || {}];

            for (const g of expanded) {
              const pickupParts: string[] = [];
              if (h.rsvp.needsPickup) pickupParts.push('Pickup');
              if (h.rsvp.needsDrop) pickupParts.push('Drop');
              travelRows.push({
                householdName: h.householdName,
                rsvpStatus: h.rsvp.status,
                transportMode: g.transportMode || 'Not Provided',
                arrivalDate: h.rsvp.arrivalUnconfirmed
                  ? 'Unconfirmed'
                  : g.arrivalDate
                    ? this.formatInTimezone(g.arrivalDate, tz)
                    : h.rsvp.arrivalDate
                      ? this.formatInTimezone(h.rsvp.arrivalDate, tz)
                      : 'Not Provided',
                arrivalTime: g.arrivalTime || h.rsvp.arrivalTime || 'Not Provided',
                carrierDetails: [g.carrierNumber, g.departureCity, g.arrivalPoint].filter(Boolean).join(' • ') || 'Not Provided',
                additionalTravel: g.notes || h.rsvp.travelNote || 'Not Provided',
                groupLabel: g.label || 'Not Provided',
                travellersCount: typeof g.travellersCount === 'number' ? g.travellersCount : 'Not Provided',
                pickupAssistance: pickupParts.length ? pickupParts.join(' & ') : 'No',
              });
            }
          }
        }

        tables.push({
          reportType: 'TRAVEL',
          sheetName: 'Travel Details',
          title: 'Guest Travel Report',
          orientation: 'landscape',
          columns: travelCols,
          rows: travelRows,
          notes: featureFlags.collectTravelInfo
            ? undefined
            : ['Travel information collection is disabled in Event Settings.'],
        });
      } else if (type === 'HOSPITALITY') {
        const hospCols: ReportColumn[] = [
          { key: 'householdName', label: 'Guest / Family Name', type: 'text', width: 26 },
          { key: 'confirmedAttendees', label: 'Confirmed Attendees', type: 'number', width: 16 },
          ...(featureFlags.collectAccommodation
            ? [{ key: 'accommodation', label: 'Accommodation Required', type: 'text' as const, width: 20 }]
            : []),
          ...(featureFlags.collectCheckInDate
            ? [{ key: 'checkInDate', label: 'Check-In Date', type: 'date' as const, width: 16 }]
            : []),
          ...(featureFlags.collectCheckOutDate
            ? [{ key: 'checkOutDate', label: 'Check-Out Date', type: 'date' as const, width: 16 }]
            : []),
          ...(featureFlags.collectPickupRequired || featureFlags.collectDropRequired
            ? [{ key: 'pickupAssistance', label: 'Pickup / Drop Assistance', type: 'text' as const, width: 24 }]
            : []),
          ...(featureFlags.collectHospitalityNotes || featureFlags.collectSpecialRequests
            ? [{ key: 'hospitalityNotes', label: 'Hospitality & Special Notes', type: 'text' as const, width: 32 }]
            : []),
        ];

        const hospRows = featureFlags.collectHospitality
          ? filteredHouseholds
              .filter(
                (h) =>
                  h.rsvp &&
                  (h.rsvp.needsAccommodation ||
                    h.rsvp.needsPickup ||
                    h.rsvp.needsDrop ||
                    h.rsvp.checkInDate ||
                    h.rsvp.hospitalityNotes ||
                    h.rsvp.specialArrangements),
              )
              .map((h) =>
                this.buildHouseholdProjectedRow(h, featureFlags, includeContactDetails, includeInviteLinks),
              )
          : [];

        tables.push({
          reportType: 'HOSPITALITY',
          sheetName: 'Hospitality Details',
          title: 'Guest Hospitality Report',
          orientation: 'landscape',
          columns: hospCols,
          rows: hospRows,
          notes: featureFlags.collectHospitality
            ? undefined
            : ['Hospitality information collection is disabled in Event Settings.'],
        });
      } else if (type === 'PENDING_RSVP') {
        const pendingHouseholds = filteredHouseholds.filter(
          (h) => !h.rsvp || h.rsvp.status === RsvpStatus.PENDING,
        );
        const cols: ReportColumn[] = [
          { key: 'guestName', label: 'Guest Name', type: 'text', width: 24 },
          { key: 'householdName', label: 'Family Name', type: 'text', width: 26 },
          ...(includeContactDetails
            ? [
                { key: 'phone', label: 'Mobile', type: 'text' as const, width: 18 },
                { key: 'email', label: 'Email', type: 'text' as const, width: 26 },
              ]
            : []),
          { key: 'invitationStatus', label: 'Invitation Status', type: 'text', width: 18 },
          { key: 'invitationSharedAt', label: 'Invitation Shared Date', type: 'date', width: 20 },
          { key: 'rsvpStatus', label: 'RSVP Status', type: 'text', width: 14 },
          { key: 'lastOpenedAt', label: 'Last Activity', type: 'date', width: 20 },
          ...(includeInviteLinks
            ? [{ key: 'inviteLink', label: 'Personalised Invitation Link', type: 'text' as const, width: 42 }]
            : []),
        ];
        tables.push({
          reportType: 'PENDING_RSVP',
          sheetName: 'Pending RSVP',
          title: 'Pending RSVP Follow-Up Report',
          orientation: 'landscape',
          columns: cols,
          rows: pendingHouseholds.map((h) =>
            this.buildHouseholdProjectedRow(h, featureFlags, includeContactDetails, includeInviteLinks),
          ),
        });
      } else if (type === 'DECLINED_RSVP') {
        const declinedHouseholds = filteredHouseholds.filter(
          (h) => h.rsvp?.status === RsvpStatus.DECLINED,
        );
        const cols: ReportColumn[] = [
          { key: 'householdName', label: 'Guest / Family Name', type: 'text', width: 28 },
          { key: 'rsvpStatus', label: 'RSVP Status', type: 'text', width: 15 },
          { key: 'guestMessage', label: 'Decline Reason / Guest Notes', type: 'text', width: 38 },
          { key: 'respondedAt', label: 'Response Date', type: 'date', width: 20 },
        ];
        tables.push({
          reportType: 'DECLINED_RSVP',
          sheetName: 'Declined RSVP',
          title: 'Declined RSVP Report',
          orientation: 'portrait',
          columns: cols,
          rows: declinedHouseholds.map((h) =>
            this.buildHouseholdProjectedRow(h, featureFlags, includeContactDetails, includeInviteLinks),
          ),
        });
      } else if (type === 'CUSTOM') {
        const available = this.getAvailableCustomColumns(featureFlags).filter((c) => {
          if (!includeContactDetails && (c.key === 'email' || c.key === 'phone')) return false;
          if (!includeInviteLinks && c.key === 'inviteLink') return false;
          return true;
        });
        const chosenSet = new Set(
          selectedColumns?.length ? selectedColumns : ['householdName', 'rsvpStatus', 'adultsCount', 'childrenCount', 'confirmedAttendees'],
        );
        const cols = available.filter((c) => chosenSet.has(c.key));
        const finalCols = cols.length > 0 ? cols : available.slice(0, 5);
        tables.push({
          reportType: 'CUSTOM',
          sheetName: 'Custom Report',
          title: 'Custom Host Report',
          orientation: finalCols.length > 5 ? 'landscape' : 'portrait',
          columns: finalCols,
          rows: filteredHouseholds.map((h) =>
            this.buildHouseholdProjectedRow(h, featureFlags, includeContactDetails, includeInviteLinks),
          ),
        });
      } else if (type === 'BUDGET_AND_EXPENSES') {
        const cols: ReportColumn[] = [
          { key: 'eventTitle', label: 'Event', type: 'text', width: 22 },
          { key: 'category', label: 'Category', type: 'text', width: 18 },
          { key: 'title', label: 'Expense Item', type: 'text', width: 28 },
          { key: 'vendorName', label: 'Vendor', type: 'text', width: 22 },
          { key: 'scopeLabel', label: 'Scope / Functions', type: 'text', width: 24 },
          { key: 'status', label: 'Status', type: 'text', width: 16 },
          { key: 'currency', label: 'Currency', type: 'text', width: 10 },
          { key: 'plannedAmount', label: 'Planned', type: 'number', width: 14 },
          { key: 'committedAmount', label: 'Committed', type: 'number', width: 14 },
          { key: 'netPaid', label: 'Net Paid', type: 'number', width: 14 },
          { key: 'outstanding', label: 'Outstanding', type: 'number', width: 14 },
        ];
        const rows = (snapshot.expenses || []).map((exp) => {
          const rec = computeExpenseReconciliation({
            status: exp.status as SharedExpenseStatus,
            plannedAmount: Number(exp.plannedAmount),
            estimatedAmount: Number(exp.estimatedAmount),
            quotedAmount: exp.quotedAmount !== null ? Number(exp.quotedAmount) : null,
            agreedAmount: exp.agreedAmount !== null ? Number(exp.agreedAmount) : null,
            payments: (exp.payments || []).map((p) => ({
              paymentType: p.paymentType as SharedPayType,
              status: p.status as SharedPayStatus,
              amount: Number(p.amount),
            })),
          });
          const scopeLabel =
            exp.scope === 'FUNCTION' && exp.eventFunction?.title
              ? exp.eventFunction.title
              : exp.allocations && exp.allocations.length > 0
                ? exp.allocations.map((a) => `${a.eventFunction?.title}: ${Number(a.allocatedAmount)}`).join('; ')
                : 'Shared Event-Wide';
          return {
            eventTitle: exp.event.title,
            category: exp.category,
            title: exp.title,
            vendorName: exp.eventVendor?.vendorName || 'Unassigned',
            scopeLabel,
            status: exp.status,
            currency: exp.currency,
            plannedAmount: Number(exp.plannedAmount),
            committedAmount: rec.committedAmount,
            netPaid: rec.netPaid,
            outstanding: rec.outstanding,
          };
        });
        tables.push({
          reportType: 'BUDGET_AND_EXPENSES',
          sheetName: 'Budget & Expenses',
          title: 'Budget, Commitments & Payment Ledger Report',
          orientation: 'landscape',
          columns: cols,
          rows,
        });
      }
    }

    return tables;
  }

  async previewReport(userId: string, dto: HostReportPreviewDto) {
    const snapshot = await this.loadSnapshot(
      userId,
      dto.eventId,
      dto.reportType === 'BUDGET_AND_EXPENSES',
    );
    const filteredHouseholds = this.filterAndSortHouseholds(
      snapshot,
      dto.filters,
      dto.sortBy,
      dto.sortOrder,
    );
    const tables = this.buildReportTables({
      reportTypes: [dto.reportType],
      snapshot,
      filteredHouseholds,
      selectedColumns: dto.selectedColumns,
      includeContactDetails: dto.includeContactDetails !== false,
      includeInviteLinks: Boolean(dto.includeInviteLinks),
    });

    const primaryTable = tables[0];
    const limit = dto.previewLimit ?? 50;

    return {
      reportType: dto.reportType,
      title: primaryTable?.title || 'Event Report',
      eventTitle:
        snapshot.events.length === 1
          ? snapshot.events[0].title
          : `All Authorised Events (${snapshot.events.length})`,
      totalMatchingRecords: primaryTable?.rows.length ?? 0,
      columns: primaryTable?.columns ?? [],
      rows: (primaryTable?.rows ?? []).slice(0, limit),
      totals: primaryTable?.totals ?? null,
      notes: primaryTable?.notes ?? [],
      worksheetsIncluded: tables.map((t) => ({
        sheetName: t.sheetName,
        title: t.title,
        recordCount: t.rows.length,
      })),
    };
  }

  async generateReportSnapshotForExport(
    userId: string,
    params: {
      eventId: string;
      reportTypes: HostReportType[];
      scope?: 'filtered' | 'all';
      filters?: HostReportFiltersDto;
      selectedColumns?: string[];
      includeContactDetails?: boolean;
      includeInviteLinks?: boolean;
      sortBy?: HostReportPreviewDto['sortBy'];
      sortOrder?: 'asc' | 'desc';
    },
    format: string,
    ipAddress?: string,
  ) {
    const snapshot = await this.loadSnapshot(
      userId,
      params.eventId,
      params.reportTypes.includes('BUDGET_AND_EXPENSES'),
    );
    const effectiveFilters = params.scope === 'all' ? undefined : params.filters;
    const filteredHouseholds = this.filterAndSortHouseholds(
      snapshot,
      effectiveFilters,
      params.sortBy,
      params.sortOrder,
    );

    const tables = this.buildReportTables({
      reportTypes: params.reportTypes.length ? params.reportTypes : ['COMPLETE'],
      snapshot,
      filteredHouseholds,
      selectedColumns: params.selectedColumns,
      includeContactDetails: params.includeContactDetails !== false,
      includeInviteLinks: Boolean(params.includeInviteLinks),
    });

    const eventNameSlug =
      snapshot.events.length === 1
        ? snapshot.events[0].title.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'Event'
        : 'All_Events';
    const dateStamp = new Date().toISOString().slice(0, 10);
    const labelPart =
      params.reportTypes.includes('COMPLETE') || params.reportTypes.length > 1
        ? 'Complete_Report'
        : `${params.reportTypes[0]}_Report`;

    await this.audit.log({
      actorUserId: userId,
      eventId: snapshot.events.length === 1 ? snapshot.events[0].id : undefined,
      action: 'HOST_REPORT_EXPORTED',
      entityType: 'ReportExport',
      ipAddress,
      metadata: {
        eventId: params.eventId,
        reportTypes: params.reportTypes,
        format,
        scope: params.scope || 'filtered',
        includeContactDetails: params.includeContactDetails !== false,
        includeInviteLinks: Boolean(params.includeInviteLinks),
        worksheetCount: tables.length,
      },
    });

    return {
      snapshot,
      tables,
      baseFilename: `HamaraUtsav_${eventNameSlug}_${labelPart}_${dateStamp}`,
      eventDisplayTitle:
        snapshot.events.length === 1
          ? snapshot.events[0].title
          : `All Authorised Events (${snapshot.events.length})`,
      generatedAt: this.formatInTimezone(
        new Date(),
        snapshot.events[0]?.timezone || 'Asia/Kolkata',
        true,
      ),
    };
  }

  tableToCsv(table: BuiltReportTable): string {
    const header = table.columns.map((c) => escapeCsvCell(c.label)).join(',');
    const lines = table.rows.map((row) =>
      table.columns.map((c) => escapeCsvCell(row[c.key] ?? '')).join(','),
    );
    // UTF-8 BOM ensures Excel and Google Sheets render Hindi & international characters reliably
    return `\uFEFF${[header, ...lines].join('\r\n')}`;
  }
}
