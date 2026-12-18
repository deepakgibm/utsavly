-- Phase 5: Service Provider Marketplace (Onboarding, KYC Moderation, Discovery, Consent Enquiries, Quotes & EventVendor Linking)
-- Strictly additive migration. Keeps existing manual vendors, invitations, and subscriptions untouched.

DO $$ BEGIN
  CREATE TYPE "ProviderVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ProviderListingTier" AS ENUM ('FREE', 'FEATURED', 'PRO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "MarketplaceEnquiryStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'QUOTED', 'SELECTED', 'WITHDRAWN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ServiceProvider" (
  "id" UUID NOT NULL,
  "ownerUserId" UUID NOT NULL,
  "businessName" VARCHAR(160) NOT NULL,
  "slug" VARCHAR(80) NOT NULL,
  "contactName" VARCHAR(120) NOT NULL,
  "contactEmail" VARCHAR(160) NOT NULL,
  "contactPhone" VARCHAR(40),
  "primaryCity" VARCHAR(100) NOT NULL,
  "serviceCities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "tagline" VARCHAR(220),
  "description" TEXT,
  "yearsExperience" INTEGER,
  "logoUrl" TEXT,
  "coverImageUrl" TEXT,
  "portfolioUrls" JSONB NOT NULL DEFAULT '[]',
  "isAvailable" BOOLEAN NOT NULL DEFAULT true,
  "availabilityNote" VARCHAR(240),
  "minBudgetInr" DECIMAL(14,2),
  "maxBudgetInr" DECIMAL(14,2),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "verificationStatus" "ProviderVerificationStatus" NOT NULL DEFAULT 'PENDING',
  "verificationNotes" TEXT,
  "verifiedAt" TIMESTAMPTZ(3),
  "verifiedById" UUID,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "isSponsored" BOOLEAN NOT NULL DEFAULT false,
  "listingTier" "ProviderListingTier" NOT NULL DEFAULT 'FREE',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "ServiceProvider_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ServiceProvider_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ServiceProvider_slug_key" ON "ServiceProvider"("slug");
CREATE INDEX IF NOT EXISTS "ServiceProvider_ownerUserId_deletedAt_idx" ON "ServiceProvider"("ownerUserId", "deletedAt");
CREATE INDEX IF NOT EXISTS "ServiceProvider_isPublished_verificationStatus_deletedAt_idx" ON "ServiceProvider"("isPublished", "verificationStatus", "deletedAt");
CREATE INDEX IF NOT EXISTS "ServiceProvider_primaryCity_deletedAt_idx" ON "ServiceProvider"("primaryCity", "deletedAt");

CREATE TABLE IF NOT EXISTS "ProviderServiceItem" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "description" TEXT,
  "startingPriceInr" DECIMAL(14,2),
  "pricingUnit" VARCHAR(60) NOT NULL DEFAULT 'Per Event',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProviderServiceItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProviderServiceItem_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ServiceProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ProviderServiceItem_providerId_isActive_sortOrder_idx" ON "ProviderServiceItem"("providerId", "isActive", "sortOrder");

CREATE TABLE IF NOT EXISTS "ProviderVerificationDoc" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "title" VARCHAR(140) NOT NULL,
  "docType" VARCHAR(40) NOT NULL DEFAULT 'OTHER',
  "fileName" VARCHAR(180) NOT NULL,
  "mimeType" VARCHAR(100) NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "storageKey" VARCHAR(255) NOT NULL,
  "uploadedById" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "ProviderVerificationDoc_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProviderVerificationDoc_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ServiceProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ProviderVerificationDoc_providerId_deletedAt_idx" ON "ProviderVerificationDoc"("providerId", "deletedAt");

CREATE TABLE IF NOT EXISTS "MarketplaceEnquiry" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "organizerUserId" UUID NOT NULL,
  "eventId" UUID,
  "eventTitle" VARCHAR(160) NOT NULL,
  "eventType" "EventTypeSlug" NOT NULL DEFAULT 'WEDDING',
  "eventDate" TIMESTAMPTZ(3),
  "eventCity" VARCHAR(100) NOT NULL,
  "guestEstimate" INTEGER,
  "budgetMinInr" DECIMAL(14,2),
  "budgetMaxInr" DECIMAL(14,2),
  "requirements" TEXT NOT NULL,
  "shareContactConsent" BOOLEAN NOT NULL DEFAULT false,
  "organizerContactName" VARCHAR(120),
  "organizerContactEmail" VARCHAR(160),
  "organizerContactPhone" VARCHAR(40),
  "status" "MarketplaceEnquiryStatus" NOT NULL DEFAULT 'PENDING',
  "providerResponseNote" TEXT,
  "quotedAmountInr" DECIMAL(14,2),
  "quoteCurrency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "quoteScope" TEXT,
  "quoteValidUntil" TIMESTAMPTZ(3),
  "linkedEventVendorId" UUID,
  "respondedAt" TIMESTAMPTZ(3),
  "selectedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MarketplaceEnquiry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MarketplaceEnquiry_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ServiceProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MarketplaceEnquiry_organizerUserId_fkey" FOREIGN KEY ("organizerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "MarketplaceEnquiry_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "MarketplaceEnquiry_providerId_status_createdAt_idx" ON "MarketplaceEnquiry"("providerId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "MarketplaceEnquiry_organizerUserId_createdAt_idx" ON "MarketplaceEnquiry"("organizerUserId", "createdAt");
CREATE INDEX IF NOT EXISTS "MarketplaceEnquiry_eventId_idx" ON "MarketplaceEnquiry"("eventId");

DO $$ BEGIN
  ALTER TABLE "EventVendor" ADD CONSTRAINT "EventVendor_marketplaceProviderId_fkey" FOREIGN KEY ("marketplaceProviderId") REFERENCES "ServiceProvider"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
