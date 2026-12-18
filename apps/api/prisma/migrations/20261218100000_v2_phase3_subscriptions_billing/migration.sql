-- Phase 3: Personal Subscriptions, Razorpay Sandbox Checkout, Signed Webhooks, Invoices & Grandfathering
-- Strictly additive migration. Keeps existing prices, tiers, and live user access untouched.

DO $$ BEGIN
  CREATE TYPE "UpgradeSource" AS ENUM ('PREVIEW', 'GATEWAY', 'ADMIN_GRANT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SubscriptionRecordStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING_PAYMENT', 'REFUNDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentTransactionStatus" AS ENUM ('PENDING', 'CAPTURED', 'FAILED', 'REFUNDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "upgradeSource" "UpgradeSource" NOT NULL DEFAULT 'PREVIEW',
  ADD COLUMN IF NOT EXISTS "isGrandfathered" BOOLEAN NOT NULL DEFAULT false;

-- Preserve existing paid accounts cleanly without overwriting their active entitlements
UPDATE "User"
SET "isGrandfathered" = true
WHERE "planTier" <> 'FREE' AND "subscriptionExpiresAt" IS NULL;

CREATE TABLE IF NOT EXISTS "SubscriptionRecord" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "planCode" VARCHAR(60) NOT NULL,
  "tier" "PlanTier" NOT NULL,
  "upgradeSource" "UpgradeSource" NOT NULL,
  "status" "SubscriptionRecordStatus" NOT NULL DEFAULT 'ACTIVE',
  "isGrandfathered" BOOLEAN NOT NULL DEFAULT false,
  "amountInr" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "activatedAt" TIMESTAMPTZ(3),
  "expiresAt" TIMESTAMPTZ(3),
  "cancelledAt" TIMESTAMPTZ(3),
  "autoRenew" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SubscriptionRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SubscriptionRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "SubscriptionRecord_user_status_idx" ON "SubscriptionRecord"("userId", "status", "upgradeSource");
CREATE INDEX IF NOT EXISTS "SubscriptionRecord_expires_idx" ON "SubscriptionRecord"("expiresAt");

CREATE TABLE IF NOT EXISTS "PaymentTransaction" (
  "id" UUID NOT NULL,
  "subscriptionRecordId" UUID,
  "userId" UUID NOT NULL,
  "planCode" VARCHAR(60) NOT NULL,
  "gateway" VARCHAR(30) NOT NULL DEFAULT 'RAZORPAY',
  "gatewayMode" VARCHAR(20) NOT NULL DEFAULT 'SANDBOX',
  "gatewayOrderId" VARCHAR(120) NOT NULL,
  "gatewayPaymentId" VARCHAR(120),
  "idempotencyKey" VARCHAR(120) NOT NULL,
  "amountInr" DECIMAL(14,2) NOT NULL,
  "amountPaise" INTEGER NOT NULL,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "status" "PaymentTransactionStatus" NOT NULL DEFAULT 'PENDING',
  "invoiceNumber" VARCHAR(80),
  "failureReason" TEXT,
  "refundAmountInr" DECIMAL(14,2),
  "refundReason" TEXT,
  "refundedAt" TIMESTAMPTZ(3),
  "rawMetadata" JSONB,
  "capturedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PaymentTransaction_subscriptionRecordId_fkey" FOREIGN KEY ("subscriptionRecordId") REFERENCES "SubscriptionRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentTransaction_gatewayOrderId_key" ON "PaymentTransaction"("gatewayOrderId");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentTransaction_gatewayPaymentId_key" ON "PaymentTransaction"("gatewayPaymentId");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentTransaction_idempotencyKey_key" ON "PaymentTransaction"("idempotencyKey");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentTransaction_invoiceNumber_key" ON "PaymentTransaction"("invoiceNumber");
CREATE INDEX IF NOT EXISTS "PaymentTransaction_user_created_idx" ON "PaymentTransaction"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "PaymentTransaction_status_captured_idx" ON "PaymentTransaction"("status", "capturedAt");

CREATE TABLE IF NOT EXISTS "GatewayWebhookEvent" (
  "id" UUID NOT NULL,
  "gateway" VARCHAR(30) NOT NULL DEFAULT 'RAZORPAY',
  "eventId" VARCHAR(160) NOT NULL,
  "eventType" VARCHAR(80) NOT NULL,
  "signatureValid" BOOLEAN NOT NULL,
  "payloadHash" VARCHAR(64) NOT NULL,
  "status" VARCHAR(40) NOT NULL,
  "errorMessage" TEXT,
  "processedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GatewayWebhookEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "GatewayWebhookEvent_eventId_key" ON "GatewayWebhookEvent"("eventId");
CREATE INDEX IF NOT EXISTS "GatewayWebhookEvent_type_proc_idx" ON "GatewayWebhookEvent"("eventType", "processedAt");
