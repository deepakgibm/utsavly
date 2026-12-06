-- AlterTable
ALTER TABLE "User" ADD COLUMN     "subscriptionActivatedAt" TIMESTAMPTZ(3),
ADD COLUMN     "subscriptionAutoRenew" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "subscriptionExpiresAt" TIMESTAMPTZ(3),
ADD COLUMN     "subscriptionPlanCode" TEXT NOT NULL DEFAULT 'FREE',
ADD COLUMN     "subscriptionStatus" TEXT NOT NULL DEFAULT 'ACTIVE';

-- Backfill existing paid tier rows non-destructively
UPDATE "User"
SET
  "subscriptionPlanCode" = CASE
    WHEN "planTier" = 'PREMIUM' THEN 'PREMIUM_ANNUAL'
    WHEN "planTier" = 'PROFESSIONAL' THEN 'PROFESSIONAL_ANNUAL'
    ELSE 'FREE'
  END,
  "subscriptionStatus" = 'ACTIVE',
  "subscriptionActivatedAt" = COALESCE("subscriptionActivatedAt", NOW()),
  "subscriptionExpiresAt" = CASE
    WHEN "planTier" IN ('PREMIUM', 'PROFESSIONAL') THEN COALESCE("subscriptionExpiresAt", NOW() + INTERVAL '12 months')
    ELSE NULL
  END,
  "subscriptionAutoRenew" = false
WHERE "planTier" IN ('PREMIUM', 'PROFESSIONAL');
