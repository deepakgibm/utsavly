-- Additive, backward-compatible migration expanding save_the_date_templates metadata.
-- Does NOT alter, drop, rename, or rewrite any existing table, column, or production record.
-- All new columns are nullable or carry safe defaults so existing Save the Date rows keep working.

ALTER TABLE "save_the_date_templates"
  ADD COLUMN IF NOT EXISTS "design_style" TEXT,
  ADD COLUMN IF NOT EXISTS "primary_colour" TEXT,
  ADD COLUMN IF NOT EXISTS "preview_image" TEXT,
  ADD COLUMN IF NOT EXISTS "asset_references" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "sample_data" JSONB,
  ADD COLUMN IF NOT EXISTS "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "accent_swatch" TEXT,
  ADD COLUMN IF NOT EXISTS "background_swatch" TEXT,
  ADD COLUMN IF NOT EXISTS "popularity_score" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "is_featured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "is_popular" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "is_trending" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "save_the_date_templates_template_category_is_active_idx"
  ON "save_the_date_templates"("template_category", "is_active");

CREATE INDEX IF NOT EXISTS "save_the_date_templates_is_featured_is_active_idx"
  ON "save_the_date_templates"("is_featured", "is_active");
