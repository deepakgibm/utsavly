-- Rollback for 20261221103000_add_user_city
ALTER TABLE "User" DROP COLUMN IF EXISTS "city";
