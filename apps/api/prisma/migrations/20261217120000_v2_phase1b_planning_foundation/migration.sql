-- Hamara Utsav V2.0 Phase 1B: Strictly Additive Planning, Function Operations, Manual Vendors & Contact Inbox

-- 1. New Additive Enums
DO $$ BEGIN
  CREATE TYPE "EventOperationalStatus" AS ENUM ('PLANNING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "RequirementStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'ARRANGED', 'NOT_APPLICABLE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "EventVendorStatus" AS ENUM ('SHORTLISTED', 'QUOTED', 'CONFIRMED', 'DECLINED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Extend TaskStatus preserving existing TODO compatibility
ALTER TYPE "TaskStatus" ADD VALUE IF NOT EXISTS 'WAITING_CONFIRMATION';
ALTER TYPE "TaskStatus" ADD VALUE IF NOT EXISTS 'BLOCKED';
ALTER TYPE "TaskStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

-- 3. Additive Columns on EventTemplate, InvitationTheme, Event
ALTER TABLE "EventTemplate"
  ADD COLUMN IF NOT EXISTS "traditionCode" TEXT;

ALTER TABLE "InvitationTheme"
  ADD COLUMN IF NOT EXISTS "traditionCode" TEXT,
  ADD COLUMN IF NOT EXISTS "supportedEventTypes" "EventTypeSlug"[] DEFAULT ARRAY[]::"EventTypeSlug"[];

ALTER TABLE "Event"
  ADD COLUMN IF NOT EXISTS "operationalStatus" "EventOperationalStatus" NOT NULL DEFAULT 'PLANNING',
  ADD COLUMN IF NOT EXISTS "traditionCode" TEXT,
  ADD COLUMN IF NOT EXISTS "country" TEXT DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS "state" TEXT,
  ADD COLUMN IF NOT EXISTS "estimatedGuests" INTEGER,
  ADD COLUMN IF NOT EXISTS "budgetTier" TEXT,
  ADD COLUMN IF NOT EXISTS "isProfessionalEvent" BOOLEAN NOT NULL DEFAULT false;

-- 4. ChecklistTemplate & ChecklistTemplateItem
CREATE TABLE IF NOT EXISTS "ChecklistTemplate" (
  "id" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "eventType" "EventTypeSlug",
  "traditionCode" TEXT,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "ChecklistTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ChecklistTemplate_slug_key" ON "ChecklistTemplate"("slug");

CREATE TABLE IF NOT EXISTS "ChecklistTemplateItem" (
  "id" UUID NOT NULL,
  "templateId" UUID NOT NULL,
  "functionMatchKey" TEXT,
  "category" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "offsetDays" INTEGER NOT NULL,
  "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "ChecklistTemplateItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ChecklistTemplateItem_templateId_sortOrder_idx"
  ON "ChecklistTemplateItem"("templateId", "sortOrder");

DO $$ BEGIN
  ALTER TABLE "ChecklistTemplateItem"
    ADD CONSTRAINT "ChecklistTemplateItem_templateId_fkey"
    FOREIGN KEY ("templateId") REFERENCES "ChecklistTemplate"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 5. Manual EventVendor (no vendor user account required)
CREATE TABLE IF NOT EXISTS "EventVendor" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "eventFunctionId" UUID,
  "marketplaceProviderId" UUID,
  "vendorName" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "contactPerson" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "city" TEXT,
  "status" "EventVendorStatus" NOT NULL DEFAULT 'SHORTLISTED',
  "quotedAmount" DECIMAL(14,2),
  "agreedAmount" DECIMAL(14,2),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "contractNotes" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "EventVendor_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "EventVendor_eventId_deletedAt_idx" ON "EventVendor"("eventId", "deletedAt");
CREATE INDEX IF NOT EXISTS "EventVendor_eventId_category_idx" ON "EventVendor"("eventId", "category");

DO $$ BEGIN
  ALTER TABLE "EventVendor"
    ADD CONSTRAINT "EventVendor_eventId_fkey"
    FOREIGN KEY ("eventId") REFERENCES "Event"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "EventVendor"
    ADD CONSTRAINT "EventVendor_eventFunctionId_fkey"
    FOREIGN KEY ("eventFunctionId") REFERENCES "EventFunction"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 6. Additive Columns on PlanningTask + Explicit Many-to-Many TaskDependency
ALTER TABLE "PlanningTask"
  ADD COLUMN IF NOT EXISTS "eventVendorId" UUID,
  ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "estimatedCost" DECIMAL(14,2),
  ADD COLUMN IF NOT EXISTS "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS "attachments" JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$ BEGIN
  ALTER TABLE "PlanningTask"
    ADD CONSTRAINT "PlanningTask_eventVendorId_fkey"
    FOREIGN KEY ("eventVendorId") REFERENCES "EventVendor"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "TaskDependency" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "taskId" UUID NOT NULL,
  "dependsOnTaskId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TaskDependency_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "TaskDependency_taskId_dependsOnTaskId_key"
  ON "TaskDependency"("taskId", "dependsOnTaskId");
CREATE INDEX IF NOT EXISTS "TaskDependency_eventId_taskId_idx"
  ON "TaskDependency"("eventId", "taskId");
CREATE INDEX IF NOT EXISTS "TaskDependency_dependsOnTaskId_idx"
  ON "TaskDependency"("dependsOnTaskId");

DO $$ BEGIN
  ALTER TABLE "TaskDependency"
    ADD CONSTRAINT "TaskDependency_eventId_fkey"
    FOREIGN KEY ("eventId") REFERENCES "Event"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "TaskDependency"
    ADD CONSTRAINT "TaskDependency_taskId_fkey"
    FOREIGN KEY ("taskId") REFERENCES "PlanningTask"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "TaskDependency"
    ADD CONSTRAINT "TaskDependency_dependsOnTaskId_fkey"
    FOREIGN KEY ("dependsOnTaskId") REFERENCES "PlanningTask"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 7. Private FunctionRequirement
CREATE TABLE IF NOT EXISTS "FunctionRequirement" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "eventFunctionId" UUID NOT NULL,
  "eventVendorId" UUID,
  "category" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" "RequirementStatus" NOT NULL DEFAULT 'NOT_STARTED',
  "isRequired" BOOLEAN NOT NULL DEFAULT true,
  "estimatedCost" DECIMAL(14,2),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "notes" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "FunctionRequirement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "FunctionRequirement_eventId_eventFunctionId_idx"
  ON "FunctionRequirement"("eventId", "eventFunctionId");

DO $$ BEGIN
  ALTER TABLE "FunctionRequirement"
    ADD CONSTRAINT "FunctionRequirement_eventId_fkey"
    FOREIGN KEY ("eventId") REFERENCES "Event"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "FunctionRequirement"
    ADD CONSTRAINT "FunctionRequirement_eventFunctionId_fkey"
    FOREIGN KEY ("eventFunctionId") REFERENCES "EventFunction"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "FunctionRequirement"
    ADD CONSTRAINT "FunctionRequirement_eventVendorId_fkey"
    FOREIGN KEY ("eventVendorId") REFERENCES "EventVendor"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 8. Public Contact Inquiries
CREATE TABLE IF NOT EXISTS "ContactInquiry" (
  "id" UUID NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "eventType" TEXT,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "ipAddress" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "ContactInquiry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ContactInquiry_status_createdAt_idx"
  ON "ContactInquiry"("status", "createdAt");
