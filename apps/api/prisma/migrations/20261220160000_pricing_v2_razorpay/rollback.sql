-- Rollback script for 20261220160000_pricing_v2_razorpay
-- Drops only the newly added pricing v2 and payment tables.
-- Existing User, PlanConfig, Event, GuestHousehold, RSVP, and SaveTheDate data remain untouched.

DROP TABLE IF EXISTS "refund_transactions";
DROP TABLE IF EXISTS "subscription_history";
DROP TABLE IF EXISTS "invoices";
DROP TABLE IF EXISTS "payment_webhook_events";
DROP TABLE IF EXISTS "payment_transactions";
DROP TABLE IF EXISTS "payment_orders";
DROP TABLE IF EXISTS "user_subscriptions";
DROP TABLE IF EXISTS "pricing_addons";
DROP TABLE IF EXISTS "pricing_plans";
