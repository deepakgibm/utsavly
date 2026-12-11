-- AlterTable: Event travel collection & guest experience configuration
ALTER TABLE "Event"
  ADD COLUMN IF NOT EXISTS "collectTravelDetails" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "collectAccommodation" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "collectPickupDrop" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "collectDepartureDetails" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "guestExperienceConfig" JSONB NOT NULL DEFAULT '{}';

-- AlterTable: RSVP arrival, travel groups, hospitality, accommodation, pickup/drop & departure fields
ALTER TABLE "RSVP"
  ADD COLUMN IF NOT EXISTS "arrivalDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "arrivalTime" TEXT,
  ADD COLUMN IF NOT EXISTS "arrivalUnconfirmed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "travelGroups" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS "needsAccommodation" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "checkInDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "checkOutDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "needsPickup" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "needsDrop" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "pickupLocation" TEXT,
  ADD COLUMN IF NOT EXISTS "hospitalityNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "specialArrangements" TEXT,
  ADD COLUMN IF NOT EXISTS "departureDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "departureTime" TEXT,
  ADD COLUMN IF NOT EXISTS "departureMode" TEXT,
  ADD COLUMN IF NOT EXISTS "departureAssistance" TEXT;
