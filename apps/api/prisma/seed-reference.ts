try {
  // Load .env in local dev; containerized runs inject env vars directly
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv/config');
} catch {
  // dotenv is optional when running inside production Docker containers
}
import { EventTypeSlug, PlanTier, PrismaClient } from '@prisma/client';
import {
  DEFAULT_BUDGET_RATE_CARDS,
  DEFAULT_CHECKLIST_TEMPLATES,
  DEFAULT_PLANNING_CATEGORIES,
  DEFAULT_WEDDING_FUNCTIONS,
  RAM_MANDIR_THEME_META,
  STANDARD_THEME_SLUG,
  STANDARD_THEME_NAME,
  getRamMandirThemePalette,
  getRamMandirThemeFonts,
  getStandardThemePalette,
  getStandardThemeFonts,
} from '@utsavly/shared';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

/**
 * Production-safe reference catalog seed.
 * Upserts ONLY plan configurations, event templates, and invitation themes.
 * Never inserts demo users, demo credentials, or demo events.
 */
async function main() {
  const planConfigs = [
    {
      tier: PlanTier.FREE,
      displayName: 'Free',
      description: 'Ideal for intimate celebrations and getting started.',
      maxActiveEvents: 2,
      maxHouseholdsPerEvent: 75,
      maxCollaborators: 1,
      maxMediaStorageMb: 50,
      allowPremiumThemes: false,
      allowCustomSlug: false,
      allowAdvancedReports: false,
    },
    {
      tier: PlanTier.PREMIUM,
      displayName: 'Premium',
      description: 'Designed for multi-function weddings and milestone family events.',
      maxActiveEvents: 10,
      maxHouseholdsPerEvent: 500,
      maxCollaborators: 5,
      maxMediaStorageMb: 500,
      allowPremiumThemes: true,
      allowCustomSlug: true,
      allowAdvancedReports: true,
    },
    {
      tier: PlanTier.PROFESSIONAL,
      displayName: 'Professional',
      description: 'Built for wedding planners, large family celebrations, and agencies.',
      maxActiveEvents: 50,
      maxHouseholdsPerEvent: 2500,
      maxCollaborators: 25,
      maxMediaStorageMb: 5000,
      allowPremiumThemes: true,
      allowCustomSlug: true,
      allowAdvancedReports: true,
    },
  ];

  for (const cfg of planConfigs) {
    await prisma.planConfig.upsert({
      where: { tier: cfg.tier },
      update: cfg,
      create: cfg,
    });
  }

  const templates = [
    {
      slug: 'indian-wedding',
      eventType: EventTypeSlug.WEDDING,
      name: 'Grand Indian Wedding',
      description: 'Multi-function wedding celebration with Haldi, Mehendi, Sangeet, Ceremony, and Reception presets.',
      defaultFunctions: DEFAULT_WEDDING_FUNCTIONS,
      defaultCategories: DEFAULT_PLANNING_CATEGORIES,
      sortOrder: 1,
    },
    {
      slug: 'birthday-celebration',
      eventType: EventTypeSlug.BIRTHDAY,
      name: 'Birthday Celebration',
      description: 'Milestone birthdays, kids parties, and evening dinner gatherings.',
      defaultFunctions: [
        { title: 'Birthday Celebration', description: 'Cake cutting, dinner, and celebration.', dressCode: 'Smart Casual', offsetDays: 0, startTime: '18:30', endTime: '22:30' },
      ],
      defaultCategories: ['Venue', 'Food & Catering', 'Decoration', 'Photography/Video', 'Music/Entertainment', 'Gifts', 'Other'],
      sortOrder: 2,
    },
    {
      slug: 'anniversary-soiree',
      eventType: EventTypeSlug.ANNIVERSARY,
      name: 'Anniversary Soiree',
      description: 'Silver, Golden, or intimate milestone wedding anniversary celebrations.',
      defaultFunctions: [
        { title: 'Vow Renewal & Toast', description: 'Family blessings and evening toast.', dressCode: 'Traditional / Formal', offsetDays: 0, startTime: '19:00', endTime: '23:00' },
      ],
      defaultCategories: ['Venue', 'Food & Catering', 'Decoration', 'Photography/Video', 'Gifts', 'Other'],
      sortOrder: 3,
    },
    {
      slug: 'engagement-ring-ceremony',
      eventType: EventTypeSlug.ENGAGEMENT,
      name: 'Engagement & Ring Ceremony',
      description: 'Roka, Sagai, and ring exchange celebrations with both families.',
      defaultFunctions: [
        { title: 'Ring Ceremony & Dinner', description: 'Blessings, ring exchange, and celebratory feast.', dressCode: 'Festive Pastel', offsetDays: 0, startTime: '18:00', endTime: '22:30' },
      ],
      defaultCategories: DEFAULT_PLANNING_CATEGORIES,
      sortOrder: 4,
    },
    {
      slug: 'baby-shower-godh-bharai',
      eventType: EventTypeSlug.BABY_SHOWER,
      name: 'Baby Shower / Godh Bharai',
      description: 'Warm daytime celebration welcoming the little one.',
      defaultFunctions: [
        { title: 'Godh Bharai & Lunch', description: 'Traditional rituals, games, and afternoon lunch.', dressCode: 'Soft Pastels', offsetDays: 0, startTime: '11:30', endTime: '15:30' },
      ],
      defaultCategories: ['Venue', 'Food & Catering', 'Decoration', 'Photography/Video', 'Gifts', 'Other'],
      sortOrder: 5,
    },
    {
      slug: 'housewarming-griha-pravesh',
      eventType: EventTypeSlug.HOUSEWARMING,
      name: 'Housewarming / Griha Pravesh',
      description: 'Morning puja and celebratory meal at your new home.',
      defaultFunctions: [
        { title: 'Griha Pravesh Puja & Lunch', description: 'Sacred puja followed by family lunch.', dressCode: 'Traditional Ethnic', offsetDays: 0, startTime: '09:00', endTime: '14:00' },
      ],
      defaultCategories: ['Food & Catering', 'Decoration', 'Gifts', 'Other'],
      sortOrder: 6,
    },
    {
      slug: 'corporate-gala',
      eventType: EventTypeSlug.CORPORATE_EVENT,
      name: 'Corporate Gathering & Gala',
      description: 'Conferences, offsites, award nights, and annual townhalls.',
      defaultFunctions: [
        { title: 'Keynote & Networking Dinner', description: 'Welcome remarks, awards, and dinner.', dressCode: 'Business Formal', offsetDays: 0, startTime: '17:30', endTime: '22:00' },
      ],
      defaultCategories: ['Venue', 'Food & Catering', 'Photography/Video', 'Music/Entertainment', 'Transport', 'Other'],
      sortOrder: 7,
    },
    {
      slug: 'custom-celebration',
      eventType: EventTypeSlug.OTHER,
      name: 'Custom Celebration / Reunion',
      description: 'Flexible template for family reunions, graduations, and custom gatherings.',
      defaultFunctions: [
        { title: 'Main Gathering', description: 'Join us for a joyful celebration.', dressCode: 'Festive', offsetDays: 0, startTime: '18:00', endTime: '22:00' },
      ],
      defaultCategories: DEFAULT_PLANNING_CATEGORIES,
      sortOrder: 8,
    },
  ];

  for (const tpl of templates) {
    await prisma.eventTemplate.upsert({
      where: { slug: tpl.slug },
      update: tpl,
      create: tpl,
    });
  }

  const themesToSeed = [
    {
      slug: RAM_MANDIR_THEME_META.slug,
      name: RAM_MANDIR_THEME_META.name,
      category: EventTypeSlug.WEDDING,
      description:
        'Inspired by Shri Ram Janmabhoomi Mandir, Ayodhya: Nagara shikhara arches, carved sandstone pillars, marigold & lotus motifs, saffron-ivory-gold palette, and optional Sanskrit shloka.',
      previewImageUrl: RAM_MANDIR_THEME_META.previewImageUrl,
      isPremium: false,
      isActive: true,
      defaultPalette: getRamMandirThemePalette(),
      defaultFonts: getRamMandirThemeFonts(),
      layoutConfig: { variant: 'ram-mandir-nagara-arch', motif: 'ayodhya-sandstone-saffron' },
    },
    {
      slug: STANDARD_THEME_SLUG,
      name: STANDARD_THEME_NAME,
      category: EventTypeSlug.WEDDING,
      description:
        'Signature Marble & Gold: deep emerald velvet, antique gold filigree arches, Carrara marble paper, jasmine & rose florals, and 3D keepsake box reveal.',
      previewImageUrl: '/images/themes/royal-mughal-emerald.svg',
      isPremium: false,
      isActive: true,
      defaultPalette: getStandardThemePalette(),
      defaultFonts: getStandardThemeFonts(),
      layoutConfig: { variant: 'emerald-ivory-arch', motif: 'signature-marble-gold' },
    },
  ];

  for (const theme of themesToSeed) {
    await prisma.invitationTheme.upsert({
      where: { slug: theme.slug },
      update: theme,
      create: theme,
    });
  }

  await prisma.invitationTheme.updateMany({
    where: { slug: { notIn: [RAM_MANDIR_THEME_META.slug, STANDARD_THEME_SLUG] } },
    data: { isActive: false },
  });

  for (const tpl of DEFAULT_CHECKLIST_TEMPLATES) {
    const existing = await prisma.checklistTemplate.findUnique({ where: { slug: tpl.slug } });
    const tplId = existing?.id || crypto.randomUUID();
    await prisma.checklistTemplate.upsert({
      where: { slug: tpl.slug },
      update: {
        name: tpl.name,
        eventType: tpl.eventType as EventTypeSlug | null,
        traditionCode: tpl.traditionCode,
        description: tpl.description,
        isActive: true,
      },
      create: {
        id: tplId,
        slug: tpl.slug,
        name: tpl.name,
        eventType: tpl.eventType as EventTypeSlug | null,
        traditionCode: tpl.traditionCode,
        description: tpl.description,
        isActive: true,
      },
    });
    const itemCount = await prisma.checklistTemplateItem.count({ where: { templateId: tplId } });
    if (itemCount === 0) {
      await prisma.checklistTemplateItem.createMany({
        data: tpl.items.map((item, idx) => ({
          id: crypto.randomUUID(),
          templateId: tplId,
          functionMatchKey: item.functionMatchKey || null,
          category: item.category,
          title: item.title,
          description: item.description || null,
          offsetDays: item.offsetDays,
          priority: item.priority as any,
          sortOrder: idx + 1,
        })),
      });
    }
  }

  const existingRateCount = await prisma.budgetRateCard.count();
  if (existingRateCount === 0) {
    await prisma.budgetRateCard.createMany({
      data: DEFAULT_BUDGET_RATE_CARDS.map((card) => ({
        id: crypto.randomUUID(),
        country: card.country,
        state: card.state || null,
        city: card.city || null,
        currency: card.currency,
        eventType: card.eventType ?? null,
        category: card.category,
        itemKey: card.itemKey,
        label: card.label,
        serviceTier: card.serviceTier as any,
        scopeType: card.scopeType as any,
        unitType: card.unitType as any,
        minRate: card.minRate,
        typicalRate: card.typicalRate,
        maxRate: card.maxRate,
        sourceLabel: card.sourceLabel,
        isActive: true,
      })),
    });
  }

  console.log(
    'Utsavly production reference seed completed (PlanConfig, EventTemplate, Ram Mandir & Emerald Ivory Themes).',
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
