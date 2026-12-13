try {
  // Load .env in local dev; containerized runs inject env vars directly
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv/config');
} catch {
  // dotenv is optional when running inside production Docker containers
}
import { EventTypeSlug, PlanTier, PrismaClient } from '@prisma/client';
import { DEFAULT_PLANNING_CATEGORIES, DEFAULT_WEDDING_FUNCTIONS } from '@utsavly/shared';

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

  const themes = [
    {
      slug: 'royal-indian-wedding',
      name: 'Royal Indian Wedding',
      category: EventTypeSlug.WEDDING,
      description: 'Regal burgundy silk, antique gold filigree arches, and palace-inspired serif typography.',
      previewImageUrl: '/images/themes/royal-indian.jpg',
      isPremium: false,
      defaultPalette: {
        background: '#FAF5EE',
        surface: '#FFFFFF',
        primary: '#5C1124',
        secondary: '#8A1C33',
        accent: '#C69749',
        text: '#2A181B',
      },
      defaultFonts: { heading: 'Cormorant Garamond', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'royal-arch', motif: 'palace-filigree' },
    },
    {
      slug: 'minimal-luxury',
      name: 'Minimal Luxury',
      category: EventTypeSlug.WEDDING,
      description: 'Warm ivory canvas, champagne hairlines, editorial whitespace, and refined monochrome elegance.',
      previewImageUrl: '/images/themes/minimal-luxury.svg',
      isPremium: false,
      defaultPalette: {
        background: '#FCFBF8',
        surface: '#FFFFFF',
        primary: '#2F2622',
        secondary: '#6B5B51',
        accent: '#B9986B',
        text: '#1E1916',
      },
      defaultFonts: { heading: 'Playfair Display', body: 'Inter' },
      layoutConfig: { variant: 'editorial-frame', motif: 'champagne-hairline' },
    },
    {
      slug: 'floral-garden',
      name: 'Floral Garden',
      category: EventTypeSlug.WEDDING,
      description: 'Soft rosewater ivory, sage botanicals, delicate floral borders, and sunlit daytime warmth.',
      previewImageUrl: '/images/themes/floral-garden.jpg',
      isPremium: false,
      defaultPalette: {
        background: '#FBF7F5',
        surface: '#FFFFFF',
        primary: '#4A5D4E',
        secondary: '#7E3F49',
        accent: '#D4A373',
        text: '#2B2B28',
      },
      defaultFonts: { heading: 'Cormorant Garamond', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'botanical-crest', motif: 'watercolor-floral' },
    },
    {
      slug: 'modern-indian',
      name: 'Modern Indian',
      category: EventTypeSlug.WEDDING,
      description: 'Vibrant marigold, deep terracotta, peacock teal, and contemporary geometric jali patterns.',
      previewImageUrl: '/images/themes/modern-indian.jpg',
      isPremium: true,
      defaultPalette: {
        background: '#FFF9F2',
        surface: '#FFFFFF',
        primary: '#0F4C5C',
        secondary: '#9A031E',
        accent: '#E36414',
        text: '#1F1B18',
      },
      defaultFonts: { heading: 'Playfair Display', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'modern-split', motif: 'geometric-jali' },
    },
    {
      slug: 'traditional-sanskriti',
      name: 'Traditional Sanskriti',
      category: EventTypeSlug.WEDDING,
      description: 'Classic sindoor vermilion, warm turmeric parchment, kalash motifs, and sacred wedding blessings.',
      previewImageUrl: '/images/themes/traditional-sanskriti.svg',
      isPremium: false,
      defaultPalette: {
        background: '#FBF3E4',
        surface: '#FFFDF8',
        primary: '#8B1E1E',
        secondary: '#B45309',
        accent: '#D97706',
        text: '#2D1A12',
      },
      defaultFonts: { heading: 'Cormorant Garamond', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'sanskriti-scroll', motif: 'kalash-mandala' },
    },
    {
      slug: 'festive-birthday-bloom',
      name: 'Festive Birthday Bloom',
      category: EventTypeSlug.BIRTHDAY,
      description: 'Joyful coral, saffron gold, and celebratory warmth designed for birthdays and family milestones.',
      previewImageUrl: '/images/themes/birthday-bloom.svg',
      isPremium: false,
      defaultPalette: {
        background: '#FFF8F4',
        surface: '#FFFFFF',
        primary: '#9D2933',
        secondary: '#D97706',
        accent: '#F59E0B',
        text: '#261C1E',
      },
      defaultFonts: { heading: 'Playfair Display', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'celebration-banner', motif: 'festive-confetti' },
    },
    {
      slug: 'golden-milestone-anniversary',
      name: 'Golden Milestone Anniversary',
      category: EventTypeSlug.ANNIVERSARY,
      description: 'Antique champagne gold, deep burgundy accents, and timeless typography for milestone anniversaries.',
      previewImageUrl: '/images/themes/anniversary-gold.svg',
      isPremium: false,
      defaultPalette: {
        background: '#FAF6EE',
        surface: '#FFFFFF',
        primary: '#4A1525',
        secondary: '#8C6239',
        accent: '#C59B43',
        text: '#231A1D',
      },
      defaultFonts: { heading: 'Cormorant Garamond', body: 'Inter' },
      layoutConfig: { variant: 'milestone-crest', motif: 'laurel-gold' },
    },
    {
      slug: 'royal-mughal-emerald',
      name: 'Royal Mughal Emerald',
      category: EventTypeSlug.WEDDING,
      description: 'Deep Mughal emerald velvet, antique gold filigree, 3D jewelry-box reveal, pull-scroll date, and interactive coverflow festivities.',
      previewImageUrl: '/images/themes/royal-mughal-emerald.svg',
      isPremium: true,
      defaultPalette: {
        background: '#FBF7EE',
        surface: '#FFFDF8',
        primary: '#0B5D4B',
        secondary: '#063B2F',
        accent: '#B8892F',
        text: '#2B2A26',
      },
      defaultFonts: { heading: 'Cormorant Garamond', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'mughal-emerald-arch', motif: 'jewelry-box-emerald' },
    },
    {
      slug: 'ram-mandir-ayodhya',
      name: 'Ram Mandir – Ayodhya',
      category: EventTypeSlug.WEDDING,
      description: 'Traditional Nagara sandstone temple architecture, saffron & ivory surfaces, antique gold borders, marigold & lotus motifs, and rich visual customization.',
      previewImageUrl: '/images/themes/ram-mandir-ayodhya.svg',
      isPremium: true,
      defaultPalette: {
        background: '#F9F3E7',
        surface: '#F1E5D0',
        primary: '#D97732',
        secondary: '#A94F20',
        accent: '#B58A42',
        text: '#29221C',
      },
      defaultFonts: { heading: 'Playfair Display', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'nagara-shikhara-arch', motif: 'ram-mandir-ayodhya' },
    },
  ];

  for (const theme of themes) {
    await prisma.invitationTheme.upsert({
      where: { slug: theme.slug },
      update: theme,
      create: theme,
    });
  }

  console.log('Utsavly production reference seed completed (PlanConfig, EventTemplate, InvitationTheme).');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
