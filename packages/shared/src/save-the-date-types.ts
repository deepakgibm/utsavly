export type SaveTheDateStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export const SAVE_THE_DATE_CATEGORIES = [
  'Royal Indian Heritage',
  'Traditional Wedding',
  'Modern Minimalist',
  'Floral and Botanical',
  'Luxury and Elegant',
  'Couple Photography',
  'Illustrated Couple',
  'Caricature',
  'Destination Wedding',
  'Vintage and Editorial',
  'Contemporary',
  'Cultural and Religious',
  'Neutral and Generic',
  'Custom Design',
] as const;

export const SAVE_THE_DATE_LEGACY_CATEGORIES = [
  'Traditional Indian Wedding',
  'Royal and Luxury',
  'Floral and Nature',
  'Romantic and Couple',
  'Contemporary and Creative',
] as const;

export type SaveTheDateCategory = (typeof SAVE_THE_DATE_CATEGORIES)[number];
export type SaveTheDateLegacyCategory = (typeof SAVE_THE_DATE_LEGACY_CATEGORIES)[number];
export type SaveTheDateAnyCategory = SaveTheDateCategory | SaveTheDateLegacyCategory;

export const SAVE_THE_DATE_DESIGN_STYLES = [
  'Traditional',
  'Heritage',
  'Minimalist',
  'Editorial',
  'Luxury',
  'Royal',
  'Floral',
  'Botanical',
  'Romantic',
  'Creative',
  'Destination',
] as const;

export type SaveTheDateDesignStyle = (typeof SAVE_THE_DATE_DESIGN_STYLES)[number];

export const SAVE_THE_DATE_COLOR_FAMILIES = [
  'Red & Maroon',
  'Gold & Champagne',
  'Ivory & White',
  'Beige & Neutral',
  'Green & Emerald',
  'Pink & Blush',
  'Blue & Navy',
  'Purple & Lavender',
  'Black & Charcoal',
  'Orange & Terracotta',
] as const;

export type SaveTheDateColorFamily = (typeof SAVE_THE_DATE_COLOR_FAMILIES)[number];

export const SAVE_THE_DATE_COLOR_SWATCHES: Record<SaveTheDateColorFamily, string> = {
  'Red & Maroon': '#7C1D2D',
  'Gold & Champagne': '#C9A24B',
  'Ivory & White': '#F7F3EB',
  'Beige & Neutral': '#D8C8B4',
  'Green & Emerald': '#0F4A38',
  'Pink & Blush': '#DFB0AC',
  'Blue & Navy': '#1B355C',
  'Purple & Lavender': '#9E82B8',
  'Black & Charcoal': '#1C1B1E',
  'Orange & Terracotta': '#D8743B',
};

export const SAVE_THE_DATE_COLLECTIONS = [
  'Featured Designs',
  'Popular Designs',
  'Trending Designs',
  'Recently Added',
  'Traditional Collection',
  'Modern Collection',
  'Luxury Collection',
  'Floral Collection',
  'Romantic Collection',
  'Creative Collection',
] as const;

export type SaveTheDateCollection = (typeof SAVE_THE_DATE_COLLECTIONS)[number];

export type SaveTheDateSortOption = 'featured' | 'popular' | 'recent' | 'name';

export type SaveTheDateKnownTemplateSlug =
  // Original 8 preserved slugs
  | 'floral-romance'
  | 'royal-indian-wedding'
  | 'minimalist-elegance'
  | 'pastel-garden'
  | 'royal-mughal'
  | 'modern-luxury'
  | 'traditional-indian'
  | 'destination-wedding'
  // A. Traditional Indian Wedding
  | 'traditional-floral'
  | 'indian-heritage'
  | 'rajasthani-royal'
  | 'south-indian-traditional'
  | 'temple-inspired'
  | 'indian-mandala'
  | 'ethnic-gold'
  // B. Modern Minimalist
  | 'minimal-white'
  | 'beige-and-gold'
  | 'modern-editorial'
  | 'minimal-floral'
  | 'pastel-elegance'
  | 'monochrome-vogue'
  | 'luxury-minimalist'
  | 'contemporary-chic'
  | 'clean-typography'
  // C. Royal and Luxury
  | 'royal-emerald'
  | 'royal-burgundy'
  | 'champagne-gold'
  | 'luxury-marble'
  | 'royal-palace'
  | 'vintage-royal'
  | 'elegant-velvet'
  | 'gold-foil'
  | 'regal-blue'
  // D. Floral and Nature
  | 'watercolour-flowers'
  | 'rose-garden'
  | 'botanical-greenery'
  | 'lavender-dreams'
  | 'tropical-flowers'
  | 'spring-garden'
  | 'floral-arch'
  | 'garden-wedding'
  // E. Romantic and Couple
  | 'romantic-couple'
  | 'love-story'
  | 'together-forever'
  | 'cinematic-romance'
  | 'couple-silhouette'
  | 'heart-illustration'
  | 'dreamy-pastels'
  | 'sunset-romance'
  | 'illustrated-couple'
  | 'storybook-wedding'
  // F. Contemporary and Creative
  | 'newspaper-style'
  | 'passport-wedding'
  | 'boarding-pass'
  | 'calendar-design'
  | 'polaroid-memories'
  | 'magazine-cover'
  | 'cinematic-poster'
  | 'vintage-postcard'
  | 'luxury-editorial'
  | 'modern-collage';

export type SaveTheDateTemplateSlug = SaveTheDateKnownTemplateSlug | (string & {});

export type SaveTheDateComposition =
  | 'classic-center'
  | 'temple-gopuram'
  | 'mandala-medallion'
  | 'palace-window'
  | 'editorial-split'
  | 'magazine-cover'
  | 'newspaper'
  | 'passport'
  | 'boarding-pass'
  | 'calendar-grid'
  | 'polaroid'
  | 'cinematic-poster'
  | 'vintage-postcard'
  | 'modern-collage'
  | 'couple-silhouette'
  | 'sunset-horizon'
  | 'heart-monogram'
  | 'storybook-cover'
  | 'luxury-marble'
  | 'floral-arch-full'
  | 'tropical-frame'
  | 'minimal-monogram';

export type SaveTheDateWreathStyle =
  | 'floral-wreath'
  | 'royal-arch'
  | 'minimal-frame'
  | 'botanical-oval'
  | 'mughal-arch'
  | 'art-deco-frame'
  | 'marigold-toran'
  | 'destination-arch'
  | 'mandala-ring'
  | 'temple-arch'
  | 'rose-garland'
  | 'lavender-wreath'
  | 'tropical-canopy'
  | 'heart-wreath'
  | 'oval-foil'
  | 'jharokha-frame'
  | 'none';

export type SaveTheDateCornerStyle =
  | 'rose-corners'
  | 'paisley-gold'
  | 'hairline-ticks'
  | 'eucalyptus-sprigs'
  | 'mughal-filigree'
  | 'geometric-corners'
  | 'marigold-corners'
  | 'botanical-palm'
  | 'lotus-corners'
  | 'deco-fans'
  | 'lavender-sprigs'
  | 'vintage-flourish'
  | 'none';

export type SaveTheDateBgPreset =
  | 'blush-silk'
  | 'royal-maroon'
  | 'ivory-linen'
  | 'sage-mist'
  | 'emerald-velvet'
  | 'champagne-beige'
  | 'saffron-ivory'
  | 'twilight-sand'
  | 'midnight-navy'
  | 'dusty-lavender'
  | 'terracotta-warm'
  | 'pure-white'
  | 'obsidian-gold'
  | 'royal-burgundy'
  | 'carrara-marble'
  | 'sunset-peach'
  | 'newsprint-cream'
  | 'passport-indigo'
  | 'velvet-plum'
  | 'charcoal-noir'
  | 'crimson-silk'
  | 'rosewater-pearl'
  | 'pistachio-mist'
  | 'ocean-breeze';

export type SaveTheDateTexture =
  | 'none'
  | 'paper'
  | 'linen'
  | 'shimmer'
  | 'petals'
  | 'marble'
  | 'velvet'
  | 'foil'
  | 'newsprint'
  | 'watercolor'
  | 'stars'
  | 'botanical-shadow';

export type SaveTheDateFontFamily =
  | 'Great Vibes'
  | 'Alex Brush'
  | 'Allura'
  | 'Pinyon Script'
  | 'Sacramento'
  | 'Tangerine'
  | 'Cormorant Garamond'
  | 'Playfair Display'
  | 'Cinzel'
  | 'DM Serif Display'
  | 'Bodoni Moda'
  | 'Libre Baskerville'
  | 'Italiana'
  | 'Marcellus'
  | 'Yeseva One'
  | 'Rozha One'
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'Montserrat'
  | 'Oswald'
  | 'Space Mono'
  | 'Courier Prime';

export type SaveTheDateTextAlign = 'left' | 'center' | 'right';
export type SaveTheDateOrientation =
  | 'portrait'
  | 'square'
  | 'story'
  | 'social-portrait'
  | 'landscape'
  | 'custom';

export interface SaveTheDateCustomTextBlock {
  id: string;
  text: string;
  /** Percentage X offset from center (-46 to 46) */
  x: number;
  /** Percentage Y offset from center (-46 to 46) */
  y: number;
  fontFamily: SaveTheDateFontFamily;
  fontSize: number;
  color: string;
  fontWeight: 300 | 400 | 500 | 600 | 700;
  textAlign: SaveTheDateTextAlign;
  rotation: number;
  opacity: number;
  zIndex: number;
  locked?: boolean;
  visible?: boolean;
}

export interface SaveTheDateDecorativeElement {
  id: string;
  kind:
    | 'floral-cluster'
    | 'lotus'
    | 'sparkle'
    | 'heart'
    | 'leaf-sprig'
    | 'marigold'
    | 'monogram-ring'
    | 'compass'
    | 'diya'
    | 'bell'
    | 'star-burst'
    | 'custom-image';
  label: string;
  imageUrl?: string;
  /** Percentage X coordinate from center (-46 to 46) */
  x: number;
  /** Percentage Y coordinate from center (-46 to 46) */
  y: number;
  /** Scale multiplier (0.25 to 2.5) */
  scale: number;
  /** Rotation in degrees (-180 to 180) */
  rotation: number;
  opacity: number;
  color: string;
  /** Optional stacking order (1 to 30) */
  zIndex?: number;
  /** Optional visibility toggle */
  visible?: boolean;
  /** Optional lock toggle preventing drag/edits */
  locked?: boolean;
}

export interface SaveTheDateTextStyle {
  fontFamily: SaveTheDateFontFamily;
  fontSize: number;
  color: string;
  fontWeight: 300 | 400 | 500 | 600 | 700;
  textAlign: SaveTheDateTextAlign;
  lineHeight: number;
  letterSpacing: number;
  italic?: boolean;
  uppercase?: boolean;
  offsetX?: number;
  offsetY?: number;
  visible?: boolean;
}

export interface SaveTheDateBackgroundConfig {
  mode: 'solid' | 'gradient' | 'image';
  color: string;
  gradientTo: string;
  gradientAngle: number;
  presetId: SaveTheDateBgPreset;
  imageUrl: string;
  imageScale: number;
  imagePosX: number;
  imagePosY: number;
  imageOverlayOpacity: number;
  texture: SaveTheDateTexture;
}

export interface SaveTheDateDecorationsConfig {
  wreathStyle: SaveTheDateWreathStyle;
  wreathColor: string;
  wreathAccentColor: string;
  wreathScale: number;
  wreathRotation: number;
  wreathOpacity: number;
  cornerStyle: SaveTheDateCornerStyle;
  cornerColor: string;
  cornerAccentColor: string;
  cornerScale: number;
  cornerOpacity: number;
  borderStyle: 'none' | 'single' | 'double' | 'ornate' | 'dashed';
  borderColor: string;
  borderInset: number;
  customFloralImageUrl: string;
  showDivider: boolean;
  elements: SaveTheDateDecorativeElement[];
}

export interface SaveTheDateCoupleConfig {
  separator: string;
  layout: 'stacked' | 'inline';
  groomOffsetY: number;
  brideOffsetY: number;
  separatorSize: number;
  separatorColor: string;
  alignment: SaveTheDateTextAlign;
}

export interface SaveTheDateVisibilityConfig {
  showHeading: boolean;
  showIntro: boolean;
  showCoupleNames?: boolean;
  showDate?: boolean;
  showCountdown?: boolean;
  showMessage: boolean;
  showDayOfWeek: boolean;
  showTime: boolean;
  showVenue: boolean;
  showAddress: boolean;
  showFamilyNames: boolean;
  showContactDetails: boolean;
  showMusicToggle: boolean;
  showAddToCalendar?: boolean;
  showFormalToFollow?: boolean;
}

export interface SaveTheDateContentLabels {
  headingText: string;
  timePrefix: string;
  venuePrefix: string;
  footerNote: string;
  formalToFollowText?: string;
  rsvpButtonLabel?: string;
  monogramText?: string;
}

export interface SaveTheDatePhotoConfig {
  imageUrl: string;
  secondaryImageUrl?: string;
  layoutMode?: 'single' | 'duo-side' | 'duo-arch';
  frameShape: 'arch' | 'circle' | 'rect' | 'polaroid' | 'oval';
  scale: number;
  posX: number;
  posY: number;
  grayscale?: boolean;
  visible?: boolean;
}

export interface SaveTheDateLayoutConfig {
  orientation: SaveTheDateOrientation;
  customWidth?: number;
  customHeight?: number;
  paddingX: number;
  paddingY: number;
  contentOffsetY: number;
  dateLayout: 'editorial-bar' | 'stacked-hero' | 'split-columns' | 'pill-badge';
  showSafeGuides?: boolean;
  showQrOnExport?: boolean;
  composition?: SaveTheDateComposition;
  accentBarColor?: string;
  cardSurfaceColor?: string;
  editionLabel?: string;
  /** Optional safe gap between stacked sections (px) */
  sectionGap?: number;
}

export interface SaveTheDateCustomizationConfig {
  version: 1;
  background: SaveTheDateBackgroundConfig;
  decorations: SaveTheDateDecorationsConfig;
  typography: {
    heading: SaveTheDateTextStyle;
    coupleNames: SaveTheDateTextStyle;
    message: SaveTheDateTextStyle;
    date: SaveTheDateTextStyle;
    venue: SaveTheDateTextStyle;
    footer: SaveTheDateTextStyle;
  };
  couple: SaveTheDateCoupleConfig;
  visibility: SaveTheDateVisibilityConfig;
  labels: SaveTheDateContentLabels;
  layout: SaveTheDateLayoutConfig;
  photo?: SaveTheDatePhotoConfig;
  customTexts?: SaveTheDateCustomTextBlock[];
}

export interface SaveTheDateSampleData {
  groomName: string;
  brideName: string;
  introMessage: string;
  weddingDate: string;
  weddingTime: string;
  venueName: string;
  venueAddress: string;
  city: string;
  state: string;
  message: string;
  familyNames: string;
}

export interface SaveTheDateTemplateDefinition {
  id: string;
  slug: SaveTheDateTemplateSlug;
  templateName: string;
  templateCategory: SaveTheDateCategory | string;
  designStyle: SaveTheDateDesignStyle;
  primaryColour: SaveTheDateColorFamily;
  description: string;
  tags: string[];
  accentSwatch: string;
  backgroundSwatch: string;
  sortOrder: number;
  isFeatured: boolean;
  isPopular: boolean;
  isTrending: boolean;
  isPremium?: boolean;
  popularityScore: number;
  addedAt: string;
  previewImageUrl?: string | null;
  assetReferences?: string[];
  sampleData: SaveTheDateSampleData;
  templateConfig: SaveTheDateCustomizationConfig;
}

export interface SaveTheDateBgPresetMeta {
  id: SaveTheDateBgPreset;
  label: string;
  color: string;
  gradientTo: string;
  angle: number;
  isDark: boolean;
}

export const SAVE_THE_DATE_BG_PRESETS: SaveTheDateBgPresetMeta[] = [
  { id: 'blush-silk', label: 'Blush Silk', color: '#FCF3F2', gradientTo: '#F4DFE0', angle: 160, isDark: false },
  { id: 'royal-maroon', label: 'Royal Maroon', color: '#4F1122', gradientTo: '#2E0913', angle: 155, isDark: true },
  { id: 'ivory-linen', label: 'Ivory Linen', color: '#FCF9F3', gradientTo: '#F1E9DC', angle: 180, isDark: false },
  { id: 'sage-mist', label: 'Sage Mist', color: '#F2F6F1', gradientTo: '#E5ECF0', angle: 145, isDark: false },
  { id: 'emerald-velvet', label: 'Emerald Velvet', color: '#0F3D2E', gradientTo: '#08231B', angle: 160, isDark: true },
  { id: 'champagne-beige', label: 'Champagne Beige', color: '#F5EFE4', gradientTo: '#E8DAC6', angle: 160, isDark: false },
  { id: 'saffron-ivory', label: 'Saffron Ivory', color: '#FFF8EA', gradientTo: '#FCE6C2', angle: 165, isDark: false },
  { id: 'twilight-sand', label: 'Twilight Sand', color: '#F3EFE9', gradientTo: '#DDE6EC', angle: 175, isDark: false },
  { id: 'midnight-navy', label: 'Midnight Navy', color: '#14233C', gradientTo: '#0B1424', angle: 160, isDark: true },
  { id: 'dusty-lavender', label: 'Dusty Lavender', color: '#F5F0F7', gradientTo: '#E4D8EC', angle: 150, isDark: false },
  { id: 'terracotta-warm', label: 'Warm Terracotta', color: '#FAF0E8', gradientTo: '#EDD2C0', angle: 160, isDark: false },
  { id: 'pure-white', label: 'Gallery White', color: '#FFFFFF', gradientTo: '#F7F5F2', angle: 180, isDark: false },
  { id: 'obsidian-gold', label: 'Obsidian Gold', color: '#17151A', gradientTo: '#0A090C', angle: 160, isDark: true },
  { id: 'royal-burgundy', label: 'Royal Burgundy', color: '#5A1424', gradientTo: '#2F0812', angle: 155, isDark: true },
  { id: 'carrara-marble', label: 'Carrara Marble', color: '#F9F8F6', gradientTo: '#EAE6E1', angle: 135, isDark: false },
  { id: 'sunset-peach', label: 'Sunset Peach', color: '#FDE8D7', gradientTo: '#F4B699', angle: 175, isDark: false },
  { id: 'newsprint-cream', label: 'Newsprint Cream', color: '#F5F1E6', gradientTo: '#EAE2CF', angle: 180, isDark: false },
  { id: 'passport-indigo', label: 'Passport Indigo', color: '#1A2B4C', gradientTo: '#101B31', angle: 160, isDark: true },
  { id: 'velvet-plum', label: 'Velvet Plum', color: '#3E1B3A', gradientTo: '#210D1F', angle: 160, isDark: true },
  { id: 'charcoal-noir', label: 'Charcoal Noir', color: '#262426', gradientTo: '#141314', angle: 165, isDark: true },
  { id: 'crimson-silk', label: 'Crimson Silk', color: '#7D1924', gradientTo: '#4B0A13', angle: 160, isDark: true },
  { id: 'rosewater-pearl', label: 'Rosewater Pearl', color: '#FFF4F5', gradientTo: '#F9E1E5', angle: 150, isDark: false },
  { id: 'pistachio-mist', label: 'Pistachio Mist', color: '#F1F6EC', gradientTo: '#DCE7D2', angle: 150, isDark: false },
  { id: 'ocean-breeze', label: 'Ocean Breeze', color: '#EEF5F8', gradientTo: '#D4E4EC', angle: 170, isDark: false },
];

export const SAVE_THE_DATE_FONT_OPTIONS: Array<{
  value: SaveTheDateFontFamily;
  label: string;
  category: 'Script' | 'Serif' | 'Sans' | 'Mono';
}> = [
  { value: 'Great Vibes', label: 'Great Vibes', category: 'Script' },
  { value: 'Alex Brush', label: 'Alex Brush', category: 'Script' },
  { value: 'Allura', label: 'Allura', category: 'Script' },
  { value: 'Pinyon Script', label: 'Pinyon Script', category: 'Script' },
  { value: 'Sacramento', label: 'Sacramento', category: 'Script' },
  { value: 'Tangerine', label: 'Tangerine', category: 'Script' },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond', category: 'Serif' },
  { value: 'Playfair Display', label: 'Playfair Display', category: 'Serif' },
  { value: 'Cinzel', label: 'Cinzel', category: 'Serif' },
  { value: 'DM Serif Display', label: 'DM Serif Display', category: 'Serif' },
  { value: 'Bodoni Moda', label: 'Bodoni Moda', category: 'Serif' },
  { value: 'Libre Baskerville', label: 'Libre Baskerville', category: 'Serif' },
  { value: 'Italiana', label: 'Italiana', category: 'Serif' },
  { value: 'Marcellus', label: 'Marcellus', category: 'Serif' },
  { value: 'Yeseva One', label: 'Yeseva One', category: 'Serif' },
  { value: 'Rozha One', label: 'Rozha One', category: 'Serif' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', category: 'Sans' },
  { value: 'Montserrat', label: 'Montserrat', category: 'Sans' },
  { value: 'Inter', label: 'Inter', category: 'Sans' },
  { value: 'Oswald', label: 'Oswald', category: 'Sans' },
  { value: 'Space Mono', label: 'Space Mono', category: 'Mono' },
  { value: 'Courier Prime', label: 'Courier Prime', category: 'Mono' },
];

export const SAVE_THE_DATE_COMPOSITION_OPTIONS: Array<{
  value: SaveTheDateComposition;
  label: string;
}> = [
  { value: 'classic-center', label: 'Classic Framed' },
  { value: 'temple-gopuram', label: 'Temple Gopuram' },
  { value: 'mandala-medallion', label: 'Mandala Medallion' },
  { value: 'palace-window', label: 'Palace Jharokha' },
  { value: 'editorial-split', label: 'Editorial Split' },
  { value: 'minimal-monogram', label: 'Oversized Monogram' },
  { value: 'luxury-marble', label: 'Marble Bevel Card' },
  { value: 'floral-arch-full', label: 'Full Floral Arch' },
  { value: 'tropical-frame', label: 'Tropical Canopy' },
  { value: 'couple-silhouette', label: 'Couple Silhouette' },
  { value: 'sunset-horizon', label: 'Sunset Horizon' },
  { value: 'heart-monogram', label: 'Heart Monogram' },
  { value: 'storybook-cover', label: 'Storybook Cover' },
  { value: 'newspaper', label: 'Newspaper Edition' },
  { value: 'passport', label: 'Wedding Passport' },
  { value: 'boarding-pass', label: 'Boarding Pass' },
  { value: 'calendar-grid', label: 'Monthly Calendar' },
  { value: 'polaroid', label: 'Polaroid Snapshot' },
  { value: 'magazine-cover', label: 'Magazine Cover' },
  { value: 'cinematic-poster', label: 'Cinematic Poster' },
  { value: 'vintage-postcard', label: 'Vintage Postcard' },
  { value: 'modern-collage', label: 'Modern Collage' },
];
