-- Additive, backward-compatible migration for Save the Date Lifecycle, Variants, Couple Name Ordering & Early RSVP.
-- Does NOT drop, rename, or mutate existing records or previously published snapshots.

ALTER TABLE "Event"
  ADD COLUMN IF NOT EXISTS "default_host_side" TEXT,
  ADD COLUMN IF NOT EXISTS "default_couple_name_order" TEXT;

ALTER TABLE "InvitationDesign"
  ADD COLUMN IF NOT EXISTS "host_side" TEXT,
  ADD COLUMN IF NOT EXISTS "couple_name_order" TEXT;

ALTER TABLE "RSVP"
  ADD COLUMN IF NOT EXISTS "rsvp_stage" TEXT NOT NULL DEFAULT 'FINAL_INVITATION';

ALTER TABLE "save_the_date_templates"
  ADD COLUMN IF NOT EXISTS "is_premium" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "save_the_date"
  ADD COLUMN IF NOT EXISTS "host_side" TEXT NOT NULL DEFAULT 'BOTH_FAMILIES',
  ADD COLUMN IF NOT EXISTS "couple_name_order" TEXT NOT NULL DEFAULT 'BRIDE_FIRST',
  ADD COLUMN IF NOT EXISTS "variant_label" TEXT,
  ADD COLUMN IF NOT EXISTS "rsvp_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "rsvp_config" JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "show_formal_invite_link" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "view_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "share_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "autosaved_at" TIMESTAMPTZ(3);

CREATE TABLE IF NOT EXISTS "invitation_variants" (
  "id" UUID NOT NULL,
  "event_id" UUID NOT NULL,
  "variant_key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "host_side" TEXT NOT NULL DEFAULT 'BOTH_FAMILIES',
  "couple_name_order" TEXT NOT NULL DEFAULT 'BRIDE_FIRST',
  "overrides" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "invitation_variants_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "invitation_variants_event_id_variant_key_key"
  ON "invitation_variants"("event_id", "variant_key");
CREATE INDEX IF NOT EXISTS "invitation_variants_event_id_is_active_idx"
  ON "invitation_variants"("event_id", "is_active");

ALTER TABLE "invitation_variants"
  ADD CONSTRAINT "invitation_variants_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GuestHousehold"
  ADD COLUMN IF NOT EXISTS "invitation_variant_id" UUID;

ALTER TABLE "GuestHousehold"
  ADD CONSTRAINT "GuestHousehold_invitation_variant_id_fkey"
  FOREIGN KEY ("invitation_variant_id") REFERENCES "invitation_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "save_the_date_rsvps" (
  "id" UUID NOT NULL,
  "save_the_date_id" UUID NOT NULL,
  "event_id" UUID,
  "household_id" UUID,
  "token_hash" TEXT,
  "respondent_name" TEXT,
  "respondent_phone" TEXT,
  "respondent_email" TEXT,
  "response_status" TEXT NOT NULL DEFAULT 'PLANNING_TO_ATTEND',
  "adults_count" INTEGER NOT NULL DEFAULT 1,
  "children_count" INTEGER NOT NULL DEFAULT 0,
  "expected_arrival_date" TIMESTAMPTZ(3),
  "guest_message" TEXT,
  "custom_answers" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "rsvp_stage" TEXT NOT NULL DEFAULT 'SAVE_THE_DATE',
  "matched_status" TEXT NOT NULL DEFAULT 'LINKED',
  "submitted_by_guest" BOOLEAN NOT NULL DEFAULT true,
  "responded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "save_the_date_rsvps_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "save_the_date_rsvps_save_the_date_id_household_id_key"
  ON "save_the_date_rsvps"("save_the_date_id", "household_id");
CREATE INDEX IF NOT EXISTS "save_the_date_rsvps_save_the_date_id_response_status_idx"
  ON "save_the_date_rsvps"("save_the_date_id", "response_status");
CREATE INDEX IF NOT EXISTS "save_the_date_rsvps_event_id_household_id_idx"
  ON "save_the_date_rsvps"("event_id", "household_id");
CREATE INDEX IF NOT EXISTS "save_the_date_rsvps_save_the_date_id_matched_status_idx"
  ON "save_the_date_rsvps"("save_the_date_id", "matched_status");

ALTER TABLE "save_the_date_rsvps"
  ADD CONSTRAINT "save_the_date_rsvps_save_the_date_id_fkey"
  FOREIGN KEY ("save_the_date_id") REFERENCES "save_the_date"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "save_the_date_rsvps"
  ADD CONSTRAINT "save_the_date_rsvps_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "save_the_date_rsvps"
  ADD CONSTRAINT "save_the_date_rsvps_household_id_fkey"
  FOREIGN KEY ("household_id") REFERENCES "GuestHousehold"("id") ON DELETE SET NULL ON UPDATE CASCADE;
