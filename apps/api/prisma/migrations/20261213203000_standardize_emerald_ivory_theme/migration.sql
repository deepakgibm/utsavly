-- Standardize all invitations onto the single Emerald & Ivory Signature Marble & Gold theme
-- Non-destructive migration: preserves all couple, family, event, photo, venue, RSVP, URL, and card background data.

-- 1. Ensure the canonical emerald-ivory theme exists and is active
INSERT INTO "InvitationTheme" (
  "id",
  "slug",
  "name",
  "category",
  "description",
  "previewImageUrl",
  "isPremium",
  "isActive",
  "defaultPalette",
  "defaultFonts",
  "layoutConfig",
  "createdAt",
  "updatedAt"
)
VALUES (
  gen_random_uuid(),
  'emerald-ivory',
  'Emerald & Ivory',
  'WEDDING',
  'Signature Marble & Gold: deep emerald velvet, antique gold filigree, Carrara marble paper, jasmine & rose florals, and 3D keepsake reveal.',
  '/images/themes/royal-mughal-emerald.svg',
  false,
  true,
  '{"background":"#fbf7ee","surface":"#fffdf8","primary":"#084c3e","secondary":"#042c24","accent":"#b8892f","text":"#262521"}'::jsonb,
  '{"heading":"Cormorant Garamond","display":"Cinzel","body":"Plus Jakarta Sans"}'::jsonb,
  '{"variant":"emerald-ivory-arch","motif":"signature-marble-gold"}'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "category" = EXCLUDED."category",
  "description" = EXCLUDED."description",
  "previewImageUrl" = EXCLUDED."previewImageUrl",
  "isPremium" = false,
  "isActive" = true,
  "defaultPalette" = EXCLUDED."defaultPalette",
  "defaultFonts" = EXCLUDED."defaultFonts",
  "layoutConfig" = EXCLUDED."layoutConfig",
  "updatedAt" = NOW();

-- 2. Migrate existing InvitationDesign rows safely onto emerald-ivory while preserving all user data & cardBackground
WITH target_theme AS (
  SELECT "id" FROM "InvitationTheme" WHERE "slug" = 'emerald-ivory' LIMIT 1
)
UPDATE "InvitationDesign" d
SET
  "themeId" = t."id",
  "customPalette" = '{"background":"#fbf7ee","surface":"#fffdf8","primary":"#084c3e","secondary":"#042c24","accent":"#b8892f","text":"#262521"}'::jsonb,
  "customFonts" = '{"heading":"Cormorant Garamond","display":"Cinzel","body":"Plus Jakarta Sans"}'::jsonb,
  "draftPayload" = CASE
    WHEN d."draftPayload" IS NOT NULL
      AND jsonb_typeof(d."draftPayload") = 'object'
      AND (d."draftPayload"->'cardBackground' IS NULL OR d."draftPayload"->>'cardBackground' = 'null')
      AND (
        SELECT old_t."slug"
        FROM "InvitationTheme" old_t
        WHERE old_t."id" = d."themeId"
        LIMIT 1
      ) IS NOT NULL
      AND (
        d."draftPayload"->'cardBackgroundByTheme'->(
          SELECT old_t."slug"
          FROM "InvitationTheme" old_t
          WHERE old_t."id" = d."themeId"
          LIMIT 1
        )
      ) IS NOT NULL
    THEN jsonb_set(
      d."draftPayload",
      '{cardBackground}',
      d."draftPayload"->'cardBackgroundByTheme'->(
        SELECT old_t."slug"
        FROM "InvitationTheme" old_t
        WHERE old_t."id" = d."themeId"
        LIMIT 1
      ),
      true
    )
    ELSE d."draftPayload"
  END,
  "publishedSnapshot" = CASE
    WHEN d."publishedSnapshot" IS NOT NULL AND jsonb_typeof(d."publishedSnapshot") = 'object'
    THEN d."publishedSnapshot" || jsonb_build_object(
      'themeSlug', 'emerald-ivory',
      'themeName', 'Emerald & Ivory',
      'customPalette', '{"background":"#fbf7ee","surface":"#fffdf8","primary":"#084c3e","secondary":"#042c24","accent":"#b8892f","text":"#262521"}'::jsonb,
      'customFonts', '{"heading":"Cormorant Garamond","display":"Cinzel","body":"Plus Jakarta Sans"}'::jsonb
    )
    ELSE d."publishedSnapshot"
  END,
  "updatedAt" = NOW()
FROM target_theme t
WHERE d."themeId" IS DISTINCT FROM t."id"
   OR d."customPalette" IS DISTINCT FROM '{"background":"#fbf7ee","surface":"#fffdf8","primary":"#084c3e","secondary":"#042c24","accent":"#b8892f","text":"#262521"}'::jsonb
   OR (
     d."publishedSnapshot" IS NOT NULL
     AND jsonb_typeof(d."publishedSnapshot") = 'object'
     AND d."publishedSnapshot"->>'themeSlug' IS DISTINCT FROM 'emerald-ivory'
   );

-- 3. Deactivate all legacy themes while preserving internal historical referential integrity
UPDATE "InvitationTheme"
SET "isActive" = false, "updatedAt" = NOW()
WHERE "slug" <> 'emerald-ivory';
