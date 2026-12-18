-- Phase 2: Budget Calculator, Admin Rate Cards, Shared Expenses, Payment Ledger, Multi-Function Vendor Links
-- Strictly additive migration; safe for backward compatibility with main.

DO $$ BEGIN
  CREATE TYPE "BudgetServiceTier" AS ENUM ('BUDGET', 'STANDARD', 'PREMIUM', 'LUXURY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "RateUnitType" AS ENUM ('PER_GUEST', 'PER_GUEST_PER_DAY', 'PER_ROOM_NIGHT', 'PER_FUNCTION', 'PER_DAY', 'FLAT_EVENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "FinancialScope" AS ENUM ('EVENT', 'FUNCTION');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ExpenseStatus" AS ENUM ('PLANNED', 'QUOTED', 'COMMITTED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentRecordType" AS ENUM ('DEPOSIT', 'MILESTONE', 'BALANCE', 'REFUND', 'ADJUSTMENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentMethod" AS ENUM ('UPI', 'BANK_TRANSFER', 'CARD', 'CASH', 'CHEQUE', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentRecordStatus" AS ENUM ('RECORDED', 'VOIDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "BudgetRateCard" (
  "id" UUID NOT NULL,
  "country" VARCHAR(60) NOT NULL DEFAULT 'IN',
  "state" VARCHAR(100),
  "city" VARCHAR(100),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "eventType" "EventTypeSlug",
  "category" VARCHAR(80) NOT NULL,
  "itemKey" VARCHAR(100) NOT NULL,
  "label" VARCHAR(180) NOT NULL,
  "serviceTier" "BudgetServiceTier" NOT NULL DEFAULT 'STANDARD',
  "scopeType" "FinancialScope" NOT NULL DEFAULT 'FUNCTION',
  "unitType" "RateUnitType" NOT NULL,
  "minRate" DECIMAL(14,2) NOT NULL,
  "typicalRate" DECIMAL(14,2) NOT NULL,
  "maxRate" DECIMAL(14,2) NOT NULL,
  "sourceLabel" VARCHAR(160) NOT NULL DEFAULT 'Hamara Utsav Benchmark Catalog',
  "sourceUpdatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BudgetRateCard_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BudgetRateCard_lookup_idx" ON "BudgetRateCard"("country", "state", "city", "serviceTier", "currency", "isActive");
CREATE INDEX IF NOT EXISTS "BudgetRateCard_cat_item_idx" ON "BudgetRateCard"("category", "itemKey");

CREATE TABLE IF NOT EXISTS "BudgetEstimate" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "scenarioName" VARCHAR(140) NOT NULL DEFAULT 'Primary Budget Plan',
  "isPrimary" BOOLEAN NOT NULL DEFAULT true,
  "isLocked" BOOLEAN NOT NULL DEFAULT false,
  "country" VARCHAR(60) NOT NULL DEFAULT 'IN',
  "state" VARCHAR(100),
  "city" VARCHAR(100),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "serviceTier" "BudgetServiceTier" NOT NULL DEFAULT 'STANDARD',
  "daysCount" INTEGER NOT NULL DEFAULT 1,
  "guestCount" INTEGER NOT NULL DEFAULT 0,
  "roomsCount" INTEGER NOT NULL DEFAULT 0,
  "nightsCount" INTEGER NOT NULL DEFAULT 0,
  "contingencyPercent" DECIMAL(5,2) NOT NULL DEFAULT 10.00,
  "taxPercent" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  "subtotalMin" DECIMAL(14,2) NOT NULL,
  "subtotalTypical" DECIMAL(14,2) NOT NULL,
  "subtotalMax" DECIMAL(14,2) NOT NULL,
  "contingencyAmount" DECIMAL(14,2) NOT NULL,
  "taxAmount" DECIMAL(14,2) NOT NULL,
  "totalMin" DECIMAL(14,2) NOT NULL,
  "totalTypical" DECIMAL(14,2) NOT NULL,
  "totalMax" DECIMAL(14,2) NOT NULL,
  "inputsSnapshot" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "assumptionsUsed" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "BudgetEstimate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BudgetEstimate_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "BudgetEstimate_event_idx" ON "BudgetEstimate"("eventId", "deletedAt", "isPrimary");

CREATE TABLE IF NOT EXISTS "BudgetLineItem" (
  "id" UUID NOT NULL,
  "estimateId" UUID NOT NULL,
  "rateCardId" UUID,
  "eventFunctionId" UUID,
  "scopeType" "FinancialScope" NOT NULL DEFAULT 'EVENT',
  "category" VARCHAR(80) NOT NULL,
  "label" VARCHAR(180) NOT NULL,
  "unitType" "RateUnitType" NOT NULL,
  "quantity" DECIMAL(12,2) NOT NULL,
  "rateSourceKind" VARCHAR(40) NOT NULL DEFAULT 'CITY_MATCH',
  "rateSourceLabel" VARCHAR(160),
  "rateSnapshotAt" TIMESTAMPTZ(3),
  "unitRateMin" DECIMAL(14,2) NOT NULL,
  "unitRateTypical" DECIMAL(14,2) NOT NULL,
  "unitRateMax" DECIMAL(14,2) NOT NULL,
  "customUnitRate" DECIMAL(14,2),
  "lineTotalMin" DECIMAL(14,2) NOT NULL,
  "lineTotalTypical" DECIMAL(14,2) NOT NULL,
  "lineTotalMax" DECIMAL(14,2) NOT NULL,
  "isIncluded" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "BudgetLineItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BudgetLineItem_estimateId_fkey" FOREIGN KEY ("estimateId") REFERENCES "BudgetEstimate"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "BudgetLineItem_rateCardId_fkey" FOREIGN KEY ("rateCardId") REFERENCES "BudgetRateCard"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "BudgetLineItem_eventFunctionId_fkey" FOREIGN KEY ("eventFunctionId") REFERENCES "EventFunction"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "BudgetLineItem_est_sort_idx" ON "BudgetLineItem"("estimateId", "sortOrder");

CREATE TABLE IF NOT EXISTS "EventVendorFunction" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "eventVendorId" UUID NOT NULL,
  "eventFunctionId" UUID NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EventVendorFunction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EventVendorFunction_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "EventVendorFunction_eventVendorId_fkey" FOREIGN KEY ("eventVendorId") REFERENCES "EventVendor"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "EventVendorFunction_eventFunctionId_fkey" FOREIGN KEY ("eventFunctionId") REFERENCES "EventFunction"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "EventVendorFunction_vendor_fn_key" ON "EventVendorFunction"("eventVendorId", "eventFunctionId");
CREATE INDEX IF NOT EXISTS "EventVendorFunction_event_fn_idx" ON "EventVendorFunction"("eventId", "eventFunctionId");

CREATE TABLE IF NOT EXISTS "Expense" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "eventVendorId" UUID,
  "eventFunctionId" UUID,
  "createdById" UUID NOT NULL,
  "scope" "FinancialScope" NOT NULL DEFAULT 'EVENT',
  "category" VARCHAR(80) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "status" "ExpenseStatus" NOT NULL DEFAULT 'PLANNED',
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "plannedAmount" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  "estimatedAmount" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  "quotedAmount" DECIMAL(14,2),
  "agreedAmount" DECIMAL(14,2),
  "dueDate" TIMESTAMPTZ(3),
  "notes" TEXT,
  "attachments" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Expense_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Expense_eventVendorId_fkey" FOREIGN KEY ("eventVendorId") REFERENCES "EventVendor"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Expense_eventFunctionId_fkey" FOREIGN KEY ("eventFunctionId") REFERENCES "EventFunction"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Expense_event_status_idx" ON "Expense"("eventId", "status", "deletedAt");
CREATE INDEX IF NOT EXISTS "Expense_event_vendor_idx" ON "Expense"("eventId", "eventVendorId");

CREATE TABLE IF NOT EXISTS "ExpenseFunctionAllocation" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "expenseId" UUID NOT NULL,
  "eventFunctionId" UUID NOT NULL,
  "allocatedPercent" DECIMAL(5,2),
  "allocatedAmount" DECIMAL(14,2) NOT NULL,
  CONSTRAINT "ExpenseFunctionAllocation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ExpenseFunctionAllocation_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ExpenseFunctionAllocation_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ExpenseFunctionAllocation_eventFunctionId_fkey" FOREIGN KEY ("eventFunctionId") REFERENCES "EventFunction"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseFunctionAllocation_exp_fn_key" ON "ExpenseFunctionAllocation"("expenseId", "eventFunctionId");
CREATE INDEX IF NOT EXISTS "ExpenseFunctionAllocation_event_fn_idx" ON "ExpenseFunctionAllocation"("eventId", "eventFunctionId");

CREATE TABLE IF NOT EXISTS "PaymentRecord" (
  "id" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "expenseId" UUID NOT NULL,
  "recordedById" UUID NOT NULL,
  "paymentType" "PaymentRecordType" NOT NULL,
  "status" "PaymentRecordStatus" NOT NULL DEFAULT 'RECORDED',
  "amount" DECIMAL(14,2) NOT NULL,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "paymentDate" TIMESTAMPTZ(3) NOT NULL,
  "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'UPI',
  "referenceNumber" VARCHAR(120),
  "notes" TEXT,
  "attachments" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "voidReason" TEXT,
  "voidedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentRecord_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PaymentRecord_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "PaymentRecord_event_exp_idx" ON "PaymentRecord"("eventId", "expenseId", "status");
