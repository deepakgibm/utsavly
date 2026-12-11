-- AlterTable
ALTER TABLE "GuestHousehold" ADD COLUMN IF NOT EXISTS "inviteSlug" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "GuestHousehold_eventId_inviteSlug_key" ON "GuestHousehold"("eventId", "inviteSlug");
