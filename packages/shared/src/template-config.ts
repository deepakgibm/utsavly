export const RAM_MANDIR_THEME_SLUG = 'ram-mandir-ayodhya';

export const RAM_MANDIR_DEFAULT_PALETTE = {
  background: '#F9F3E7',
  surface: '#F1E5D0',
  primary: '#D97732',
  secondary: '#A94F20',
  accent: '#B58A42',
  text: '#29221C',
  sandstone: '#E9D5B0',
  lightSandstone: '#F1E5D0',
  ivory: '#F9F3E7',
  templeRed: '#7C2923',
  sacredGreen: '#386044',
  darkBrown: '#4B3025',
} as const;

export interface RamMandirColorVariation {
  id: 'saffron-gold' | 'ivory-gold' | 'sandstone-red' | 'traditional-green';
  name: string;
  colors: Partial<AdvancedThemeColors>;
  paletteSync: Record<string, string>;
}

export const RAM_MANDIR_COLOR_VARIATIONS: RamMandirColorVariation[] = [
  {
    id: 'saffron-gold',
    name: 'Saffron & Gold (Default)',
    colors: {
      primaryBackground: '#F9F3E7',
      secondaryBackground: '#E9D5B0',
      sectionBackground: '#F1E5D0',
      foreground: '#4B3025',
      headingColor: '#7C2923',
      bodyTextColor: '#29221C',
      coupleNameColor: '#A94F20',
      eventTitleColor: '#A94F20',
      borderColor: '#B58A42',
      buttonColor: '#D97732',
      iconColor: '#D97732',
      decorativeColor: '#B58A42',
    },
    paletteSync: {
      background: '#F9F3E7',
      surface: '#F1E5D0',
      primary: '#D97732',
      secondary: '#A94F20',
      accent: '#B58A42',
      text: '#29221C',
    },
  },
  {
    id: 'ivory-gold',
    name: 'Ivory & Antique Gold',
    colors: {
      primaryBackground: '#FFFDF8',
      secondaryBackground: '#EFE4CE',
      sectionBackground: '#F9F3E7',
      foreground: '#4B3025',
      headingColor: '#7D561A',
      bodyTextColor: '#29221C',
      coupleNameColor: '#7D561A',
      eventTitleColor: '#8B5A1B',
      borderColor: '#B58A42',
      buttonColor: '#7D561A',
      iconColor: '#8B5A1B',
      decorativeColor: '#B58A42',
    },
    paletteSync: {
      background: '#FFFDF8',
      surface: '#F9F3E7',
      primary: '#7D561A',
      secondary: '#5C3D12',
      accent: '#B58A42',
      text: '#29221C',
    },
  },
  {
    id: 'sandstone-red',
    name: 'Sandstone & Temple Red',
    colors: {
      primaryBackground: '#FBF5EA',
      secondaryBackground: '#E9D5B0',
      sectionBackground: '#F4E8D2',
      foreground: '#3F221C',
      headingColor: '#7C2923',
      bodyTextColor: '#29221C',
      coupleNameColor: '#7C2923',
      eventTitleColor: '#A94F20',
      borderColor: '#B58A42',
      buttonColor: '#7C2923',
      iconColor: '#D97732',
      decorativeColor: '#B58A42',
    },
    paletteSync: {
      background: '#FBF5EA',
      surface: '#F4E8D2',
      primary: '#7C2923',
      secondary: '#A94F20',
      accent: '#B58A42',
      text: '#29221C',
    },
  },
  {
    id: 'traditional-green',
    name: 'Traditional Sacred Green & Gold',
    colors: {
      primaryBackground: '#F9F4E8',
      secondaryBackground: '#E7DAC0',
      sectionBackground: '#F3EBDA',
      foreground: '#2C3B2D',
      headingColor: '#386044',
      bodyTextColor: '#29221C',
      coupleNameColor: '#386044',
      eventTitleColor: '#A94F20',
      borderColor: '#B58A42',
      buttonColor: '#386044',
      iconColor: '#D97732',
      decorativeColor: '#B58A42',
    },
    paletteSync: {
      background: '#F9F4E8',
      surface: '#F3EBDA',
      primary: '#386044',
      secondary: '#A94F20',
      accent: '#B58A42',
      text: '#29221C',
    },
  },
];

export interface AdvancedThemeColors {
  primaryBackground: string;
  secondaryBackground: string;
  sectionBackground: string;
  foreground: string;
  headingColor: string;
  bodyTextColor: string;
  coupleNameColor: string;
  eventTitleColor: string;
  borderColor: string;
  buttonColor: string;
  iconColor: string;
  decorativeColor: string;
  gradientEnabled: boolean;
  gradientFrom: string;
  gradientTo: string;
  gradientDirection: 'to-b' | 'to-br' | 'to-r' | 'to-tr';
  gradientOpacity: number;
}

export type SectionBgKey =
  | 'opening'
  | 'hero'
  | 'invitation'
  | 'gallery'
  | 'events'
  | 'travel'
  | 'countdown'
  | 'venue'
  | 'footer';

export type SectionPatternKind =
  | 'none'
  | 'sandstone'
  | 'lotus-mandala'
  | 'nagara-carving'
  | 'rangoli';

export interface SectionBackgroundConfig {
  mode: 'default' | 'solid' | 'gradient' | 'image' | 'pattern';
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientDirection: 'to-b' | 'to-br' | 'to-r';
  imageUrl: string;
  pattern: SectionPatternKind;
  overlayColor: string;
  overlayOpacity: number;
}

export interface TemplateImageSlot {
  url: string;
  focalX: number;
  focalY: number;
  zoom: number;
  fitMode: 'fill' | 'fit';
  opacity: number;
  position: 'center' | 'top' | 'bottom' | 'left' | 'right';
}

export type GalleryPhotoRole = 'couple' | 'bride' | 'groom' | 'pre-wedding' | 'gallery';

export interface TemplateGalleryItem {
  id: string;
  url: string;
  caption: string;
  role: GalleryPhotoRole;
  focalX: number;
  focalY: number;
  zoom: number;
  fitMode: 'fill' | 'fit';
  opacity: number;
}

export interface EventCardOverride {
  imageUrl?: string;
  backgroundUrl?: string;
  backgroundColor?: string;
  iconKey?: string;
}

export interface ArchitecturalDecorationsConfig {
  templeArch: boolean;
  carvedPillars: boolean;
  decorativeBorders: boolean;
  floralOrnaments: boolean;
  lotusMotifs: boolean;
  diyaGlow: boolean;
  templeBells: boolean;
  rangoliPatterns: boolean;
  weddingMotifs: boolean;
  heroShowPhoto: boolean;
  footerShowCouplePhoto: boolean;
}

export type FontFamilyOption =
  | 'Cormorant Garamond'
  | 'Playfair Display'
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'Noto Serif Devanagari'
  | 'Noto Sans Devanagari';

export interface TypographySlotConfig {
  fontFamily: FontFamilyOption;
  fontSizeScale: number;
  fontWeight: '400' | '500' | '600' | '700';
  letterSpacing: 'tight' | 'normal' | 'wide' | 'wider';
  lineHeight: 'snug' | 'normal' | 'relaxed';
  align: 'left' | 'center' | 'right';
}

export interface TypographyConfig {
  coupleName: TypographySlotConfig;
  heading: TypographySlotConfig;
  body: TypographySlotConfig;
  eventTitle: TypographySlotConfig;
}

export type ReorderableSectionKey =
  | 'hero'
  | 'invitation'
  | 'countdown'
  | 'gallery'
  | 'events'
  | 'travel'
  | 'venue'
  | 'rsvp'
  | 'wishlist'
  | 'announcements';

export const DEFAULT_SECTION_ORDER: ReorderableSectionKey[] = [
  'hero',
  'invitation',
  'countdown',
  'gallery',
  'events',
  'travel',
  'venue',
  'rsvp',
  'wishlist',
  'announcements',
];

export interface HostTravelEntry {
  id: string;
  transportMode: 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAR' | 'OTHER';
  transportName: string;
  carrierNumber: string;
  departureLocation: string;
  arrivalLocation: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  travellersCount: number;
  instructions: string;
  mapUrl?: string;
}

export interface HostAccommodationEntry {
  id: string;
  hotelName: string;
  hotelAddress: string;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  roomsCount: number;
  guestsCount: number;
  contactDetails: string;
  mapUrl?: string;
}

export interface TemplateAnimationsConfig {
  enabled: boolean;
  openingReveal: boolean;
  scrollReveal: boolean;
  diyaGlow: boolean;
  floatingPetals: boolean;
}

export interface TemplateAudioConfig {
  enabled: boolean;
  autoplayOnOpen: boolean;
  preset: 'temple-chime' | 'shehnai-chime' | 'custom';
  trackUrl: string;
  trackTitle: string;
  volume: number;
}

export interface TemplateCustomConfig {
  colors: AdvancedThemeColors;
  backgrounds: Record<SectionBgKey, SectionBackgroundConfig>;
  images: {
    templeBackground: TemplateImageSlot;
    couplePhoto: TemplateImageSlot;
    bridePhoto: TemplateImageSlot;
    groomPhoto: TemplateImageSlot;
    headerImage: TemplateImageSlot;
    footerImage: TemplateImageSlot;
    venueImage: TemplateImageSlot;
    sideDecorImage: TemplateImageSlot;
    centerIllustrationImage: TemplateImageSlot;
    floralOrnamentImage: TemplateImageSlot;
    templeElementImage: TemplateImageSlot;
  };
  galleryItems: TemplateGalleryItem[];
  eventOverrides: Record<string, EventCardOverride>;
  decorations: ArchitecturalDecorationsConfig;
  typography: TypographyConfig;
  content: {
    headerTagline: string;
    openingBlurb: string;
    openingSubBlurb: string;
    openingCtaLabel: string;
    heroShortMessage: string;
    invitationHeading: string;
    sanskritShloka: string;
    shlokaMeaning: string;
    hindiInvitationText: string;
    showShloka: boolean;
    brideFullName: string;
    groomFullName: string;
    brideParents: string;
    groomParents: string;
    countdownTitle: string;
    countdownTargetDate: string;
    closingMessage: string;
  };
  sectionOrder: ReorderableSectionKey[];
  travelEntries: HostTravelEntry[];
  accommodations: HostAccommodationEntry[];
  animations: TemplateAnimationsConfig;
  audio: TemplateAudioConfig;
}

const DEFAULT_SLOT: TemplateImageSlot = {
  url: '',
  focalX: 50,
  focalY: 35,
  zoom: 1,
  fitMode: 'fill',
  opacity: 100,
  position: 'center',
};

const DEFAULT_SECTION_BG: SectionBackgroundConfig = {
  mode: 'default',
  solidColor: RAM_MANDIR_DEFAULT_PALETTE.ivory,
  gradientFrom: RAM_MANDIR_DEFAULT_PALETTE.ivory,
  gradientTo: RAM_MANDIR_DEFAULT_PALETTE.sandstone,
  gradientDirection: 'to-b',
  imageUrl: '',
  pattern: 'none',
  overlayColor: '#F9F3E7',
  overlayOpacity: 20,
};

export function getDefaultRamMandirConfig(): TemplateCustomConfig {
  return {
    colors: {
      primaryBackground: RAM_MANDIR_DEFAULT_PALETTE.ivory,
      secondaryBackground: RAM_MANDIR_DEFAULT_PALETTE.sandstone,
      sectionBackground: RAM_MANDIR_DEFAULT_PALETTE.lightSandstone,
      foreground: RAM_MANDIR_DEFAULT_PALETTE.darkBrown,
      headingColor: RAM_MANDIR_DEFAULT_PALETTE.templeRed,
      bodyTextColor: RAM_MANDIR_DEFAULT_PALETTE.text,
      coupleNameColor: RAM_MANDIR_DEFAULT_PALETTE.secondary,
      eventTitleColor: RAM_MANDIR_DEFAULT_PALETTE.templeRed,
      borderColor: RAM_MANDIR_DEFAULT_PALETTE.accent,
      buttonColor: RAM_MANDIR_DEFAULT_PALETTE.primary,
      iconColor: RAM_MANDIR_DEFAULT_PALETTE.primary,
      decorativeColor: RAM_MANDIR_DEFAULT_PALETTE.accent,
      gradientEnabled: false,
      gradientFrom: RAM_MANDIR_DEFAULT_PALETTE.ivory,
      gradientTo: RAM_MANDIR_DEFAULT_PALETTE.sandstone,
      gradientDirection: 'to-b',
      gradientOpacity: 100,
    },
    backgrounds: {
      opening: { ...DEFAULT_SECTION_BG, pattern: 'sandstone' },
      hero: { ...DEFAULT_SECTION_BG, pattern: 'nagara-carving' },
      invitation: { ...DEFAULT_SECTION_BG, solidColor: RAM_MANDIR_DEFAULT_PALETTE.ivory },
      gallery: { ...DEFAULT_SECTION_BG },
      events: { ...DEFAULT_SECTION_BG, pattern: 'lotus-mandala' },
      travel: { ...DEFAULT_SECTION_BG },
      countdown: { ...DEFAULT_SECTION_BG, solidColor: RAM_MANDIR_DEFAULT_PALETTE.sandstone },
      venue: { ...DEFAULT_SECTION_BG },
      footer: { ...DEFAULT_SECTION_BG, solidColor: RAM_MANDIR_DEFAULT_PALETTE.secondary },
    },
    images: {
      templeBackground: { ...DEFAULT_SLOT, opacity: 30 },
      couplePhoto: { ...DEFAULT_SLOT },
      bridePhoto: { ...DEFAULT_SLOT },
      groomPhoto: { ...DEFAULT_SLOT },
      headerImage: { ...DEFAULT_SLOT },
      footerImage: { ...DEFAULT_SLOT },
      venueImage: { ...DEFAULT_SLOT },
      sideDecorImage: { ...DEFAULT_SLOT },
      centerIllustrationImage: { ...DEFAULT_SLOT },
      floralOrnamentImage: { ...DEFAULT_SLOT },
      templeElementImage: { ...DEFAULT_SLOT },
    },
    galleryItems: [],
    eventOverrides: {},
    decorations: {
      templeArch: true,
      carvedPillars: true,
      decorativeBorders: true,
      floralOrnaments: true,
      lotusMotifs: true,
      diyaGlow: true,
      templeBells: true,
      rangoliPatterns: true,
      weddingMotifs: true,
      heroShowPhoto: true,
      footerShowCouplePhoto: false,
    },
    typography: {
      coupleName: {
        fontFamily: 'Cormorant Garamond',
        fontSizeScale: 1,
        fontWeight: '600',
        letterSpacing: 'normal',
        lineHeight: 'snug',
        align: 'center',
      },
      heading: {
        fontFamily: 'Playfair Display',
        fontSizeScale: 1,
        fontWeight: '600',
        letterSpacing: 'normal',
        lineHeight: 'snug',
        align: 'center',
      },
      body: {
        fontFamily: 'Plus Jakarta Sans',
        fontSizeScale: 1,
        fontWeight: '400',
        letterSpacing: 'normal',
        lineHeight: 'relaxed',
        align: 'center',
      },
      eventTitle: {
        fontFamily: 'Cormorant Garamond',
        fontSizeScale: 1,
        fontWeight: '600',
        letterSpacing: 'normal',
        lineHeight: 'snug',
        align: 'left',
      },
    },
    content: {
      headerTagline: 'श्री राम जय राम जय जय राम',
      openingBlurb: 'With the blessings of Shri Ram',
      openingSubBlurb: 'Request the pleasure of your gracious presence',
      openingCtaLabel: 'Enter Sacred Invitation',
      heroShortMessage: '',
      invitationHeading: 'An Auspicious Beginning',
      sanskritShloka:
        'मङ्गलम् भगवान् विष्णुः मङ्गलम् गरुड़ध्वजः। मङ्गलम् पुण्डरीकाक्षः मङ्गलाय तनो हरिः॥',
      shlokaMeaning: 'May the auspicious grace of Shri Hari bless this sacred union.',
      hindiInvitationText: '',
      showShloka: true,
      brideFullName: '',
      groomFullName: '',
      brideParents: '',
      groomParents: '',
      countdownTitle: 'Counting Down to the Shubh Muhurat',
      countdownTargetDate: '',
      closingMessage:
        'With the blessings of the Almighty and the love of our families, we look forward to celebrating this special occasion with you.',
    },
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    travelEntries: [],
    accommodations: [],
    animations: {
      enabled: true,
      openingReveal: true,
      scrollReveal: true,
      diyaGlow: true,
      floatingPetals: true,
    },
    audio: {
      enabled: true,
      autoplayOnOpen: false,
      preset: 'temple-chime',
      trackUrl: '',
      trackTitle: 'Sacred Temple Chimes',
      volume: 70,
    },
  };
}

const VALID_FONTS = new Set<FontFamilyOption>([
  'Cormorant Garamond',
  'Playfair Display',
  'Plus Jakarta Sans',
  'Inter',
  'Noto Serif Devanagari',
  'Noto Sans Devanagari',
]);

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function str(val: unknown, fallback: string, maxLen = 400): string {
  return typeof val === 'string' ? val.slice(0, maxLen) : fallback;
}

function bool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function normalizeImageSlot(
  raw: unknown,
  fallback: TemplateImageSlot,
): TemplateImageSlot {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<TemplateImageSlot>;
  const pos =
    o.position === 'top' ||
    o.position === 'bottom' ||
    o.position === 'left' ||
    o.position === 'right' ||
    o.position === 'center'
      ? o.position
      : fallback.position;
  return {
    url: str(o.url, fallback.url, 500),
    focalX: clampNum(o.focalX, 0, 100, fallback.focalX),
    focalY: clampNum(o.focalY, 0, 100, fallback.focalY),
    zoom: clampNum(o.zoom, 1, 3, fallback.zoom),
    fitMode: o.fitMode === 'fit' ? 'fit' : 'fill',
    opacity: clampNum(o.opacity, 0, 100, fallback.opacity),
    position: pos,
  };
}

function normalizeSectionBg(
  raw: unknown,
  fallback: SectionBackgroundConfig,
): SectionBackgroundConfig {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<SectionBackgroundConfig>;
  const mode =
    o.mode === 'solid' ||
    o.mode === 'gradient' ||
    o.mode === 'image' ||
    o.mode === 'pattern' ||
    o.mode === 'default'
      ? o.mode
      : fallback.mode;
  const pattern =
    o.pattern === 'sandstone' ||
    o.pattern === 'lotus-mandala' ||
    o.pattern === 'nagara-carving' ||
    o.pattern === 'rangoli' ||
    o.pattern === 'none'
      ? o.pattern
      : fallback.pattern;
  const dir =
    o.gradientDirection === 'to-b' ||
    o.gradientDirection === 'to-br' ||
    o.gradientDirection === 'to-r'
      ? o.gradientDirection
      : fallback.gradientDirection;
  return {
    mode,
    solidColor: str(o.solidColor, fallback.solidColor, 32),
    gradientFrom: str(o.gradientFrom, fallback.gradientFrom, 32),
    gradientTo: str(o.gradientTo, fallback.gradientTo, 32),
    gradientDirection: dir,
    imageUrl: str(o.imageUrl, fallback.imageUrl, 500),
    pattern,
    overlayColor: str(o.overlayColor, fallback.overlayColor, 32),
    overlayOpacity: clampNum(o.overlayOpacity, 0, 90, fallback.overlayOpacity),
  };
}

function normalizeTypoSlot(
  raw: unknown,
  fallback: TypographySlotConfig,
): TypographySlotConfig {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<TypographySlotConfig>;
  const fontFamily =
    o.fontFamily && VALID_FONTS.has(o.fontFamily) ? o.fontFamily : fallback.fontFamily;
  const fontWeight =
    o.fontWeight === '400' ||
    o.fontWeight === '500' ||
    o.fontWeight === '600' ||
    o.fontWeight === '700'
      ? o.fontWeight
      : fallback.fontWeight;
  const letterSpacing =
    o.letterSpacing === 'tight' ||
    o.letterSpacing === 'normal' ||
    o.letterSpacing === 'wide' ||
    o.letterSpacing === 'wider'
      ? o.letterSpacing
      : fallback.letterSpacing;
  const lineHeight =
    o.lineHeight === 'snug' || o.lineHeight === 'normal' || o.lineHeight === 'relaxed'
      ? o.lineHeight
      : fallback.lineHeight;
  const align =
    o.align === 'left' || o.align === 'center' || o.align === 'right'
      ? o.align
      : fallback.align;
  return {
    fontFamily,
    fontSizeScale: clampNum(o.fontSizeScale, 0.8, 1.4, fallback.fontSizeScale),
    fontWeight,
    letterSpacing,
    lineHeight,
    align,
  };
}

export function normalizeTemplateCustomConfig(
  raw?: Partial<TemplateCustomConfig> | Record<string, unknown> | null,
): TemplateCustomConfig {
  const def = getDefaultRamMandirConfig();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;

  const rawColors = (obj.colors && typeof obj.colors === 'object' ? obj.colors : {}) as Partial<AdvancedThemeColors>;
  const colors: AdvancedThemeColors = {
    primaryBackground: str(rawColors.primaryBackground, def.colors.primaryBackground, 32),
    secondaryBackground: str(rawColors.secondaryBackground, def.colors.secondaryBackground, 32),
    sectionBackground: str(rawColors.sectionBackground, def.colors.sectionBackground, 32),
    foreground: str(rawColors.foreground, def.colors.foreground, 32),
    headingColor: str(rawColors.headingColor, def.colors.headingColor, 32),
    bodyTextColor: str(rawColors.bodyTextColor, def.colors.bodyTextColor, 32),
    coupleNameColor: str(rawColors.coupleNameColor, def.colors.coupleNameColor, 32),
    eventTitleColor: str(rawColors.eventTitleColor, def.colors.eventTitleColor, 32),
    borderColor: str(rawColors.borderColor, def.colors.borderColor, 32),
    buttonColor: str(rawColors.buttonColor, def.colors.buttonColor, 32),
    iconColor: str(rawColors.iconColor, def.colors.iconColor, 32),
    decorativeColor: str(rawColors.decorativeColor, def.colors.decorativeColor, 32),
    gradientEnabled: bool(rawColors.gradientEnabled, def.colors.gradientEnabled),
    gradientFrom: str(rawColors.gradientFrom, def.colors.gradientFrom, 32),
    gradientTo: str(rawColors.gradientTo, def.colors.gradientTo, 32),
    gradientDirection:
      rawColors.gradientDirection === 'to-b' ||
      rawColors.gradientDirection === 'to-br' ||
      rawColors.gradientDirection === 'to-r' ||
      rawColors.gradientDirection === 'to-tr'
        ? rawColors.gradientDirection
        : def.colors.gradientDirection,
    gradientOpacity: clampNum(rawColors.gradientOpacity, 10, 100, def.colors.gradientOpacity),
  };

  const rawBgs = (obj.backgrounds && typeof obj.backgrounds === 'object'
    ? obj.backgrounds
    : {}) as Record<string, unknown>;
  const backgrounds = {
    opening: normalizeSectionBg(rawBgs.opening, def.backgrounds.opening),
    hero: normalizeSectionBg(rawBgs.hero, def.backgrounds.hero),
    invitation: normalizeSectionBg(rawBgs.invitation, def.backgrounds.invitation),
    gallery: normalizeSectionBg(rawBgs.gallery, def.backgrounds.gallery),
    events: normalizeSectionBg(rawBgs.events, def.backgrounds.events),
    travel: normalizeSectionBg(rawBgs.travel, def.backgrounds.travel),
    countdown: normalizeSectionBg(rawBgs.countdown, def.backgrounds.countdown),
    venue: normalizeSectionBg(rawBgs.venue, def.backgrounds.venue),
    footer: normalizeSectionBg(rawBgs.footer, def.backgrounds.footer),
  };

  const rawImgs = (obj.images && typeof obj.images === 'object'
    ? obj.images
    : {}) as Record<string, unknown>;
  const images = {
    templeBackground: normalizeImageSlot(rawImgs.templeBackground, def.images.templeBackground),
    couplePhoto: normalizeImageSlot(rawImgs.couplePhoto, def.images.couplePhoto),
    bridePhoto: normalizeImageSlot(rawImgs.bridePhoto, def.images.bridePhoto),
    groomPhoto: normalizeImageSlot(rawImgs.groomPhoto, def.images.groomPhoto),
    headerImage: normalizeImageSlot(rawImgs.headerImage, def.images.headerImage),
    footerImage: normalizeImageSlot(rawImgs.footerImage, def.images.footerImage),
    venueImage: normalizeImageSlot(rawImgs.venueImage, def.images.venueImage),
    sideDecorImage: normalizeImageSlot(rawImgs.sideDecorImage, def.images.sideDecorImage),
    centerIllustrationImage: normalizeImageSlot(
      rawImgs.centerIllustrationImage,
      def.images.centerIllustrationImage,
    ),
    floralOrnamentImage: normalizeImageSlot(
      rawImgs.floralOrnamentImage,
      def.images.floralOrnamentImage,
    ),
    templeElementImage: normalizeImageSlot(rawImgs.templeElementImage, def.images.templeElementImage),
  };

  const galleryItems: TemplateGalleryItem[] = Array.isArray(obj.galleryItems)
    ? obj.galleryItems
        .slice(0, 30)
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => {
          const role: GalleryPhotoRole =
            item.role === 'couple' ||
            item.role === 'bride' ||
            item.role === 'groom' ||
            item.role === 'pre-wedding' ||
            item.role === 'gallery'
              ? item.role
              : 'gallery';
          return {
            id: str(item.id, `gal-${idx + 1}`, 64),
            url: str(item.url, '', 500),
            caption: str(item.caption, '', 200),
            role,
            focalX: clampNum(item.focalX, 0, 100, 50),
            focalY: clampNum(item.focalY, 0, 100, 35),
            zoom: clampNum(item.zoom, 1, 3, 1),
            fitMode: (item.fitMode === 'fit' ? 'fit' : 'fill') as 'fill' | 'fit',
            opacity: clampNum(item.opacity, 10, 100, 100),
          };
        })
        .filter((g) => g.url.trim().length > 0)
    : [];

  const eventOverrides: Record<string, EventCardOverride> = {};
  if (obj.eventOverrides && typeof obj.eventOverrides === 'object') {
    for (const [k, v] of Object.entries(obj.eventOverrides as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const ov = v as Record<string, unknown>;
        eventOverrides[k] = {
          ...(typeof ov.imageUrl === 'string' ? { imageUrl: ov.imageUrl.slice(0, 500) } : {}),
          ...(typeof ov.backgroundUrl === 'string'
            ? { backgroundUrl: ov.backgroundUrl.slice(0, 500) }
            : {}),
          ...(typeof ov.backgroundColor === 'string'
            ? { backgroundColor: ov.backgroundColor.slice(0, 32) }
            : {}),
          ...(typeof ov.iconKey === 'string' ? { iconKey: ov.iconKey.slice(0, 40) } : {}),
        };
      }
    }
  }

  const rawDec = (obj.decorations && typeof obj.decorations === 'object'
    ? obj.decorations
    : {}) as Partial<ArchitecturalDecorationsConfig>;
  const decorations: ArchitecturalDecorationsConfig = {
    templeArch: bool(rawDec.templeArch, def.decorations.templeArch),
    carvedPillars: bool(rawDec.carvedPillars, def.decorations.carvedPillars),
    decorativeBorders: bool(rawDec.decorativeBorders, def.decorations.decorativeBorders),
    floralOrnaments: bool(rawDec.floralOrnaments, def.decorations.floralOrnaments),
    lotusMotifs: bool(rawDec.lotusMotifs, def.decorations.lotusMotifs),
    diyaGlow: bool(rawDec.diyaGlow, def.decorations.diyaGlow),
    templeBells: bool(rawDec.templeBells, def.decorations.templeBells),
    rangoliPatterns: bool(rawDec.rangoliPatterns, def.decorations.rangoliPatterns),
    weddingMotifs: bool(rawDec.weddingMotifs, def.decorations.weddingMotifs),
    heroShowPhoto: bool(rawDec.heroShowPhoto, def.decorations.heroShowPhoto),
    footerShowCouplePhoto: bool(rawDec.footerShowCouplePhoto, def.decorations.footerShowCouplePhoto),
  };

  const rawTypo = (obj.typography && typeof obj.typography === 'object'
    ? obj.typography
    : {}) as Record<string, unknown>;
  const typography: TypographyConfig = {
    coupleName: normalizeTypoSlot(rawTypo.coupleName, def.typography.coupleName),
    heading: normalizeTypoSlot(rawTypo.heading, def.typography.heading),
    body: normalizeTypoSlot(rawTypo.body, def.typography.body),
    eventTitle: normalizeTypoSlot(rawTypo.eventTitle, def.typography.eventTitle),
  };

  const rawContent = (obj.content && typeof obj.content === 'object'
    ? obj.content
    : {}) as Partial<TemplateCustomConfig['content']>;
  const content: TemplateCustomConfig['content'] = {
    headerTagline: str(rawContent.headerTagline, def.content.headerTagline, 160),
    openingBlurb: str(rawContent.openingBlurb, def.content.openingBlurb, 160),
    openingSubBlurb: str(rawContent.openingSubBlurb, def.content.openingSubBlurb, 200),
    openingCtaLabel: str(rawContent.openingCtaLabel, def.content.openingCtaLabel, 80),
    heroShortMessage: str(rawContent.heroShortMessage, def.content.heroShortMessage, 400),
    invitationHeading: str(rawContent.invitationHeading, def.content.invitationHeading, 160),
    sanskritShloka: str(rawContent.sanskritShloka, def.content.sanskritShloka, 400),
    shlokaMeaning: str(rawContent.shlokaMeaning, def.content.shlokaMeaning, 300),
    hindiInvitationText: str(rawContent.hindiInvitationText, def.content.hindiInvitationText, 800),
    showShloka: bool(rawContent.showShloka, def.content.showShloka),
    brideFullName: str(rawContent.brideFullName, def.content.brideFullName, 140),
    groomFullName: str(rawContent.groomFullName, def.content.groomFullName, 140),
    brideParents: str(rawContent.brideParents, def.content.brideParents, 240),
    groomParents: str(rawContent.groomParents, def.content.groomParents, 240),
    countdownTitle: str(rawContent.countdownTitle, def.content.countdownTitle, 160),
    countdownTargetDate: str(rawContent.countdownTargetDate, def.content.countdownTargetDate, 40),
    closingMessage: str(rawContent.closingMessage, def.content.closingMessage, 600),
  };

  const validOrderSet = new Set<ReorderableSectionKey>(DEFAULT_SECTION_ORDER);
  const incomingOrder = Array.isArray(obj.sectionOrder)
    ? (obj.sectionOrder.filter(
        (s): s is ReorderableSectionKey => typeof s === 'string' && validOrderSet.has(s as ReorderableSectionKey),
      ))
    : [];
  const dedupedOrder: ReorderableSectionKey[] = [];
  for (const key of incomingOrder) {
    if (!dedupedOrder.includes(key)) dedupedOrder.push(key);
  }
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!dedupedOrder.includes(key)) dedupedOrder.push(key);
  }

  const travelEntries: HostTravelEntry[] = Array.isArray(obj.travelEntries)
    ? obj.travelEntries
        .slice(0, 20)
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t, idx) => ({
          id: str(t.id, `trv-${idx + 1}`, 64),
          transportMode:
            t.transportMode === 'FLIGHT' ||
            t.transportMode === 'TRAIN' ||
            t.transportMode === 'BUS' ||
            t.transportMode === 'CAR' ||
            t.transportMode === 'OTHER'
              ? t.transportMode
              : 'TRAIN',
          transportName: str(t.transportName, '', 140),
          carrierNumber: str(t.carrierNumber, '', 80),
          departureLocation: str(t.departureLocation, '', 140),
          arrivalLocation: str(t.arrivalLocation, '', 140),
          departureDate: str(t.departureDate, '', 40),
          departureTime: str(t.departureTime, '', 40),
          arrivalDate: str(t.arrivalDate, '', 40),
          arrivalTime: str(t.arrivalTime, '', 40),
          travellersCount: clampNum(t.travellersCount, 1, 200, 2),
          instructions: str(t.instructions, '', 500),
          mapUrl: str(t.mapUrl, '', 500),
        }))
    : [];

  const accommodations: HostAccommodationEntry[] = Array.isArray(obj.accommodations)
    ? obj.accommodations
        .slice(0, 20)
        .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
        .map((a, idx) => ({
          id: str(a.id, `acc-${idx + 1}`, 64),
          hotelName: str(a.hotelName, '', 160),
          hotelAddress: str(a.hotelAddress, '', 300),
          checkInDate: str(a.checkInDate, '', 40),
          checkInTime: str(a.checkInTime, '', 40),
          checkOutDate: str(a.checkOutDate, '', 40),
          roomsCount: clampNum(a.roomsCount, 1, 200, 1),
          guestsCount: clampNum(a.guestsCount, 1, 500, 2),
          contactDetails: str(a.contactDetails, '', 200),
          mapUrl: str(a.mapUrl, '', 500),
        }))
    : [];

  const rawAnim = (obj.animations && typeof obj.animations === 'object'
    ? obj.animations
    : {}) as Partial<TemplateAnimationsConfig>;
  const animations: TemplateAnimationsConfig = {
    enabled: bool(rawAnim.enabled, def.animations.enabled),
    openingReveal: bool(rawAnim.openingReveal, def.animations.openingReveal),
    scrollReveal: bool(rawAnim.scrollReveal, def.animations.scrollReveal),
    diyaGlow: bool(rawAnim.diyaGlow, def.animations.diyaGlow),
    floatingPetals: bool(rawAnim.floatingPetals, def.animations.floatingPetals),
  };

  const rawAudio = (obj.audio && typeof obj.audio === 'object'
    ? obj.audio
    : {}) as Partial<TemplateAudioConfig>;
  const audio: TemplateAudioConfig = {
    enabled: bool(rawAudio.enabled, def.audio.enabled),
    autoplayOnOpen: bool(rawAudio.autoplayOnOpen, def.audio.autoplayOnOpen),
    preset:
      rawAudio.preset === 'temple-chime' ||
      rawAudio.preset === 'shehnai-chime' ||
      rawAudio.preset === 'custom'
        ? rawAudio.preset
        : def.audio.preset,
    trackUrl: str(rawAudio.trackUrl, def.audio.trackUrl, 500),
    trackTitle: str(rawAudio.trackTitle, def.audio.trackTitle, 120),
    volume: clampNum(rawAudio.volume, 0, 100, def.audio.volume),
  };

  return {
    colors,
    backgrounds,
    images,
    galleryItems,
    eventOverrides,
    decorations,
    typography,
    content,
    sectionOrder: dedupedOrder,
    travelEntries,
    accommodations,
    animations,
    audio,
  };
}
