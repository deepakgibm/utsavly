-- Additive-only migration for the independent Save the Date feature.
-- Does NOT alter, drop, rename, or rewrite any existing table or column.

-- CreateEnum
CREATE TYPE "SaveTheDateStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "save_the_date_templates" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "template_name" TEXT NOT NULL,
    "template_category" TEXT NOT NULL,
    "description" TEXT,
    "thumbnail_url" TEXT,
    "template_config" JSONB NOT NULL DEFAULT '{}',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "save_the_date_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "save_the_date" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "event_id" UUID,
    "slug" TEXT,
    "groom_name" TEXT,
    "bride_name" TEXT,
    "intro_message" TEXT,
    "wedding_date" TIMESTAMPTZ(3),
    "wedding_time" TEXT,
    "show_time" BOOLEAN NOT NULL DEFAULT true,
    "venue_name" TEXT,
    "venue_address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pin_code" TEXT,
    "message" TEXT,
    "family_names" TEXT,
    "contact_details" TEXT,
    "background_music_url" TEXT,
    "selected_template_id" UUID,
    "customization_config" JSONB NOT NULL DEFAULT '{}',
    "status" "SaveTheDateStatus" NOT NULL DEFAULT 'DRAFT',
    "published_url" TEXT,
    "published_at" TIMESTAMPTZ(3),
    "published_snapshot" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "save_the_date_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "save_the_date_templates_slug_key" ON "save_the_date_templates"("slug");
CREATE INDEX "save_the_date_templates_is_active_sort_order_idx" ON "save_the_date_templates"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "save_the_date_slug_key" ON "save_the_date"("slug");
CREATE INDEX "save_the_date_user_id_deleted_at_idx" ON "save_the_date"("user_id", "deleted_at");
CREATE INDEX "save_the_date_event_id_deleted_at_idx" ON "save_the_date"("event_id", "deleted_at");
CREATE INDEX "save_the_date_status_deleted_at_idx" ON "save_the_date"("status", "deleted_at");

-- AddForeignKey
ALTER TABLE "save_the_date" ADD CONSTRAINT "save_the_date_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "save_the_date" ADD CONSTRAINT "save_the_date_event_id_fkey"
    FOREIGN KEY ("event_id") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "save_the_date" ADD CONSTRAINT "save_the_date_selected_template_id_fkey"
    FOREIGN KEY ("selected_template_id") REFERENCES "save_the_date_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
