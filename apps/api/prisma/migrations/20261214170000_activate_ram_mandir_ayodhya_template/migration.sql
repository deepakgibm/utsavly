-- Activate Ram Mandir - Ayodhya Royal Wedding as a first-class selectable wedding template
-- Non-destructive: keeps Emerald & Ivory active and leaves all existing InvitationDesign rows untouched.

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
  'ram-mandir-ayodhya',
  'Ram Mandir – Ayodhya',
  'WEDDING',
  'Inspired by Shri Ram Janmabhoomi Mandir, Ayodhya: Nagara shikhara arches, carved sandstone pillars, marigold & lotus motifs, saffron-ivory-gold palette, and optional Sanskrit shloka.',
  '/images/themes/ram-mandir-ayodhya.svg',
  false,
  true,
  '{"background":"#F9F3E7","surface":"#F1E5D0","primary":"#D97732","secondary":"#A94F20","accent":"#B58A42","text":"#29221C"}'::jsonb,
  '{"heading":"Cormorant Garamond","display":"Playfair Display","body":"Plus Jakarta Sans"}'::jsonb,
  '{"variant":"ram-mandir-nagara-arch","motif":"ayodhya-sandstone-saffron"}'::jsonb,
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

UPDATE "InvitationTheme"
SET "isActive" = true, "updatedAt" = NOW()
WHERE "slug" = 'emerald-ivory';
