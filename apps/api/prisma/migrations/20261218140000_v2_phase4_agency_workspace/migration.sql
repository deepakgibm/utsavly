-- Phase 4: Professional Event Management Workspace (Organizations, Clients, Portfolio, Templates, Client Portal)
-- Strictly additive migration. Personal events (organizationId IS NULL) remain completely unaffected.

DO $$ BEGIN
  CREATE TYPE "OrganizationRole" AS ENUM ('OWNER', 'ADMIN', 'MANAGER', 'COORDINATOR', 'FINANCE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "OrganizationStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "OrganizationMembershipStatus" AS ENUM ('INVITED', 'ACTIVE', 'SUSPENDED', 'REVOKED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AgencyClientStatus" AS ENUM ('PROSPECT', 'ACTIVE', 'COMPLETED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "Organization" (
  "id" UUID NOT NULL,
  "name" VARCHAR(140) NOT NULL,
  "slug" VARCHAR(80) NOT NULL,
  "description" TEXT,
  "website" TEXT,
  "city" VARCHAR(80),
  "brandColor" VARCHAR(20),
  "logoUrl" TEXT,
  "status" "OrganizationStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "Organization_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Organization_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Organization_slug_key" ON "Organization"("slug");
CREATE INDEX IF NOT EXISTS "Organization_status_deletedAt_idx" ON "Organization"("status", "deletedAt");
CREATE INDEX IF NOT EXISTS "Organization_createdById_idx" ON "Organization"("createdById");

CREATE TABLE IF NOT EXISTS "OrganizationMember" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "userId" UUID,
  "invitedEmail" VARCHAR(160) NOT NULL,
  "role" "OrganizationRole" NOT NULL DEFAULT 'COORDINATOR',
  "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" "OrganizationMembershipStatus" NOT NULL DEFAULT 'INVITED',
  "invitedById" UUID,
  "invitedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "acceptedAt" TIMESTAMPTZ(3),
  "revokedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "OrganizationMember_organizationId_invitedEmail_key" ON "OrganizationMember"("organizationId", "invitedEmail");
CREATE INDEX IF NOT EXISTS "OrganizationMember_userId_status_idx" ON "OrganizationMember"("userId", "status");
CREATE INDEX IF NOT EXISTS "OrganizationMember_organizationId_status_idx" ON "OrganizationMember"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "AgencyClient" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "name" VARCHAR(140) NOT NULL,
  "companyName" VARCHAR(140),
  "primaryContactName" VARCHAR(120) NOT NULL,
  "email" VARCHAR(160),
  "phone" VARCHAR(40),
  "city" VARCHAR(80),
  "status" "AgencyClientStatus" NOT NULL DEFAULT 'ACTIVE',
  "requirementsSummary" TEXT,
  "internalNotes" TEXT,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "AgencyClient_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AgencyClient_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AgencyClient_organizationId_deletedAt_status_idx" ON "AgencyClient"("organizationId", "deletedAt", "status");

ALTER TABLE "Event"
  ADD COLUMN IF NOT EXISTS "organizationId" UUID,
  ADD COLUMN IF NOT EXISTS "clientId" UUID,
  ADD COLUMN IF NOT EXISTS "leadManagerId" UUID;

DO $$ BEGIN
  ALTER TABLE "Event" ADD CONSTRAINT "Event_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Event" ADD CONSTRAINT "Event_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "AgencyClient"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Event" ADD CONSTRAINT "Event_leadManagerId_fkey" FOREIGN KEY ("leadManagerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS "Event_organizationId_deletedAt_idx" ON "Event"("organizationId", "deletedAt");
CREATE INDEX IF NOT EXISTS "Event_clientId_idx" ON "Event"("clientId");

CREATE TABLE IF NOT EXISTS "AgencyClientDocument" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "clientId" UUID NOT NULL,
  "title" VARCHAR(140) NOT NULL,
  "category" VARCHAR(60),
  "fileName" VARCHAR(180) NOT NULL,
  "mimeType" VARCHAR(100) NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "storageKey" VARCHAR(255) NOT NULL,
  "notes" TEXT,
  "uploadedById" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "AgencyClientDocument_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AgencyClientDocument_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "AgencyClient"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AgencyClientDocument_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AgencyClientDocument_organizationId_clientId_deletedAt_idx" ON "AgencyClientDocument"("organizationId", "clientId", "deletedAt");

CREATE TABLE IF NOT EXISTS "AgencyTemplate" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "name" VARCHAR(140) NOT NULL,
  "description" TEXT,
  "eventType" "EventTypeSlug" NOT NULL DEFAULT 'WEDDING',
  "traditionCode" VARCHAR(40),
  "templatePayload" JSONB NOT NULL DEFAULT '{}',
  "usageCount" INTEGER NOT NULL DEFAULT 0,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "AgencyTemplate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AgencyTemplate_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AgencyTemplate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AgencyTemplate_organizationId_deletedAt_idx" ON "AgencyTemplate"("organizationId", "deletedAt");

CREATE TABLE IF NOT EXISTS "ClientPortalLink" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "clientId" UUID,
  "label" VARCHAR(120) NOT NULL,
  "tokenHash" VARCHAR(64) NOT NULL,
  "tokenLast4" VARCHAR(8) NOT NULL,
  "allowedSections" TEXT[] NOT NULL DEFAULT ARRAY['OVERVIEW', 'FUNCTIONS', 'MILESTONES']::TEXT[],
  "approvedSummaryNote" TEXT,
  "expiresAt" TIMESTAMPTZ(3),
  "isRevoked" BOOLEAN NOT NULL DEFAULT false,
  "revokedAt" TIMESTAMPTZ(3),
  "lastAccessedAt" TIMESTAMPTZ(3),
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClientPortalLink_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ClientPortalLink_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ClientPortalLink_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ClientPortalLink_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "AgencyClient"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "ClientPortalLink_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ClientPortalLink_tokenHash_key" ON "ClientPortalLink"("tokenHash");
CREATE INDEX IF NOT EXISTS "ClientPortalLink_organizationId_eventId_isRevoked_idx" ON "ClientPortalLink"("organizationId", "eventId", "isRevoked");
CREATE INDEX IF NOT EXISTS "ClientPortalLink_tokenHash_idx" ON "ClientPortalLink"("tokenHash");
