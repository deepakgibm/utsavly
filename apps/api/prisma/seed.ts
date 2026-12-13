try {
  // Load .env in local dev; containerized runs inject env vars directly
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv/config');
} catch {
  // dotenv is optional when running inside production Docker containers
}
import {
  PrismaClient,
  PlatformRole,
  PlanTier,
  EventTypeSlug,
  EventStatus,
  EventMemberRole,
  InvitationStatus,
  RsvpStatus,
  TaskPriority,
  TaskStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import {
  ALL_COLLABORATOR_PERMISSIONS,
  DEFAULT_PLANNING_CATEGORIES,
  DEFAULT_WEDDING_FUNCTIONS,
  calculatePlanExpiryDate,
} from '@utsavly/shared';

const prisma = new PrismaClient();

function hashInviteToken(rawToken: string, pepper: string): string {
  return crypto.createHmac('sha256', pepper).update(rawToken).digest('hex');
}

function encryptInviteToken(rawToken: string, pepper: string): string {
  const key = crypto.createHash('sha256').update(pepper).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(rawToken, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${authTag.toString('hex')}.${encrypted.toString('hex')}`;
}

async function main() {
  const pepper = process.env.INVITE_TOKEN_PEPPER || 'utsavly-dev-invite-token-pepper-32chars';

  // 1. Seed Configurable Plan Tiers (No hardcoded prices)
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

  // 2. Seed 8 Event Templates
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

  // 3. Seed 7 Distinct Invitation Themes (5 Wedding + 1 Birthday + 1 Anniversary)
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
        primary: '#0E4D56',
        secondary: '#B9382C',
        accent: '#E09F3E',
        text: '#1F2426',
      },
      defaultFonts: { heading: 'DM Serif Display', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'geometric-jali', motif: 'contemporary-mandala' },
    },
    {
      slug: 'traditional-sanskriti',
      name: 'Traditional Sanskriti',
      category: EventTypeSlug.WEDDING,
      description: 'Auspicious kumkum red, turmeric gold, lotus kalash borders, and sacred heritage artistry.',
      previewImageUrl: '/images/themes/traditional-sanskriti.svg',
      isPremium: false,
      defaultPalette: {
        background: '#FDF4E3',
        surface: '#FFFDF8',
        primary: '#7A1C1C',
        secondary: '#8C3D08',
        accent: '#D99B26',
        text: '#321911',
      },
      defaultFonts: { heading: 'Rozha One', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'sacred-toran', motif: 'lotus-kalash' },
    },
    {
      slug: 'festive-birthday-bloom',
      name: 'Festive Birthday Bloom',
      category: EventTypeSlug.BIRTHDAY,
      description: 'Playful celebratory confetti accents, warm coral and gold highlights, and joyful card layout.',
      previewImageUrl: '/images/themes/birthday-bloom.svg',
      isPremium: false,
      defaultPalette: {
        background: '#FFFDF7',
        surface: '#FFFFFF',
        primary: '#8B2643',
        secondary: '#9E371B',
        accent: '#E2A83B',
        text: '#241B1E',
      },
      defaultFonts: { heading: 'Playfair Display', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'celebration-ribbon', motif: 'sparkle-confetti' },
    },
    {
      slug: 'golden-milestone-anniversary',
      name: 'Golden Milestone Anniversary',
      category: EventTypeSlug.ANNIVERSARY,
      description: 'Champagne velvet tones, timeless monogram emblem, and graceful evening celebration styling.',
      previewImageUrl: '/images/themes/anniversary-gold.svg',
      isPremium: false,
      defaultPalette: {
        background: '#F9F5EE',
        surface: '#FFFFFF',
        primary: '#4A2C35',
        secondary: '#7B5237',
        accent: '#C49A45',
        text: '#251D1A',
      },
      defaultFonts: { heading: 'Cormorant Garamond', body: 'Plus Jakarta Sans' },
      layoutConfig: { variant: 'monogram-crest', motif: 'golden-laurel' },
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

  // 4. Seed Admin & Demo Host User (non-production)
  if (process.env.NODE_ENV !== 'production') {
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@utsavly.local';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'AdminPassword123!';
    const adminHash = await argon2.hash(adminPassword);

    const now = new Date();
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        role: PlatformRole.ADMIN,
        planTier: PlanTier.PROFESSIONAL,
        subscriptionPlanCode: 'PROFESSIONAL_ANNUAL',
        subscriptionStatus: 'ACTIVE',
      },
      create: {
        email: adminEmail,
        fullName: 'Utsavly Platform Admin',
        passwordHash: adminHash,
        role: PlatformRole.ADMIN,
        planTier: PlanTier.PROFESSIONAL,
        subscriptionPlanCode: 'PROFESSIONAL_ANNUAL',
        subscriptionStatus: 'ACTIVE',
        subscriptionActivatedAt: now,
        subscriptionExpiresAt: calculatePlanExpiryDate('PROFESSIONAL_ANNUAL', now),
        subscriptionAutoRenew: false,
        emailVerifiedAt: now,
      },
    });

    const hostEmail = 'ananya.kapoor@utsavly.local';
    const hostHash = await argon2.hash('HostPassword123!');
    const hostUser = await prisma.user.upsert({
      where: { email: hostEmail },
      update: {},
      create: {
        email: hostEmail,
        phone: '+919876543210',
        fullName: 'Ananya Kapoor',
        passwordHash: hostHash,
        role: PlatformRole.USER,
        planTier: PlanTier.PREMIUM,
        subscriptionPlanCode: 'PREMIUM_ANNUAL',
        subscriptionStatus: 'ACTIVE',
        subscriptionActivatedAt: now,
        subscriptionExpiresAt: calculatePlanExpiryDate('PREMIUM_ANNUAL', now),
        subscriptionAutoRenew: false,
        emailVerifiedAt: now,
      },
    });

    const weddingTemplate = await prisma.eventTemplate.findUnique({ where: { slug: 'indian-wedding' } });
    const royalTheme = await prisma.invitationTheme.findUnique({ where: { slug: 'royal-indian-wedding' } });
    const birthdayTemplate = await prisma.eventTemplate.findUnique({ where: { slug: 'birthday-celebration' } });
    const birthdayTheme = await prisma.invitationTheme.findUnique({ where: { slug: 'festive-birthday-bloom' } });

    const existingDemoWedding = await prisma.event.findUnique({
      where: { slug: 'rahul-and-priya-wedding-demo' },
    });

    if (!existingDemoWedding && weddingTemplate && royalTheme) {
      const start = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
      const end = new Date(start.getTime() + 3 * 24 * 60 * 60 * 1000);
      const deadline = new Date(start.getTime() - 10 * 24 * 60 * 60 * 1000);

      const weddingEvent = await prisma.event.create({
        data: {
          ownerId: hostUser.id,
          templateId: weddingTemplate.id,
          eventType: EventTypeSlug.WEDDING,
          slug: 'rahul-and-priya-wedding-demo',
          title: 'Rahul & Priya Wedding',
          subtitle: 'Two Families, One Timeless Celebration',
          hostNames: 'Kapoor & Mehta Families',
          honoreePrimaryName: 'Rahul Mehta',
          honoreeSecondaryName: 'Priya Kapoor',
          familyNames: 'Smt. Sunita & Shri Rajesh Kapoor • Smt. Kavita & Shri Vikram Mehta',
          description:
            'With the blessings of our elders and loved ones, we joyfully invite you to celebrate three days of tradition, music, and togetherness in Jaipur.',
          startDate: start,
          endDate: end,
          timezone: 'Asia/Kolkata',
          city: 'Jaipur',
          primaryVenueName: 'Rambagh Heritage Courtyard',
          coverImageUrl: '/images/hero-indian-wedding.jpg',
          status: EventStatus.PUBLISHED,
          rsvpEnabled: true,
          rsvpDeadline: deadline,
          defaultMaxGuests: 4,
          allowAdultsChildren: true,
          attendeeNamesOptional: true,
          maybeResponseEnabled: true,
          travelNotes: 'Jaipur International Airport (JAI) is 25 minutes from the venue. Complimentary shuttle pickups are available upon RSVP confirmation.',
          guestContactPhone: '+91 98200 11223',
          guestContactEmail: 'celebrations@utsavly.local',
        },
      });

      await prisma.eventMember.create({
        data: {
          eventId: weddingEvent.id,
          userId: hostUser.id,
          invitedEmail: hostUser.email,
          role: EventMemberRole.OWNER,
          permissions: ALL_COLLABORATOR_PERMISSIONS,
          inviteStatus: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });

      await prisma.invitationDesign.create({
        data: {
          eventId: weddingEvent.id,
          themeId: royalTheme.id,
          isPublished: true,
          publishedAt: new Date(),
          headline: 'Shubh Vivah',
          subheadline: 'Together with their families',
          coupleOrHostNames: 'Rahul & Priya',
          familyBlessings: 'Mrs. Sunita & Mr. Rajesh Kapoor warmly invite you with the Mehta Family',
          invitationMessage:
            'Your presence and blessings mean the world to us as we begin our new journey together. Join us in Jaipur for three unforgettable days of rituals, melodies, and celebration.',
          coverImageUrl: '/images/hero-indian-wedding.jpg',
          galleryImageUrls: ['/images/themes/royal-indian.jpg', '/images/themes/floral-garden.jpg'],
          customPalette: royalTheme.defaultPalette as object,
          customFonts: royalTheme.defaultFonts as object,
          publishedSnapshot: {
            themeSlug: royalTheme.slug,
            themeName: royalTheme.name,
            headline: 'Shubh Vivah',
            subheadline: 'Together with their families',
            coupleOrHostNames: 'Rahul & Priya',
            familyBlessings: 'Mrs. Sunita & Mr. Rajesh Kapoor warmly invite you with the Mehta Family',
            invitationMessage:
              'Your presence and blessings mean the world to us as we begin our new journey together. Join us in Jaipur for three unforgettable days of rituals, melodies, and celebration.',
            coverImageUrl: '/images/hero-indian-wedding.jpg',
            galleryImageUrls: ['/images/themes/royal-indian.jpg', '/images/themes/floral-garden.jpg'],
            customPalette: royalTheme.defaultPalette,
            customFonts: royalTheme.defaultFonts,
          },
          visibleSections: {
            hero: true,
            story: true,
            functions: true,
            venue: true,
            travel: true,
            rsvp: true,
            wishlist: true,
            announcements: true,
            contacts: true,
          },
        },
      });

      const venue = await prisma.venue.create({
        data: {
          eventId: weddingEvent.id,
          name: 'Rambagh Heritage Courtyard',
          addressLine: 'Bhawani Singh Road, Rambagh',
          city: 'Jaipur',
          state: 'Rajasthan',
          postalCode: '302005',
          country: 'India',
          googleMapsUrl: 'https://maps.google.com/?q=Rambagh+Palace+Jaipur',
          landmark: 'Near Central Park Gate 2',
          parkingNotes: 'Valet parking available at the East Courtyard gate.',
        },
      });

      for (let i = 0; i < DEFAULT_WEDDING_FUNCTIONS.length; i++) {
        const fn = DEFAULT_WEDDING_FUNCTIONS[i];
        const fnDate = new Date(start.getTime() + fn.offsetDays * 24 * 60 * 60 * 1000);
        await prisma.eventFunction.create({
          data: {
            eventId: weddingEvent.id,
            venueId: venue.id,
            title: fn.title,
            description: fn.description,
            functionDate: fnDate,
            startTime: fn.startTime,
            endTime: fn.endTime,
            venueName: venue.name,
            address: `${venue.addressLine}, ${venue.city}`,
            googleMapsUrl: venue.googleMapsUrl,
            dressCode: fn.dressCode,
            isPublished: true,
            sortOrder: i + 1,
          },
        });
      }

      const categoryMap: Record<string, string> = {};
      for (let i = 0; i < DEFAULT_PLANNING_CATEGORIES.length; i++) {
        const cat = await prisma.planningCategory.create({
          data: {
            eventId: weddingEvent.id,
            name: DEFAULT_PLANNING_CATEGORIES[i],
            sortOrder: i + 1,
          },
        });
        categoryMap[cat.name] = cat.id;
      }

      await prisma.planningTask.createMany({
        data: [
          {
            eventId: weddingEvent.id,
            categoryId: categoryMap['Venue'],
            createdById: hostUser.id,
            assignedName: 'Rajesh Kapoor',
            title: 'Finalize floral mandap layout with venue team',
            description: 'Confirm courtyard dimensions and marigold canopy rigging.',
            dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
            priority: TaskPriority.HIGH,
            status: TaskStatus.IN_PROGRESS,
            privateNotes: 'Vendor quoted INR 1.8L inclusive of lighting.',
          },
          {
            eventId: weddingEvent.id,
            categoryId: categoryMap['Food & Catering'],
            createdById: hostUser.id,
            assignedName: 'Sunita Kapoor',
            title: 'Approve Rajasthani dinner & chaat tasting menu',
            description: 'Ensure Jain and nut-free options are marked clearly.',
            dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
            priority: TaskPriority.MEDIUM,
            status: TaskStatus.TODO,
          },
          {
            eventId: weddingEvent.id,
            categoryId: categoryMap['Photography/Video'],
            createdById: hostUser.id,
            assignedName: 'Ananya Kapoor',
            title: 'Share function shot list with candid photographers',
            dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            priority: TaskPriority.URGENT,
            status: TaskStatus.TODO,
          },
        ],
      });

      const demoHouseholds = [
        {
          householdName: 'Sharma Family',
          primaryContactName: 'Raj Sharma',
          phone: '+919811112233',
          email: 'raj.sharma@example.com',
          familySide: 'Bride Family',
          guestGroup: 'Relatives',
          maxAttendees: 3,
          rawToken: 'demo-sharma-family-token',
          status: InvitationStatus.SENT,
          rsvpStatus: RsvpStatus.PENDING,
          members: [
            { fullName: 'Raj Sharma', isChild: false, ageGroup: 'ADULT' },
            { fullName: 'Neha Sharma', isChild: false, ageGroup: 'ADULT' },
            { fullName: 'Aarav Sharma', isChild: true, ageGroup: 'CHILD' },
          ],
        },
        {
          householdName: 'Verma Family',
          primaryContactName: 'Vikram Verma',
          phone: '+919822223344',
          email: 'vikram.verma@example.com',
          familySide: 'Groom Family',
          guestGroup: 'Friends',
          maxAttendees: 4,
          rawToken: 'demo-verma-family-token',
          status: InvitationStatus.RESPONDED,
          rsvpStatus: RsvpStatus.ACCEPTED,
          adultsCount: 2,
          childrenCount: 1,
          members: [
            { fullName: 'Vikram Verma', isChild: false, ageGroup: 'ADULT' },
            { fullName: 'Meera Verma', isChild: false, ageGroup: 'ADULT' },
            { fullName: 'Diya Verma', isChild: true, ageGroup: 'CHILD' },
          ],
        },
      ];

      for (const hh of demoHouseholds) {
        const created = await prisma.guestHousehold.create({
          data: {
            eventId: weddingEvent.id,
            householdName: hh.householdName,
            primaryContactName: hh.primaryContactName,
            phone: hh.phone,
            email: hh.email,
            familySide: hh.familySide,
            guestGroup: hh.guestGroup,
            maxAttendees: hh.maxAttendees,
            invitationStatus: hh.status,
            tokenHash: hashInviteToken(hh.rawToken, pepper),
            encryptedToken: encryptInviteToken(hh.rawToken, pepper),
            tokenIssuedAt: new Date(),
            members: {
              create: hh.members,
            },
          },
        });

        await prisma.rSVP.create({
          data: {
            eventId: weddingEvent.id,
            householdId: created.id,
            status: hh.rsvpStatus,
            adultsCount: hh.adultsCount ?? 0,
            childrenCount: hh.childrenCount ?? 0,
            attendeeNames: hh.rsvpStatus === RsvpStatus.ACCEPTED ? hh.members.map((m) => m.fullName) : [],
            respondedAt: hh.rsvpStatus === RsvpStatus.ACCEPTED ? new Date() : null,
          },
        });
      }

      await prisma.giftItem.createMany({
        data: [
          {
            eventId: weddingEvent.id,
            title: 'Kerala Backwaters Honeymoon Suite',
            description: 'Contribute toward a serene houseboat & wellness retreat for the newlyweds.',
            category: 'Honeymoon Contribution',
            targetAmount: 25000,
            currency: 'INR',
            allowMultiplePledges: true,
            quantity: 5,
            sortOrder: 1,
          },
          {
            eventId: weddingEvent.id,
            title: 'Artisanal Brass & Ceramic Dining Set',
            description: 'Handcrafted 24-piece festive tableware for their new home.',
            category: 'Home & Kitchen',
            targetAmount: 14500,
            currency: 'INR',
            allowMultiplePledges: false,
            quantity: 1,
            sortOrder: 2,
          },
        ],
      });

      await prisma.announcement.create({
        data: {
          eventId: weddingEvent.id,
          title: 'Airport Shuttle Schedule Updated',
          message: 'Shuttles depart Jaipur Airport every 45 minutes between 9:00 AM and 8:00 PM on February 10.',
          isPublished: true,
          publishedAt: new Date(),
        },
      });
    }

    // Second demo event to showcase multi-event switching
    const existingBirthday = await prisma.event.findUnique({
      where: { slug: 'aarav-5th-birthday-demo' },
    });

    if (!existingBirthday && birthdayTemplate && birthdayTheme) {
      const bdayDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
      const bdayEvent = await prisma.event.create({
        data: {
          ownerId: hostUser.id,
          templateId: birthdayTemplate.id,
          eventType: EventTypeSlug.BIRTHDAY,
          slug: 'aarav-5th-birthday-demo',
          title: "Aarav's 5th Birthday",
          subtitle: 'Join us for magic, cake & laughter!',
          hostNames: 'Ananya & Rohan Kapoor',
          honoreePrimaryName: 'Aarav',
          description: 'Come celebrate Aarav turning five with puppet shows, games, and dinner.',
          startDate: bdayDate,
          endDate: bdayDate,
          timezone: 'Asia/Kolkata',
          city: 'Mumbai',
          primaryVenueName: 'The Garden Pavilion, Bandra',
          status: EventStatus.DRAFT,
          defaultMaxGuests: 3,
        },
      });

      await prisma.eventMember.create({
        data: {
          eventId: bdayEvent.id,
          userId: hostUser.id,
          invitedEmail: hostUser.email,
          role: EventMemberRole.OWNER,
          permissions: ALL_COLLABORATOR_PERMISSIONS,
          inviteStatus: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });

      await prisma.invitationDesign.create({
        data: {
          eventId: bdayEvent.id,
          themeId: birthdayTheme.id,
          isPublished: false,
          headline: "Aarav Turns Five!",
          subheadline: 'Save the Afternoon',
          coupleOrHostNames: 'Aarav Kapoor',
          invitationMessage: 'We would love for your family to join us for an afternoon of cake, crafts, and giggles.',
          customPalette: birthdayTheme.defaultPalette as object,
          customFonts: birthdayTheme.defaultFonts as object,
        },
      });
    }
  }

  console.log('Utsavly seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
