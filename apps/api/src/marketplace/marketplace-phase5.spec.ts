import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  EventVendorStatus,
  MarketplaceEnquiryStatus,
  ProviderListingTier,
  ProviderVerificationStatus,
} from '@prisma/client';
import { formatProviderBadgeState, V2_FEATURE_FLAG_KEYS } from '@utsavly/shared';
import { MarketplaceService } from './marketplace.module';

describe('Phase 5: Service Provider Marketplace & Moderation Invariants', () => {
  const makeService = (prismaOverrides: Record<string, any> = {}) => {
    const prisma = {
      serviceProvider: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      providerVerificationDoc: { findFirst: jest.fn() },
      marketplaceEnquiry: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      event: { findFirst: jest.fn() },
      eventVendor: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
      user: { findUnique: jest.fn() },
      $transaction: jest.fn(),
      ...prismaOverrides,
    } as any;
    const audit = { log: jest.fn().mockResolvedValue(undefined) } as any;
    const subscriptions = {
      isFeatureEnabled: jest.fn().mockResolvedValue(false),
    } as any;
    return { service: new MarketplaceService(prisma, audit, subscriptions), prisma };
  };

  it('registers v2.marketplace feature flag and decouples Sponsored from Verified', () => {
    expect(V2_FEATURE_FLAG_KEYS.MARKETPLACE).toBe('v2.marketplace');
    const sponsoredOnly = formatProviderBadgeState({
      verificationStatus: ProviderVerificationStatus.PENDING,
      isSponsored: true,
    });
    expect(sponsoredOnly.isVerified).toBe(false);
    expect(sponsoredOnly.isSponsored).toBe(true);
    expect(sponsoredOnly.sponsoredLabel).toBe('Sponsored');
  });

  it('rejects publishing a SUSPENDED provider & forces isPublished=false on suspend', async () => {
    const { service, prisma } = makeService();
    prisma.serviceProvider.findFirst.mockResolvedValue({
      id: 'prov-1',
      verificationStatus: ProviderVerificationStatus.PENDING,
      isPublished: true,
      isSponsored: false,
      listingTier: ProviderListingTier.FREE,
    });
    prisma.serviceProvider.update.mockImplementation(async (args: any) => args.data);

    await expect(
      service.moderateProvider('11111111-1111-4111-8111-111111111111', 'admin-1', {
        verificationStatus: ProviderVerificationStatus.SUSPENDED,
        isPublished: true,
      }),
    ).rejects.toThrow(BadRequestException);

    const suspended = await service.moderateProvider(
      '11111111-1111-4111-8111-111111111111',
      'admin-1',
      {
        verificationStatus: ProviderVerificationStatus.SUSPENDED,
      },
    );
    expect(suspended.isPublished).toBe(false);
    expect(suspended.verificationStatus).toBe(ProviderVerificationStatus.SUSPENDED);
  });

  it('blocks enquiries targeting SUSPENDED or unpublished providers', async () => {
    const { service, prisma } = makeService();
    prisma.serviceProvider.findFirst.mockResolvedValue({
      id: 'prov-1',
      isPublished: false,
      verificationStatus: ProviderVerificationStatus.SUSPENDED,
    });

    await expect(
      service.createEnquiry({ id: 'org-user-1', email: 'host@example.com' } as any, {
        providerId: 'prov-1',
        eventTitle: 'Wedding Gala',
        eventCity: 'Jaipur',
        requirements: 'Full catering package for 300 guests.',
        shareContactConsent: false,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('withholds organizer contact fields unless explicit shareContactConsent is granted', async () => {
    const { service, prisma } = makeService();
    prisma.serviceProvider.findFirst.mockResolvedValue({
      id: 'prov-1',
      isPublished: true,
      verificationStatus: ProviderVerificationStatus.VERIFIED,
    });
    prisma.user.findUnique.mockResolvedValue({
      fullName: 'Ananya Host',
      email: 'ananya@example.com',
      phone: '+919876543210',
    });
    prisma.marketplaceEnquiry.create.mockImplementation(async (args: any) => ({
      id: 'enq-1',
      ...args.data,
    }));

    const noConsent = await service.createEnquiry(
      { id: 'org-user-1', email: 'ananya@example.com' } as any,
      {
        providerId: 'prov-1',
        eventTitle: 'Sangeet Evening',
        eventCity: 'Jaipur',
        requirements: 'Looking for sound and stage setup.',
        shareContactConsent: false,
        contactPhone: '+919876543210',
      },
    );

    expect(noConsent.shareContactConsent).toBe(false);
    expect(noConsent.organizerContactEmail).toBeNull();
    expect(noConsent.organizerContactPhone).toBeNull();
  });

  it('blocks private KYC doc access & cross-provider enquiry responses', async () => {
    const { service, prisma } = makeService();
    prisma.providerVerificationDoc.findFirst.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      provider: { ownerUserId: 'provider-owner-1' },
      storageKey: 'x/doc.pdf',
    });
    await expect(
      service.readVerificationDocStream(
        '22222222-2222-4222-8222-222222222222',
        'other-user-2',
      ),
    ).rejects.toThrow(ForbiddenException);

    prisma.marketplaceEnquiry.findFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      provider: { id: 'prov-1', ownerUserId: 'provider-owner-1' },
    });
    await expect(
      service.respondToEnquiry(
        '33333333-3333-4333-8333-333333333333',
        'other-provider-2',
        { status: MarketplaceEnquiryStatus.ACCEPTED },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('links selected enquiry to EventVendor without duplicating or auto-creating Expense commitments', async () => {
    const enquiryId = '44444444-4444-4444-8444-444444444444';
    const eventId = '55555555-5555-4555-8555-555555555555';
    const txMock = {
      eventVendor: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'ev-vendor-1',
          eventId,
          marketplaceProviderId: 'prov-1',
          status: EventVendorStatus.SHORTLISTED,
          quotedAmount: null,
          agreedAmount: null,
          contractNotes: null,
        }),
        update: jest.fn().mockResolvedValue({
          id: 'ev-vendor-1',
          eventId,
          marketplaceProviderId: 'prov-1',
          status: EventVendorStatus.QUOTED,
          quotedAmount: 175000,
          agreedAmount: null,
        }),
        create: jest.fn(),
      },
      marketplaceEnquiry: {
        update: jest.fn().mockResolvedValue({
          id: enquiryId,
          status: MarketplaceEnquiryStatus.SELECTED,
          linkedEventVendorId: 'ev-vendor-1',
        }),
      },
    };

    const { service, prisma } = makeService({
      marketplaceEnquiry: {
        findFirst: jest.fn().mockResolvedValue({
          id: enquiryId,
          organizerUserId: 'host-1',
          providerId: 'prov-1',
          quotedAmountInr: 175000,
          quoteCurrency: 'INR',
          quoteScope: 'Full Mandap Decor',
          provider: {
            id: 'prov-1',
            businessName: 'Jaipur Floral Studio',
            categories: ['Decoration & Floral'],
            contactName: 'Rohan',
            contactEmail: 'rohan@floral.test',
            contactPhone: '9999999999',
            primaryCity: 'Jaipur',
          },
        }),
      },
      event: {
        findFirst: jest.fn().mockResolvedValue({
          id: eventId,
          ownerId: 'host-1',
          organizationId: null,
          members: [],
        }),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    });

    const out = await service.selectEnquiryForEvent(enquiryId, 'host-1', { eventId });
    expect(out.deduplicated).toBe(true);
    expect(txMock.eventVendor.create).not.toHaveBeenCalled();
    expect(txMock.eventVendor.update).toHaveBeenCalledTimes(1);
    expect(out.enquiry.status).toBe(MarketplaceEnquiryStatus.SELECTED);
  });
});
