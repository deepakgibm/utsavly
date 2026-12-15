import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InvitationStatus, RsvpStatus } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import { HostReportsExporterService } from './host-reports-exporter.service';
import { HostReportsService, sanitizeSpreadsheetValue } from './host-reports.service';

describe('HostReportsService & HostReportsExporterService', () => {
  const makeFixture = (options?: {
    collectTravel?: boolean;
    collectHospitality?: boolean;
    collectFunctionAttendance?: boolean;
    allowMultipleTravelGroups?: boolean;
  }) => {
    const collectTravel = options?.collectTravel ?? true;
    const collectHospitality = options?.collectHospitality ?? true;
    const collectFunctionAttendance = options?.collectFunctionAttendance ?? true;
    const allowMultipleTravelGroups = options?.allowMultipleTravelGroups ?? true;

    const evId = '11111111-1111-4111-8111-111111111111';
    const fnId = '22222222-2222-4222-8222-222222222222';
    const sampleEvent = {
      id: evId,
      ownerId: 'host-1',
      eventType: 'WEDDING',
      slug: 'aarav-meera',
      title: 'Aarav & Meera Wedding',
      hostNames: 'Kapoor & Sharma Families',
      mainEventDate: new Date('2027-01-18T10:00:00.000Z'),
      startDate: new Date('2027-01-16T10:00:00.000Z'),
      endDate: new Date('2027-01-19T18:00:00.000Z'),
      timezone: 'Asia/Kolkata',
      city: 'Jaipur',
      primaryVenueName: 'Rambagh Palace',
      guestExperienceConfig: {
        sections: {
          showFunctions: true,
          showTravel: collectTravel,
          showHospitality: collectHospitality,
        },
        rsvp: {
          collectAttendance: true,
          collectAdultCount: true,
          collectChildCount: true,
          collectFunctionAttendance,
          collectTravelInfo: collectTravel,
          collectArrivalDate: collectTravel,
          collectArrivalTime: collectTravel,
          collectTransportMode: collectTravel,
          collectFlightDetails: collectTravel,
          collectTrainDetails: collectTravel,
          collectAdditionalTravelDetails: collectTravel,
          collectGroupName: allowMultipleTravelGroups,
          collectTravellerCount: allowMultipleTravelGroups,
          allowMultipleTravelGroups,
          collectHospitality,
          collectAccommodation: collectHospitality,
          collectCheckInDate: collectHospitality,
          collectCheckOutDate: collectHospitality,
          collectPickupRequired: collectHospitality,
          collectDropRequired: collectHospitality,
          collectHospitalityNotes: collectHospitality,
          collectSpecialRequests: collectHospitality,
        },
      },
      members: [],
      functions: [
        {
          id: fnId,
          eventId: evId,
          title: 'Sangeet Night',
          functionDate: new Date('2027-01-17T18:00:00.000Z'),
          startTime: '19:00',
          venueName: 'Palace Courtyard',
        },
      ],
    };

    const households = [
      {
        id: 'hh-1',
        eventId: evId,
        householdName: 'शर्मा परिवार (Sharma Family)',
        primaryContactName: 'Rajesh Sharma',
        email: 'sharma@example.com',
        phone: '+919800000001',
        familySide: 'Bride',
        guestGroup: 'Close Family',
        maxAttendees: 4,
        invitationStatus: InvitationStatus.RESPONDED,
        inviteSlug: 'sharma-family',
        tokenIssuedAt: new Date('2026-12-01T10:00:00.000Z'),
        lastOpenedAt: new Date('2026-12-02T10:00:00.000Z'),
        updatedAt: new Date('2026-12-03T10:00:00.000Z'),
        members: [
          { id: 'm-1', fullName: 'Rajesh Sharma', isChild: false },
          { id: 'm-2', fullName: 'Sunita Sharma', isChild: false },
        ],
        deliveries: [{ status: 'SENT', createdAt: new Date('2026-12-01T11:00:00.000Z'), channel: 'WHATSAPP' }],
        rsvp: {
          id: 'rsvp-1',
          status: RsvpStatus.ACCEPTED,
          adultsCount: 2,
          childrenCount: 1,
          guestMessage: '=SUM(A1:A2) Excited to join!',
          submittedByGuest: true,
          lastModifiedBy: null,
          respondedAt: new Date('2026-12-03T09:00:00.000Z'),
          updatedAt: new Date('2026-12-03T09:00:00.000Z'),
          arrivalDate: new Date('2027-01-16T00:00:00.000Z'),
          arrivalTime: '14:30',
          arrivalUnconfirmed: false,
          travelNote: 'Arriving via Indigo 6E-212',
          travelGroups: [
            {
              id: 'tg-1',
              label: 'Flight Group A',
              travellersCount: 2,
              transportMode: 'FLIGHT',
              carrierNumber: '6E-212',
              departureCity: 'Delhi',
            },
            {
              id: 'tg-2',
              label: 'Car Group B',
              travellersCount: 1,
              transportMode: 'CAR',
            },
          ],
          needsAccommodation: true,
          checkInDate: new Date('2027-01-16T00:00:00.000Z'),
          checkOutDate: new Date('2027-01-19T00:00:00.000Z'),
          needsPickup: true,
          needsDrop: false,
          pickupLocation: 'Jaipur Airport T2',
          hospitalityNotes: 'Ground floor room preferred',
          specialArrangements: null,
          departureMode: null,
          functionRsvps: collectFunctionAttendance
            ? [
                {
                  functionId: fnId,
                  attending: true,
                  adultsCount: 2,
                  childrenCount: 1,
                  eventFunction: {
                    id: fnId,
                    title: 'Sangeet Night',
                    functionDate: new Date('2027-01-17T18:00:00.000Z'),
                    startTime: '19:00',
                    venueName: 'Palace Courtyard',
                  },
                },
              ]
            : [],
        },
      },
      {
        id: 'hh-2',
        eventId: evId,
        householdName: 'Verma Household',
        primaryContactName: 'Amit Verma',
        email: 'verma@example.com',
        phone: '+919800000002',
        familySide: 'Groom',
        guestGroup: 'Friends',
        maxAttendees: 2,
        invitationStatus: InvitationStatus.SENT,
        inviteSlug: 'verma-household',
        tokenIssuedAt: new Date('2026-12-01T10:00:00.000Z'),
        lastOpenedAt: null,
        updatedAt: new Date('2026-12-01T10:00:00.000Z'),
        members: [],
        deliveries: [],
        rsvp: null,
      },
      {
        id: 'hh-3',
        eventId: evId,
        householdName: 'Patel Family',
        primaryContactName: 'Neha Patel',
        email: 'neha@example.com',
        phone: null,
        familySide: 'Bride',
        guestGroup: 'Friends',
        maxAttendees: 3,
        invitationStatus: InvitationStatus.RESPONDED,
        inviteSlug: 'patel-family',
        tokenIssuedAt: new Date('2026-12-01T10:00:00.000Z'),
        lastOpenedAt: new Date('2026-12-02T10:00:00.000Z'),
        updatedAt: new Date('2026-12-04T10:00:00.000Z'),
        members: [],
        deliveries: [],
        rsvp: {
          id: 'rsvp-3',
          status: RsvpStatus.DECLINED,
          adultsCount: 0,
          childrenCount: 0,
          guestMessage: 'Prior travel commitment',
          submittedByGuest: true,
          lastModifiedBy: null,
          respondedAt: new Date('2026-12-04T10:00:00.000Z'),
          updatedAt: new Date('2026-12-04T10:00:00.000Z'),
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
          departureMode: null,
          functionRsvps: [],
        },
      },
    ];

    const prisma: any = {
      event: {
        findMany: jest.fn(async (args: any) => {
          if (args?.where?.id && args.where.id !== evId) return [];
          return [sampleEvent];
        }),
      },
      guestHousehold: {
        findMany: jest.fn().mockResolvedValue(households),
      },
      $transaction: jest.fn(async (cb: any) => cb(prisma)),
    };

    const config = { get: jest.fn().mockReturnValue('https://hamarautsav.com') } as unknown as ConfigService;
    const audit = { log: jest.fn() } as any;
    const service = new HostReportsService(prisma, config, audit);
    const exporter = new HostReportsExporterService();

    return { service, exporter, prisma, audit, evId, fnId };
  };

  it('rejects unauthorised cross-user event access with ForbiddenException', async () => {
    const { service } = makeFixture();
    await expect(
      service.resolveAuthorisedEvents('host-1', '99999999-9999-4999-8999-999999999999'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('consolidates Master Guest List without duplicate rows across multiple travel groups', async () => {
    const { service, evId } = makeFixture();
    const preview = await service.previewReport('host-1', {
      eventId: evId,
      reportType: 'MASTER_GUEST_LIST',
      includeContactDetails: true,
      includeInviteLinks: true,
    });

    expect(preview.totalMatchingRecords).toBe(3);
    expect(preview.rows[0].householdName).toContain('Patel Family');
    const sharmaRow = preview.rows.find((r) => String(r.householdName).includes('Sharma'));
    expect(sharmaRow?.confirmedAttendees).toBe(3);
    expect(sharmaRow?.inviteLink).toBe('https://hamarautsav.com/e/aarav-meera/sharma-family');
  });

  it('separates Pending RSVP and Declined RSVP strictly without inflating confirmed attendance', async () => {
    const { service, evId } = makeFixture();
    const pending = await service.previewReport('host-1', { eventId: evId, reportType: 'PENDING_RSVP' });
    const declined = await service.previewReport('host-1', { eventId: evId, reportType: 'DECLINED_RSVP' });

    expect(pending.totalMatchingRecords).toBe(1);
    expect(pending.rows[0].householdName).toBe('Verma Household');
    expect(declined.totalMatchingRecords).toBe(1);
    expect(declined.rows[0].householdName).toBe('Patel Family');
  });

  it('omits disabled Travel, Hospitality, and Function worksheets from Complete Event Report', async () => {
    const { service, evId } = makeFixture({
      collectTravel: false,
      collectHospitality: false,
      collectFunctionAttendance: false,
    });

    const meta = await service.getMetadata('host-1', evId);
    expect(meta.summary.guestsWithTravel).toBeNull();
    expect(meta.summary.pickupRequired).toBeNull();
    expect(meta.summary.functionAttendance[0].isCollected).toBe(false);

    const preview = await service.previewReport('host-1', {
      eventId: evId,
      reportType: 'COMPLETE',
    });
    const sheetNames = preview.worksheetsIncluded.map((w) => w.sheetName);
    expect(sheetNames).not.toContain('Travel Details');
    expect(sheetNames).not.toContain('Hospitality Details');
    expect(sheetNames).not.toContain('Function-wise Attendance');
  });

  it('hides contact details and personalised links when privacy flags are disabled', async () => {
    const { service, evId } = makeFixture();
    const preview = await service.previewReport('host-1', {
      eventId: evId,
      reportType: 'MASTER_GUEST_LIST',
      includeContactDetails: false,
      includeInviteLinks: false,
    });
    const colKeys = preview.columns.map((c) => c.key);
    expect(colKeys).not.toContain('email');
    expect(colKeys).not.toContain('phone');
    expect(colKeys).not.toContain('inviteLink');
  });

  it('sanitizes formula injection and exports valid Excel, PDF, and CSV/ZIP buffers with Hindi text', async () => {
    const { service, exporter, evId } = makeFixture();
    expect(sanitizeSpreadsheetValue('=1+1')).toBe("'=1+1");
    expect(sanitizeSpreadsheetValue('+CMD()')).toBe("'+CMD()");

    const exportData = await service.generateReportSnapshotForExport(
      'host-1',
      {
        eventId: evId,
        reportTypes: ['COMPLETE'],
        includeContactDetails: true,
        includeInviteLinks: false,
      },
      'xlsx',
    );

    const xlsxBuf = await exporter.generateExcelBuffer({
      tables: exportData.tables,
      eventDisplayTitle: exportData.eventDisplayTitle,
      generatedAt: exportData.generatedAt,
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(xlsxBuf as any);
    expect(wb.worksheets.map((w) => w.name)).toContain('Master Guest List');
    const masterSheet = wb.getWorksheet('Master Guest List')!;
    const sheetText = JSON.stringify(masterSheet.getSheetValues());
    expect(sheetText).toContain('शर्मा परिवार');
    expect(sheetText).toContain("'=SUM(A1:A2)");

    const pdfBuf = await exporter.generatePdfBuffer({
      tables: exportData.tables.slice(0, 2),
      eventDisplayTitle: exportData.eventDisplayTitle,
      generatedAt: exportData.generatedAt,
    });
    expect(pdfBuf.subarray(0, 4).toString('utf8')).toBe('%PDF');

    const zipBuf = await exporter.generateZipOfCsvs(exportData.tables, (t) => service.tableToCsv(t));
    expect(zipBuf.subarray(0, 2).toString('utf8')).toBe('PK');
  });
});
