-- Hamara Utsav V2.0 Phase 7: Strictly Additive Lead Management & Attribution

ALTER TABLE "ContactInquiry"
  ADD COLUMN IF NOT EXISTS "phone" VARCHAR(40),
  ADD COLUMN IF NOT EXISTS "companyName" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "eventDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "leadType" TEXT NOT NULL DEFAULT 'GENERAL',
  ADD COLUMN IF NOT EXISTS "customerType" TEXT NOT NULL DEFAULT 'INDIVIDUAL',
  ADD COLUMN IF NOT EXISTS "leadSource" TEXT NOT NULL DEFAULT 'WEBSITE',
  ADD COLUMN IF NOT EXISTS "sourcePath" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "utmSource" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "utmMedium" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "utmCampaign" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "utmContent" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "utmTerm" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "leadStatus" TEXT NOT NULL DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS "conversionStatus" TEXT NOT NULL DEFAULT 'NOT_CONVERTED',
  ADD COLUMN IF NOT EXISTS "convertedUserId" UUID,
  ADD COLUMN IF NOT EXISTS "assignedToUserId" UUID,
  ADD COLUMN IF NOT EXISTS "followUpAt" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "duplicateCount" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "lastSubmittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX IF NOT EXISTS "ContactInquiry_leadStatus_createdAt_idx"
  ON "ContactInquiry"("leadStatus", "createdAt");

CREATE INDEX IF NOT EXISTS "ContactInquiry_leadType_customerType_idx"
  ON "ContactInquiry"("leadType", "customerType");

CREATE INDEX IF NOT EXISTS "ContactInquiry_email_leadType_idx"
  ON "ContactInquiry"("email", "leadType");

DO $$ BEGIN
  ALTER TABLE "ContactInquiry"
    ADD CONSTRAINT "ContactInquiry_convertedUserId_fkey"
    FOREIGN KEY ("convertedUserId") REFERENCES "User"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "ContactInquiry"
    ADD CONSTRAINT "ContactInquiry_assignedToUserId_fkey"
    FOREIGN KEY ("assignedToUserId") REFERENCES "User"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "LeadNote" (
  "id" UUID NOT NULL,
  "leadId" UUID NOT NULL,
  "authorUserId" UUID NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LeadNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "LeadNote_leadId_createdAt_idx"
  ON "LeadNote"("leadId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "LeadNote"
    ADD CONSTRAINT "LeadNote_leadId_fkey"
    FOREIGN KEY ("leadId") REFERENCES "ContactInquiry"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "LeadNote"
    ADD CONSTRAINT "LeadNote_authorUserId_fkey"
    FOREIGN KEY ("authorUserId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
