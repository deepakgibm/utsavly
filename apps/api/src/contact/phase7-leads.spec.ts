jest.mock('../super-admin/super-admin-firebase.service', () => ({
  SuperAdminFirebaseService: class {},
}));

import { BadRequestException } from '@nestjs/common';
import { ContactService } from './contact.module';
import { SuperAdminService } from '../super-admin/super-admin.service';

describe('Phase 7 — Lead Capture, Attribution & Super Admin Lead Management', () => {
  it('silently ignores bot submissions when honeypot field is non-empty', async () => {
    const prisma: any = {
      contactInquiry: { create: jest.fn(), findFirst: jest.fn() },
      user: { findFirst: jest.fn() },
    };
    const notifications: any = { sendEmail: jest.fn().mockResolvedValue({}) };
    const svc = new ContactService(prisma, notifications);

    const res = await svc.submit({
      fullName: 'Spam Bot',
      email: 'bot@example.com',
      message: 'Buy backlinks now',
      website: 'https://spam.example.com',
    });

    expect(res).toMatchObject({ id: 'accepted', ignored: true });
    expect(prisma.contactInquiry.create).not.toHaveBeenCalled();
    expect(notifications.sendEmail).not.toHaveBeenCalled();
  });

  it('deduplicates repeat submissions with same email and leadType within 24 hours', async () => {
    const prisma: any = {
      user: { findFirst: jest.fn().mockResolvedValue(null) },
      contactInquiry: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'lead-1',
          email: 'priya@example.com',
          leadType: 'DEMO_REQUEST',
          message: 'Interested in a demo',
          status: 'NEW',
          leadStatus: 'NEW',
          conversionStatus: 'NOT_CONVERTED',
          duplicateCount: 1,
          marketingConsent: false,
          createdAt: new Date(),
        }),
        update: jest.fn().mockResolvedValue({
          id: 'lead-1',
          status: 'NEW',
          leadStatus: 'NEW',
          duplicateCount: 2,
          createdAt: new Date(),
        }),
      },
    };
    const notifications: any = { sendEmail: jest.fn().mockResolvedValue({}) };
    const svc = new ContactService(prisma, notifications);

    const res = await svc.submit({
      fullName: 'Priya Sharma',
      email: 'PRIYA@example.com',
      leadType: 'DEMO_REQUEST',
      message: 'Also need multi-day travel tracking',
      marketingConsent: true,
    });

    expect(res).toMatchObject({ id: 'lead-1', deduplicated: true, duplicateCount: 2 });
    expect(prisma.contactInquiry.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'lead-1' },
        data: expect.objectContaining({
          marketingConsent: true,
          duplicateCount: { increment: 1 },
        }),
      }),
    );
  });

  it('rejects invalid eventDate safely with BadRequestException', async () => {
    const prisma: any = {
      user: { findFirst: jest.fn() },
      contactInquiry: { findFirst: jest.fn() },
    };
    const svc = new ContactService(prisma, { sendEmail: jest.fn() } as any);

    await expect(
      svc.submit({
        fullName: 'Arjun',
        email: 'arjun@example.com',
        message: 'Looking for custom cards',
        eventDate: 'not-a-valid-date',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('escapes formula injection cells in Super Admin lead CSV export', async () => {
    const prisma: any = {
      contactInquiry: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: '00000000-0000-4000-8000-000000000001',
            fullName: '=HYPERLINK("http://evil")',
            email: 'lead@example.com',
            phone: '+919820011223',
            companyName: null,
            leadType: 'PARTNER',
            customerType: 'WEDDING_PLANNER',
            eventType: 'Wedding',
            eventDate: null,
            leadStatus: 'NEW',
            conversionStatus: 'NOT_CONVERTED',
            assignedToUser: null,
            followUpAt: null,
            leadSource: 'PARTNER_PAGE',
            sourcePath: '/partners',
            utmSource: 'google',
            utmMedium: 'cpc',
            utmCampaign: 'planners_q4',
            marketingConsent: true,
            duplicateCount: 1,
            createdAt: new Date('2026-12-18T12:00:00.000Z'),
            message: 'Partner inquiry',
          },
        ]),
        count: jest.fn().mockResolvedValue(1),
      },
      user: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const svc = new SuperAdminService(
      prisma,
      { get: jest.fn() } as any,
      { log: jest.fn() } as any,
      { sendEmail: jest.fn() } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const csv = await svc.exportLeadsCsv({});
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"")"`);
    expect(csv).toContain('planners_q4');
  });
});
