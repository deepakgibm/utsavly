-- V3 Invitation Experience Refinements:
-- Main Event Date, Event Directions URL, Dress Code Graphics per Function, Simplified Travel Note

ALTER TABLE "Event"
  ADD COLUMN IF NOT EXISTS "mainEventDate" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "directionsUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "directionsLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "directionsNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "parkingNotes" TEXT;

ALTER TABLE "EventFunction"
  ADD COLUMN IF NOT EXISTS "dressCodeTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "dressCodeColors" TEXT,
  ADD COLUMN IF NOT EXISTS "dressCodeDescription" TEXT,
  ADD COLUMN IF NOT EXISTS "dressCodeImages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "RSVP"
  ADD COLUMN IF NOT EXISTS "travelNote" TEXT;
