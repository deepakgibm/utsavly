-- Additive migration for Utsavly Pricing Engine v2 & Razorpay Integration
-- Preserves all existing tables, users, events, invitations, households, RSVPs, and PlanConfig rows.

CREATE TABLE IF NOT EXISTS "pricing_plans" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "base_plan_code" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "tier" "PlanTier" NOT NULL DEFAULT 'FREE',
  "display_name" TEXT NOT NULL,
  "subtitle" TEXT,
  "description" TEXT,
  "price_inr" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "billing_type" TEXT NOT NULL,
  "billing_label" TEXT NOT NULL,
  "validity_days" INTEGER,
  "validity_months" INTEGER,
  "max_active_events" INTEGER NOT NULL DEFAULT 1,
  "max_households_per_event" INTEGER NOT NULL DEFAULT 30,
  "max_collaborators" INTEGER NOT NULL DEFAULT 1,
  "max_media_storage_mb" INTEGER NOT NULL DEFAULT 50,
  "allow_premium_themes" BOOLEAN NOT NULL DEFAULT false,
  "allow_custom_slug" BOOLEAN NOT NULL DEFAULT false,
  "allow_advanced_reports" BOOLEAN NOT NULL DEFAULT false,
  "allow_custom_branding" BOOLEAN NOT NULL DEFAULT false,
  "allow_save_the_date" BOOLEAN NOT NULL DEFAULT true,
  "is_recommended" BOOLEAN NOT NULL DEFAULT false,
  "is_grandfathered" BOOLEAN NOT NULL DEFAULT false,
  "is_public" BOOLEAN NOT NULL DEFAULT true,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "cta_label" TEXT NOT NULL DEFAULT 'Get Started',
  "features" JSONB NOT NULL DEFAULT '[]',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pricing_plans_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "pricing_plans_code_key" ON "pricing_plans"("code");
CREATE INDEX IF NOT EXISTS "pricing_plans_base_plan_code_is_active_idx" ON "pricing_plans"("base_plan_code", "is_active");
CREATE INDEX IF NOT EXISTS "pricing_plans_is_public_is_active_sort_order_idx" ON "pricing_plans"("is_public", "is_active", "sort_order");

CREATE TABLE IF NOT EXISTS "pricing_addons" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "display_name" TEXT NOT NULL,
  "description" TEXT,
  "price_inr" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "addon_type" TEXT NOT NULL,
  "grant_amount" INTEGER NOT NULL DEFAULT 0,
  "applicable_plans" JSONB NOT NULL DEFAULT '[]',
  "validity_days" INTEGER,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pricing_addons_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "pricing_addons_code_key" ON "pricing_addons"("code");
CREATE INDEX IF NOT EXISTS "pricing_addons_is_active_sort_order_idx" ON "pricing_addons"("is_active", "sort_order");

CREATE TABLE IF NOT EXISTS "user_subscriptions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "plan_id" UUID,
  "plan_code" TEXT NOT NULL,
  "base_plan_code" TEXT NOT NULL,
  "plan_version" INTEGER NOT NULL DEFAULT 1,
  "tier" "PlanTier" NOT NULL DEFAULT 'FREE',
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "is_grandfathered" BOOLEAN NOT NULL DEFAULT false,
  "activated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(3),
  "extra_events" INTEGER NOT NULL DEFAULT 0,
  "extra_households_per_event" INTEGER NOT NULL DEFAULT 0,
  "extra_collaborators" INTEGER NOT NULL DEFAULT 0,
  "extra_storage_mb" INTEGER NOT NULL DEFAULT 0,
  "purchased_addons" JSONB NOT NULL DEFAULT '[]',
  "source_order_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_subscriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "pricing_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "user_subscriptions_user_id_status_idx" ON "user_subscriptions"("user_id", "status");
CREATE INDEX IF NOT EXISTS "user_subscriptions_expires_at_idx" ON "user_subscriptions"("expires_at");

CREATE TABLE IF NOT EXISTS "payment_orders" (
  "id" UUID NOT NULL,
  "order_number" TEXT NOT NULL,
  "user_id" UUID NOT NULL,
  "item_type" TEXT NOT NULL DEFAULT 'PLAN',
  "plan_id" UUID,
  "plan_code" TEXT,
  "addon_id" UUID,
  "addon_code" TEXT,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "base_amount_paise" INTEGER NOT NULL,
  "taxable_amount_paise" INTEGER NOT NULL,
  "gst_rate_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "gst_amount_paise" INTEGER NOT NULL DEFAULT 0,
  "total_amount_paise" INTEGER NOT NULL,
  "gst_inclusive" BOOLEAN NOT NULL DEFAULT true,
  "status" TEXT NOT NULL DEFAULT 'CREATED',
  "razorpay_order_id" TEXT,
  "razorpay_environment" TEXT NOT NULL DEFAULT 'test',
  "failure_reason" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "paid_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_orders_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_orders_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "pricing_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "payment_orders_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "pricing_addons"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_orders_order_number_key" ON "payment_orders"("order_number");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_orders_razorpay_order_id_key" ON "payment_orders"("razorpay_order_id");
CREATE INDEX IF NOT EXISTS "payment_orders_user_id_created_at_idx" ON "payment_orders"("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "payment_orders_status_idx" ON "payment_orders"("status");

CREATE TABLE IF NOT EXISTS "payment_transactions" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "razorpay_order_id" TEXT NOT NULL,
  "razorpay_payment_id" TEXT NOT NULL,
  "amount_paise" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "method" TEXT,
  "status" TEXT NOT NULL,
  "signature_verified" BOOLEAN NOT NULL DEFAULT false,
  "failure_code" TEXT,
  "failure_description" TEXT,
  "raw_summary" JSONB NOT NULL DEFAULT '{}',
  "captured_at" TIMESTAMPTZ(3),
  "failed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_transactions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "payment_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_razorpay_payment_id_key" ON "payment_transactions"("razorpay_payment_id");
CREATE INDEX IF NOT EXISTS "payment_transactions_order_id_idx" ON "payment_transactions"("order_id");
CREATE INDEX IF NOT EXISTS "payment_transactions_user_id_created_at_idx" ON "payment_transactions"("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "payment_transactions_status_idx" ON "payment_transactions"("status");

CREATE TABLE IF NOT EXISTS "payment_webhook_events" (
  "id" UUID NOT NULL,
  "event_id" TEXT NOT NULL,
  "event_type" TEXT NOT NULL,
  "signature_valid" BOOLEAN NOT NULL DEFAULT false,
  "processing_status" TEXT NOT NULL DEFAULT 'RECEIVED',
  "error_message" TEXT,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "processed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_webhook_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_webhook_events_event_id_key" ON "payment_webhook_events"("event_id");
CREATE INDEX IF NOT EXISTS "payment_webhook_events_event_type_processing_status_idx" ON "payment_webhook_events"("event_type", "processing_status");

CREATE TABLE IF NOT EXISTS "invoices" (
  "id" UUID NOT NULL,
  "invoice_number" TEXT NOT NULL,
  "user_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "item_description" TEXT NOT NULL,
  "plan_code" TEXT,
  "plan_version" INTEGER,
  "billing_name" TEXT NOT NULL,
  "billing_email" TEXT NOT NULL,
  "billing_phone" TEXT,
  "billing_address" TEXT,
  "gstin" TEXT,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "taxable_amount_paise" INTEGER NOT NULL,
  "gst_rate_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "gst_amount_paise" INTEGER NOT NULL DEFAULT 0,
  "total_amount_paise" INTEGER NOT NULL,
  "gst_inclusive" BOOLEAN NOT NULL DEFAULT true,
  "razorpay_order_id" TEXT,
  "razorpay_payment_id" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PAID',
  "issued_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "invoices_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "invoices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "invoices_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "payment_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "invoices_invoice_number_key" ON "invoices"("invoice_number");
CREATE UNIQUE INDEX IF NOT EXISTS "invoices_order_id_key" ON "invoices"("order_id");
CREATE INDEX IF NOT EXISTS "invoices_user_id_issued_at_idx" ON "invoices"("user_id", "issued_at");

CREATE TABLE IF NOT EXISTS "subscription_history" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "subscription_id" UUID,
  "action" TEXT NOT NULL,
  "from_plan_code" TEXT,
  "to_plan_code" TEXT,
  "from_status" TEXT,
  "to_status" TEXT,
  "order_id" UUID,
  "actor_user_id" UUID,
  "note" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "subscription_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "subscription_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "subscription_history_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "subscription_history_user_id_created_at_idx" ON "subscription_history"("user_id", "created_at");

CREATE TABLE IF NOT EXISTS "refund_transactions" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "transaction_id" UUID,
  "user_id" UUID NOT NULL,
  "razorpay_refund_id" TEXT,
  "amount_paise" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" TEXT NOT NULL DEFAULT 'REQUESTED',
  "reason" TEXT,
  "initiated_by_user_id" UUID,
  "processed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refund_transactions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "refund_transactions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "payment_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "refund_transactions_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "refund_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "refund_transactions_razorpay_refund_id_key" ON "refund_transactions"("razorpay_refund_id");
CREATE INDEX IF NOT EXISTS "refund_transactions_order_id_idx" ON "refund_transactions"("order_id");
CREATE INDEX IF NOT EXISTS "refund_transactions_user_id_created_at_idx" ON "refund_transactions"("user_id", "created_at");
