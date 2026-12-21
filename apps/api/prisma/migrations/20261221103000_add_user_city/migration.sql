-- Backward-compatible additive migration: add nullable city column to User
-- Does not modify or delete any existing user records.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "city" TEXT;
