-- Phase 6: Durable Background Jobs, Notification Preferences & Reviewable AI Assistant Proposals
-- Strictly additive migration. Keeps all existing workflows and invitations untouched.

DO $$ BEGIN
  CREATE TYPE "BackgroundJobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'RETRYING', 'FAILED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "BackgroundJobType" AS ENUM ('EVENT_REMINDER_DIGEST', 'TASK_DEADLINE_REMINDER', 'RSVP_FOLLOWUP_REMINDER', 'VENDOR_CONFIRMATION_REMINDER', 'PAYMENT_DUE_REMINDER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AiSuggestionType" AS ENUM ('CHECKLIST', 'BUDGET_SCENARIO', 'READINESS_INSIGHT', 'VENDOR_RECOMMENDATION');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AiSuggestionStatus" AS ENUM ('PENDING_REVIEW', 'APPLIED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "BackgroundJob" (
  "id" UUID NOT NULL,
  "eventId" UUID,
  "createdById" UUID,
  "dedupeKey" VARCHAR(180) NOT NULL,
  "jobType" "BackgroundJobType" NOT NULL,
  "channel" "NotificationChannel" NOT NULL DEFAULT 'EMAIL',
  "recipient" VARCHAR(180) NOT NULL,
  "recipientType" VARCHAR(40) NOT NULL DEFAULT 'ORGANIZER',
  "templateKey" VARCHAR(80) NOT NULL,
  "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  "targetInstant" TIMESTAMPTZ(3),
  "offsetHours" INTEGER NOT NULL DEFAULT -24,
  "scheduledFor" TIMESTAMPTZ(3) NOT NULL,
  "nextRunAt" TIMESTAMPTZ(3) NOT NULL,
  "status" "BackgroundJobStatus" NOT NULL DEFAULT 'QUEUED',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 3,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "lastError" TEXT,
  "providerMode" VARCHAR(30) NOT NULL DEFAULT 'DRY_RUN',
  "completedAt" TIMESTAMPTZ(3),
  "cancelledAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BackgroundJob_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BackgroundJob_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "BackgroundJob_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "BackgroundJob_dedupeKey_key" ON "BackgroundJob"("dedupeKey");
CREATE INDEX IF NOT EXISTS "BackgroundJob_status_nextRunAt_idx" ON "BackgroundJob"("status", "nextRunAt");
CREATE INDEX IF NOT EXISTS "BackgroundJob_eventId_status_idx" ON "BackgroundJob"("eventId", "status");

CREATE TABLE IF NOT EXISTS "NotificationPreference" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
  "whatsappEnabled" BOOLEAN NOT NULL DEFAULT true,
  "optedOutAll" BOOLEAN NOT NULL DEFAULT false,
  "quietHoursStart" VARCHAR(10),
  "quietHoursEnd" VARCHAR(10),
  "preferredTz" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  "optedOutAt" TIMESTAMPTZ(3),
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

CREATE TABLE IF NOT EXISTS "AiSuggestionProposal" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "suggestionType" "AiSuggestionType" NOT NULL,
  "status" "AiSuggestionStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "title" VARCHAR(180) NOT NULL,
  "assumptions" JSONB NOT NULL DEFAULT '[]',
  "missingRateFlags" JSONB NOT NULL DEFAULT '[]',
  "proposalPayload" JSONB NOT NULL DEFAULT '{}',
  "editedPayload" JSONB,
  "providerUsed" VARCHAR(40) NOT NULL DEFAULT 'DETERMINISTIC',
  "appliedAt" TIMESTAMPTZ(3),
  "rejectedAt" TIMESTAMPTZ(3),
  "rejectionReason" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiSuggestionProposal_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AiSuggestionProposal_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AiSuggestionProposal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AiSuggestionProposal_eventId_status_createdAt_idx" ON "AiSuggestionProposal"("eventId", "status", "createdAt");

CREATE TABLE IF NOT EXISTS "AiUsageLog" (
  "id" UUID NOT NULL,
  "eventId" UUID,
  "userId" UUID NOT NULL,
  "suggestionType" "AiSuggestionType" NOT NULL,
  "provider" VARCHAR(40) NOT NULL DEFAULT 'DETERMINISTIC',
  "model" VARCHAR(80) NOT NULL DEFAULT 'rule-engine-v2',
  "promptTokens" INTEGER NOT NULL DEFAULT 0,
  "completionTokens" INTEGER NOT NULL DEFAULT 0,
  "estimatedCostUsd" DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
  "piiMinimized" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiUsageLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AiUsageLog_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "AiUsageLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AiUsageLog_userId_createdAt_idx" ON "AiUsageLog"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "AiUsageLog_eventId_createdAt_idx" ON "AiUsageLog"("eventId", "createdAt");
