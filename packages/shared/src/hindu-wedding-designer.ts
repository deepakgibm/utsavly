import type {
  EnvelopeCollectionCategory,
  EnvelopePrototypePreset,
  EnvelopeSceneId,
  InnerLiningStyle,
  InvitationMaterialFinish,
  InvitationObjectCategory,
  InvitationObjectSubtype,
  SceneMoodTint,
} from './envelope-studio';
import {
  findCollectionThemeById,
  resolveCompatibleMaterial,
  SIGNATURE_ENVELOPE_PROTOTYPES,
} from './envelope-studio';

export type WeddingLanguageMode = 'en' | 'hi' | 'bilingual';

export type SacredDeityKey =
  | 'ganesha'
  | 'shiva-parvati'
  | 'radha-krishna'
  | 'vishnu-lakshmi'
  | 'kalash'
  | 'om'
  | 'swastik'
  | 'custom';

export type HinduTemplateId =
  | 'traditional-red-gold'
  | 'royal-rajasthani'
  | 'emerald-antique-gold'
  | 'ivory-mughal'
  | 'minimalist-hindu'
  | 'floral-traditional'
  | 'south-indian-traditional'
  | 'modern-luxury-indian';

export type EnvelopeMaterial =
  | 'velvet'
  | 'handmade-paper'
  | 'silk-brocade'
  | 'embossed-foil'
  | 'matte-cardstock';

export type EnvelopeBorderPattern =
  | 'none'
  | 'gold-filigree'
  | 'rajasthani-jharokha'
  | 'floral-vine'
  | 'temple-arch'
  | 'lotus-frame'
  | 'jaali-lattice'
  | 'geometric-clean';

export type EnvelopeFlapStyle =
  | 'pointed-royal'
  | 'curved-mughal'
  | 'classic-scallop'
  | 'straight-minimal';

export type EnvelopeWaxSealStyle =
  | 'ganesha-crest'
  | 'shubh-vivah'
  | 'couple-monogram'
  | 'lotus-seal'
  | 'om-seal'
  | 'none';

export type EnvelopeEmbellishmentStyle =
  | 'corner-florals'
  | 'mandala-medallion'
  | 'gold-foil-lines'
  | 'floral-garland'
  | 'jaali-arch'
  | 'none';

export interface EnvelopeSceneConfig {
  sceneId: EnvelopeSceneId;
  customImageUrl: string;
  posX: number;
  posY: number;
  scale: number;
  brightness: number;
  vignetteOpacity: number;
  blurPx?: number;
  moodTint?: SceneMoodTint;
}

export interface EnvelopeAnimationConfig {
  idleMotion: 'none' | 'gentle-float' | 'soft-glint';
  openingSpeed: 'slow-ceremonial' | 'natural' | 'brisk';
  petalEffect: boolean;
  shadowDepth: 'soft' | 'dramatic';
}

export interface EnvelopeDesignConfig {
  enabled: boolean;
  presetId: string;
  prototypeId: string;
  scene: EnvelopeSceneConfig;
  objectCategory: InvitationObjectCategory;
  objectSubtype: InvitationObjectSubtype;
  collection: EnvelopeCollectionCategory;
  collectionThemeId: string;
  material: EnvelopeMaterial;
  materialFinish: InvitationMaterialFinish;
  frontColor: string;
  backColor: string;
  flapColor: string;
  accentColor: string;
  textColor: string;
  borderColor: string;
  borderPattern: EnvelopeBorderPattern;
  flapStyle: EnvelopeFlapStyle;
  embellishmentStyle: EnvelopeEmbellishmentStyle;
  showDeitySymbol: boolean;
  deitySymbol: SacredDeityKey;
  customDeityImageUrl: string;
  religiousHeading: string;
  showCoupleNames: boolean;
  coupleNamesOverride: string;
  showWeddingDate: boolean;
  showFamilyName: boolean;
  familyNameText: string;
  waxSeal: EnvelopeWaxSealStyle;
  waxSealColor: string;
  waxSealMonogram: string;
  ribbonEnabled: boolean;
  ribbonColor: string;
  ribbonStyle: 'satin-bow' | 'vertical-sash' | 'corner-wrap' | 'none';
  textAlign: 'left' | 'center' | 'right';
  textPosition: 'top' | 'center' | 'bottom';
  backReturnNote: string;
  tapPromptText: string;
  headingFont: string;
  bodyFont: string;
  fontScale: number;
  kickerText?: string;
  nameFoilStyle?: 'classic' | 'gold-shimmer' | 'embossed-press';
  innerLining?: InnerLiningStyle;
  waxSealShape?: 'wax-drop' | 'scalloped-gold' | 'square-crest';
  waxSealPlacement?: 'bottom' | 'flap-tip';
  animation: EnvelopeAnimationConfig;
}

export interface EnvelopePresetDefinition {
  id: string;
  name: string;
  description: string;
  patch: Partial<EnvelopeDesignConfig>;
}

export const ENVELOPE_PRESETS: EnvelopePresetDefinition[] = [
  {
    id: 'crimson-velvet-shahi',
    name: 'Shahi Crimson & Gold',
    description: 'Deep vermilion velvet pouch with antique gold foil flap & Ganesh wax seal',
    patch: {
      material: 'velvet',
      frontColor: '#6E131D',
      backColor: '#5B0F18',
      flapColor: '#7F1824',
      accentColor: '#D6A64F',
      textColor: '#FFF7E8',
      borderColor: '#D6A64F',
      borderPattern: 'rajasthani-jharokha',
      flapStyle: 'pointed-royal',
      embellishmentStyle: 'corner-florals',
      waxSeal: 'ganesha-crest',
      waxSealColor: '#9E1B24',
    },
  },
  {
    id: 'emerald-mughal-velvet',
    name: 'Emerald & Antique Gold',
    description: 'Deep emerald silk-velvet envelope with curved Mughal flap & filigree border',
    patch: {
      material: 'silk-brocade',
      frontColor: '#084C3E',
      backColor: '#042C24',
      flapColor: '#0B5D4B',
      accentColor: '#D4A84F',
      textColor: '#FBF7EE',
      borderColor: '#B8892F',
      borderPattern: 'gold-filigree',
      flapStyle: 'curved-mughal',
      embellishmentStyle: 'mandala-medallion',
      waxSeal: 'couple-monogram',
      waxSealColor: '#7C2923',
    },
  },
  {
    id: 'ivory-handmade-parchment',
    name: 'Ivory Cotton & Lotus Seal',
    description: 'Deckled handmade ivory paper with delicate lotus corners & rose-gold foil',
    patch: {
      material: 'handmade-paper',
      frontColor: '#FAF3E7',
      backColor: '#F2E7D3',
      flapColor: '#FFF9F0',
      accentColor: '#B37E38',
      textColor: '#3A1F18',
      borderColor: '#C59A51',
      borderPattern: 'lotus-frame',
      flapStyle: 'classic-scallop',
      embellishmentStyle: 'corner-florals',
      waxSeal: 'lotus-seal',
      waxSealColor: '#A94F20',
    },
  },
  {
    id: 'saffron-temple-foil',
    name: 'Sacred Haldi Saffron',
    description: 'Warm saffron silk envelope with temple arch border & Shubh Vivah crest',
    patch: {
      material: 'embossed-foil',
      frontColor: '#8C3414',
      backColor: '#6F260C',
      flapColor: '#A9451E',
      accentColor: '#F3CF7A',
      textColor: '#FFF8ED',
      borderColor: '#E4B458',
      borderPattern: 'temple-arch',
      flapStyle: 'pointed-royal',
      embellishmentStyle: 'gold-foil-lines',
      waxSeal: 'shubh-vivah',
      waxSealColor: '#7A1B1E',
    },
  },
];

export type CardBlockType =
  | 'god-blessings'
  | 'groom-lineage'
  | 'bride-lineage'
  | 'groom-details'
  | 'bride-details'
  | 'invitation-message'
  | 'date-muhurat'
  | 'festivities'
  | 'venue-location'
  | 'family-closing'
  | 'welcoming-members'
  | 'rsvp-info'
  | 'custom-text'
  | 'custom-divider'
  | 'custom-image';

export interface CardBlockStyle {
  fontFamily: string;
  fontSizePx: number;
  fontWeight: '400' | '500' | '600' | '700';
  color: string;
  textAlign: 'left' | 'center' | 'right';
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  paddingPx: number;
  marginBottomPx: number;
}

export interface CardBlockLayout {
  freePosition: boolean;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  minHeightPx: number;
}

export interface GodBlessingsBlockData {
  headingHi: string;
  headingEn: string;
  deity: SacredDeityKey;
  customImageUrl: string;
  shlokaHi: string;
  shlokaEn: string;
}

export interface FamilyLineageBlockData {
  side: 'groom' | 'bride';
  headingHi: string;
  headingEn: string;
  grandfatherName: string;
  grandmotherName: string;
  fatherName: string;
  motherName: string;
  surname: string;
  prefixNote: string;
}

export interface CouplePersonBlockData {
  role: 'groom' | 'bride';
  honorificHi: string;
  honorificEn: string;
  fullName: string;
  relationLabelEn: string;
  relationLabelHi: string;
  parentsLine: string;
  photoUrl: string;
}

export interface InvitationMessageBlockData {
  headingEn: string;
  headingHi: string;
  messageEn: string;
  messageHi: string;
}

export interface DateMuhuratBlockData {
  headingEn: string;
  headingHi: string;
  pherasTime: string;
  muhurat: string;
  tithi: string;
  showDayOfWeek: boolean;
  datePrefixNote: string;
}

export interface CardFunctionMeta {
  colorTheme?: string;
  illustrationKey?:
    | 'haldi'
    | 'mehendi'
    | 'sangeet'
    | 'wedding'
    | 'reception'
    | 'engagement'
    | 'kalash'
    | 'diya';
  customTitle?: string;
  customDateLabel?: string;
  customTimeLabel?: string;
  customVenue?: string;
  customDressCode?: string;
  dressCodeColorHex?: string;
}

export interface OurStoryPhotoItem {
  id: string;
  imageUrl: string;
  caption: string;
  milestoneDate?: string;
  description?: string;
}

export interface OurStorySectionConfig {
  enabled: boolean;
  heading: string;
  subheading: string;
  storyText: string;
  items: OurStoryPhotoItem[];
}

export type ReceptionThemeId =
  | 'royal-maroon-gold'
  | 'emerald-gold'
  | 'ivory-champagne'
  | 'navy-champagne'
  | 'burgundy-rose'
  | 'custom';

export interface ReceptionSectionConfig {
  enabled: boolean;
  theme: ReceptionThemeId;
  customBgColor: string;
  borderStyle: 'double-gold' | 'mughal-filigree' | 'floral-crest';
  showCornerRoses: boolean;
  showGoldSparkles: boolean;
  heading: string;
  subheading: string;
  dateOverride: string;
  timeOverride: string;
  venueOverride: string;
  addressOverride: string;
  message: string;
}

export type LocationMapThemeId =
  | 'match-invitation'
  | 'parchment-gold'
  | 'marble-rose'
  | 'royal-sandstone'
  | 'emerald-brass';

export interface LocationSectionConfig {
  enabled: boolean;
  mapTheme: LocationMapThemeId;
  heading: string;
  routeOriginLabel: string;
  landmarkNote: string;
  showLanternPin: boolean;
  showCopyButton: boolean;
  venueNameOverride: string;
  addressOverride: string;
  cityOverride: string;
  directionsUrlOverride: string;
}

export interface ClosingSectionConfig {
  enabled: boolean;
  showGaneshEmblem: boolean;
  showLanterns: boolean;
  showFlorals: boolean;
  headline: string;
  blessingNote: string;
}

export interface RsvpVisualSectionConfig {
  eyebrow: string;
  heading: string;
  subheading: string;
  celebrationPlanHeading: string;
  surfaceStyle: 'match-invitation' | 'parchment-gold' | 'ivory-royal' | 'blush-rose';
  showOrnamentalBorder: boolean;
}

export interface FestivitiesBlockData {
  headingEn: string;
  headingHi: string;
  hiddenFunctionIds: string[];
  functionOrderIds: string[];
  functionMeta: Record<string, CardFunctionMeta>;
  showDressCode: boolean;
}

export interface VenueLocationBlockData {
  headingEn: string;
  headingHi: string;
  showMapIllustration: boolean;
  customVenueNote: string;
}

export interface FamilyClosingBlockData {
  closingTextEn: string;
  closingTextHi: string;
  groomFamilyLabel: string;
  brideFamilyLabel: string;
}

export interface WelcomingMembersBlockData {
  headingEn: string;
  headingHi: string;
  members: string[];
  layoutStyle?: 'vertical' | 'inline' | 'columns' | 'chips';
}

export function normalizeWelcomingNamesList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input
      .flatMap((item) => (typeof item === 'string' ? item.split(/\r?\n/) : []))
      .map((line) => line.trim())
      .filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export interface RsvpInfoBlockData {
  headingEn: string;
  headingHi: string;
  contactPerson: string;
  contactNumber: string;
  rsvpUrl: string;
  accommodationDetails: string;
  travelInfo: string;
  additionalNotes: string;
  showRsvpButton: boolean;
}

export interface CustomBlockData {
  title: string;
  body: string;
  imageUrl: string;
  ornamentId: 'lotus' | 'mandala' | 'kalash' | 'marigold' | 'peacock' | 'none';
}

export type HinduWeddingBlockData =
  | GodBlessingsBlockData
  | FamilyLineageBlockData
  | CouplePersonBlockData
  | InvitationMessageBlockData
  | DateMuhuratBlockData
  | FestivitiesBlockData
  | VenueLocationBlockData
  | FamilyClosingBlockData
  | WelcomingMembersBlockData
  | RsvpInfoBlockData
  | CustomBlockData;

export interface HinduWeddingBlock {
  id: string;
  type: CardBlockType;
  label: string;
  page: number;
  visible: boolean;
  order: number;
  style: CardBlockStyle;
  layout: CardBlockLayout;
  data: Record<string, unknown>;
}

export type DecorativeStickerElementKey =
  | 'ganesha'
  | 'kalash'
  | 'swastik'
  | 'om'
  | 'lotus'
  | 'marigold'
  | 'jasmine'
  | 'peacock'
  | 'mandala'
  | 'diya'
  | 'uploaded';

export interface CardDecorativeSticker {
  id: string;
  elementKey: DecorativeStickerElementKey;
  imageUrl?: string;
  page: number;
  xPercent: number;
  yPercent: number;
  sizePx: number;
  opacity: number;
  rotationDeg: number;
  color: string;
}

export type CardBorderFrameStyle =
  | 'temple-arch'
  | 'mughal-jharokha'
  | 'floral-garland'
  | 'antique-double-gold'
  | 'minimal-hairline'
  | 'south-temple-gopuram';

export type CardCornerMotif = 'lotus' | 'marigold' | 'peacock' | 'kalash' | 'mandala' | 'none';

export type CardBackdropPattern =
  | 'none'
  | 'mandala'
  | 'silk'
  | 'handmade-paper'
  | 'sandstone'
  | 'floral-jaali'
  | 'marble';

export type CardWidthPreset = 'classic-5x7' | 'royal-tall' | 'square-keepsake';

export interface HinduPalettePreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  border: string;
}

export interface HinduTemplateDefinition {
  id: HinduTemplateId;
  name: string;
  subtitle: string;
  category: string;
  palette: HinduPalettePreset;
  borderFrameStyle: CardBorderFrameStyle;
  cornerMotif: CardCornerMotif;
  backdropPattern: CardBackdropPattern;
  headingFont: string;
  bodyFont: string;
  devanagariFont: string;
  recommendedDeity: SacredDeityKey;
}

export const HINDU_COLOR_PALETTES: HinduPalettePreset[] = [
  {
    id: 'traditional-red-gold',
    name: 'Traditional: Deep Red, Gold & Ivory',
    primary: '#7D1420',
    secondary: '#520B13',
    accent: '#C6973F',
    background: '#FBF4E7',
    surface: '#FFFDF8',
    text: '#2B1618',
    border: '#C6973F',
  },
  {
    id: 'royal-emerald-gold',
    name: 'Royal: Emerald, Antique Gold & Ivory',
    primary: '#084C3E',
    secondary: '#042C24',
    accent: '#B8892F',
    background: '#FBF7EE',
    surface: '#FFFDF9',
    text: '#1F2320',
    border: '#B8892F',
  },
  {
    id: 'elegant-dusty-rose',
    name: 'Elegant: Dusty Rose, Champagne & Ivory',
    primary: '#8A3B4C',
    secondary: '#5D2330',
    accent: '#C8A170',
    background: '#FDF7F4',
    surface: '#FFFFFF',
    text: '#321E22',
    border: '#D4B084',
  },
  {
    id: 'heritage-maroon-cream',
    name: 'Heritage: Maroon, Cream & Gold',
    primary: '#5C1124',
    secondary: '#3E0A17',
    accent: '#D1A048',
    background: '#F7EFE0',
    surface: '#FFFBF2',
    text: '#281518',
    border: '#C8963E',
  },
  {
    id: 'minimal-white-gold',
    name: 'Minimal: White, Ivory & Subtle Gold',
    primary: '#4A3A28',
    secondary: '#2B2219',
    accent: '#B69355',
    background: '#FFFFFF',
    surface: '#FCF9F2',
    text: '#241F1A',
    border: '#D8C299',
  },
];

export const HINDU_WEDDING_TEMPLATES: HinduTemplateDefinition[] = [
  {
    id: 'traditional-red-gold',
    name: 'Traditional Red & Gold',
    subtitle: 'Kumkum vermilion, antique gold foil & sacred Ganesh invocation',
    category: 'Traditional',
    palette: HINDU_COLOR_PALETTES[0],
    borderFrameStyle: 'temple-arch',
    cornerMotif: 'marigold',
    backdropPattern: 'silk',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'ganesha',
  },
  {
    id: 'royal-rajasthani',
    name: 'Royal Rajasthani',
    subtitle: 'Udaipur jharokha arches, royal maroon & sandstone cream',
    category: 'Royal Heritage',
    palette: HINDU_COLOR_PALETTES[3],
    borderFrameStyle: 'mughal-jharokha',
    cornerMotif: 'peacock',
    backdropPattern: 'sandstone',
    headingFont: 'Cinzel',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'ganesha',
  },
  {
    id: 'emerald-antique-gold',
    name: 'Emerald & Antique Gold',
    subtitle: 'Deep emerald velvet, Carrara ivory marble & gold filigree',
    category: 'Signature Royal',
    palette: HINDU_COLOR_PALETTES[1],
    borderFrameStyle: 'antique-double-gold',
    cornerMotif: 'lotus',
    backdropPattern: 'marble',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'ganesha',
  },
  {
    id: 'ivory-mughal',
    name: 'Ivory & Mughal',
    subtitle: 'Carved Mughal archways on warm parchment ivory with delicate jaali',
    category: 'Architectural',
    palette: {
      id: 'ivory-mughal',
      name: 'Ivory & Mughal Bronze',
      primary: '#7D5C2B',
      secondary: '#4C3618',
      accent: '#B98C45',
      background: '#FAF4E8',
      surface: '#FFFDF7',
      text: '#2B2216',
      border: '#C6A163',
    },
    borderFrameStyle: 'mughal-jharokha',
    cornerMotif: 'mandala',
    backdropPattern: 'floral-jaali',
    headingFont: 'Playfair Display',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'kalash',
  },
  {
    id: 'minimalist-hindu',
    name: 'Minimalist Hindu Wedding',
    subtitle: 'Refined white & gold foil with crisp Devanagari blessings & clean whitespace',
    category: 'Minimalist',
    palette: HINDU_COLOR_PALETTES[4],
    borderFrameStyle: 'minimal-hairline',
    cornerMotif: 'none',
    backdropPattern: 'handmade-paper',
    headingFont: 'Playfair Display',
    bodyFont: 'Inter',
    devanagariFont: 'Noto Sans Devanagari',
    recommendedDeity: 'om',
  },
  {
    id: 'floral-traditional',
    name: 'Floral Traditional',
    subtitle: 'Marigold & jasmine garlands framing celebratory family blessings',
    category: 'Botanical',
    palette: HINDU_COLOR_PALETTES[2],
    borderFrameStyle: 'floral-garland',
    cornerMotif: 'marigold',
    backdropPattern: 'handmade-paper',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'ganesha',
  },
  {
    id: 'south-indian-traditional',
    name: 'South Indian Traditional',
    subtitle: 'Kanjeevaram temple borders, turmeric-gold & sacred gopuram crest',
    category: 'South Indian',
    palette: {
      id: 'south-indian-traditional',
      name: 'Kanjeevaram Gold & Turmeric',
      primary: '#8C3F19',
      secondary: '#5B250C',
      accent: '#C9942A',
      background: '#FBF2DE',
      surface: '#FFFBF0',
      text: '#2D1A0E',
      border: '#C9942A',
    },
    borderFrameStyle: 'south-temple-gopuram',
    cornerMotif: 'kalash',
    backdropPattern: 'mandala',
    headingFont: 'Cinzel',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'vishnu-lakshmi',
  },
  {
    id: 'modern-luxury-indian',
    name: 'Modern Luxury Indian Wedding',
    subtitle: 'Bespoke editorial rose-gold & champagne card with royal typography',
    category: 'Modern Luxury',
    palette: {
      id: 'modern-luxury-indian',
      name: 'Champagne & Rose Gold Luxury',
      primary: '#632638',
      secondary: '#3A1420',
      accent: '#C49A5A',
      background: '#FCF6F0',
      surface: '#FFFFFF',
      text: '#27171C',
      border: '#C49A5A',
    },
    borderFrameStyle: 'antique-double-gold',
    cornerMotif: 'lotus',
    backdropPattern: 'silk',
    headingFont: 'Playfair Display',
    bodyFont: 'Plus Jakarta Sans',
    devanagariFont: 'Noto Serif Devanagari',
    recommendedDeity: 'radha-krishna',
  },
];

export interface HinduWeddingCardConfig {
  enabled: boolean;
  templateId: HinduTemplateId;
  language: WeddingLanguageMode;
  pageCount: number;
  pageTitles: string[];
  cardWidthPreset: CardWidthPreset;
  palette: HinduPalettePreset;
  borderFrameStyle: CardBorderFrameStyle;
  cornerMotif: CardCornerMotif;
  backdropPattern: CardBackdropPattern;
  decorativeStickers: CardDecorativeSticker[];
  blocks: HinduWeddingBlock[];
  ourStorySection?: OurStorySectionConfig;
  receptionSection?: ReceptionSectionConfig;
  locationSection?: LocationSectionConfig;
  closingSection?: ClosingSectionConfig;
  rsvpSection?: RsvpVisualSectionConfig;
}

export interface EventSeedForDesigner {
  eventType?: string;
  title?: string;
  hostNames?: string;
  honoreePrimaryName?: string | null;
  honoreeSecondaryName?: string | null;
  familyNames?: string | null;
  mainEventDate?: string | null;
  startDate?: string | null;
  primaryVenueName?: string | null;
  city?: string | null;
  directionsUrl?: string | null;
  guestContactPhone?: string | null;
  venueAddress?: string | null;
  mainWeddingTime?: string | null;
  functions?: Array<{ id: string; title: string }>;
}

export function getHinduTemplateById(id?: string | null): HinduTemplateDefinition {
  return (
    HINDU_WEDDING_TEMPLATES.find((t) => t.id === id) ||
    HINDU_WEDDING_TEMPLATES[0]
  );
}

export function applyEnvelopePrototypePreset(
  current: EnvelopeDesignConfig,
  proto: EnvelopePrototypePreset,
): EnvelopeDesignConfig {
  const theme = findCollectionThemeById(proto.themePresetId);
  const compatMaterial = resolveCompatibleMaterial(proto.objectCategory, proto.material);
  return {
    ...current,
    prototypeId: proto.id,
    presetId: theme.id,
    scene: {
      ...current.scene,
      sceneId: proto.sceneId,
    },
    objectCategory: proto.objectCategory,
    objectSubtype: proto.objectSubtype,
    collection: proto.collection,
    collectionThemeId: theme.id,
    materialFinish: compatMaterial,
    frontColor: theme.frontColor,
    backColor: theme.backColor,
    flapColor: theme.flapColor,
    accentColor: theme.accentColor,
    textColor: theme.textColor,
    borderColor: theme.borderColor,
    borderPattern: theme.borderPattern,
    headingFont: theme.headingFont,
    waxSeal: proto.waxSeal,
    waxSealColor: theme.waxSealColor,
    ribbonEnabled: proto.ribbonEnabled,
    ribbonColor: theme.ribbonColor,
    ribbonStyle: proto.ribbonStyle,
    embellishmentStyle: proto.embellishmentStyle,
  };
}

export function getDefaultEnvelopeDesignConfig(seed?: EventSeedForDesigner): EnvelopeDesignConfig {
  // Intentionally default to Ivory & Champagne Wax-Sealed Envelope (NOT Emerald Green)
  const proto = SIGNATURE_ENVELOPE_PROTOTYPES[1];
  const theme = findCollectionThemeById(proto.themePresetId);
  return {
    enabled: true,
    presetId: theme.id,
    prototypeId: proto.id,
    scene: {
      sceneId: proto.sceneId,
      customImageUrl: '',
      posX: 50,
      posY: 50,
      scale: 1,
      brightness: 100,
      vignetteOpacity: 22,
      blurPx: 0,
      moodTint: 'natural',
    },
    objectCategory: proto.objectCategory,
    objectSubtype: proto.objectSubtype,
    collection: proto.collection,
    collectionThemeId: theme.id,
    material: 'handmade-paper',
    materialFinish: proto.material,
    frontColor: theme.frontColor,
    backColor: theme.backColor,
    flapColor: theme.flapColor,
    accentColor: theme.accentColor,
    textColor: theme.textColor,
    borderColor: theme.borderColor,
    borderPattern: theme.borderPattern,
    flapStyle: 'pointed-royal',
    embellishmentStyle: proto.embellishmentStyle,
    showDeitySymbol: true,
    deitySymbol: 'ganesha',
    customDeityImageUrl: '',
    religiousHeading: '॥ श्री गणेशाय नमः ॥',
    showCoupleNames: true,
    coupleNamesOverride: '',
    showWeddingDate: true,
    showFamilyName: Boolean(seed?.familyNames?.trim()),
    familyNameText: seed?.familyNames?.trim() || '',
    waxSeal: proto.waxSeal,
    waxSealColor: theme.waxSealColor,
    waxSealMonogram: buildCoupleMonogram(seed?.honoreePrimaryName, seed?.honoreeSecondaryName),
    ribbonEnabled: proto.ribbonEnabled,
    ribbonColor: theme.ribbonColor,
    ribbonStyle: proto.ribbonStyle,
    textAlign: 'center',
    textPosition: 'center',
    backReturnNote: seed?.hostNames?.trim() || 'With Warmest Regards',
    tapPromptText: 'Tap to Open Your Wedding Invitation',
    headingFont: theme.headingFont,
    bodyFont: 'Plus Jakarta Sans',
    fontScale: 1,
    kickerText: 'Shubh Vivah',
    nameFoilStyle: 'classic',
    innerLining: 'gold-leaf',
    waxSealShape: 'wax-drop',
    waxSealPlacement: 'bottom',
    animation: {
      idleMotion: 'gentle-float',
      openingSpeed: 'natural',
      petalEffect: true,
      shadowDepth: 'soft',
    },
  };
}

function buildCoupleMonogram(primary?: string | null, secondary?: string | null): string {
  const a = (primary || '').trim()[0];
  const b = (secondary || '').trim()[0];
  if (a && b) return `${a.toUpperCase()} ♥ ${b.toUpperCase()}`;
  if (a) return a.toUpperCase();
  return 'शुभ विवाह';
}

function defaultBlockStyle(
  tpl: HinduTemplateDefinition,
  overrides?: Partial<CardBlockStyle>,
): CardBlockStyle {
  return {
    fontFamily: tpl.bodyFont,
    fontSizePx: 15,
    fontWeight: '400',
    color: tpl.palette.text,
    textAlign: 'center',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
    borderRadius: 12,
    paddingPx: 12,
    marginBottomPx: 10,
    ...overrides,
  };
}

function defaultBlockLayout(overrides?: Partial<CardBlockLayout>): CardBlockLayout {
  return {
    freePosition: false,
    xPercent: 0,
    yPercent: 0,
    widthPercent: 100,
    minHeightPx: 48,
    ...overrides,
  };
}

export function getDefaultHinduWeddingCardConfig(
  seed?: EventSeedForDesigner,
): HinduWeddingCardConfig {
  const tpl = getHinduTemplateById('traditional-red-gold');
  const p = tpl.palette;
  const groomName = seed?.honoreePrimaryName?.trim() || '';
  const brideName = seed?.honoreeSecondaryName?.trim() || '';
  const functionOrderIds = (seed?.functions || []).map((f) => f.id);

  const blocks: HinduWeddingBlock[] = [
    {
      id: 'god-blessings',
      type: 'god-blessings',
      label: '1. God / Divine Blessings',
      page: 1,
      visible: true,
      order: 1,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.devanagariFont,
        fontSizePx: 18,
        fontWeight: '600',
        color: p.primary,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingHi: '॥ श्री गणेशाय नमः ॥',
        headingEn: 'With the Divine Blessings of Lord Ganesha',
        deity: tpl.recommendedDeity,
        customImageUrl: '',
        shlokaHi: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
        shlokaEn: 'May Lord Ganesha remove all obstacles and shower eternal grace upon this sacred union.',
      },
    },
    {
      id: 'groom-lineage',
      type: 'groom-lineage',
      label: '2. Groom Family Lineage',
      page: 1,
      visible: true,
      order: 2,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 14,
        color: p.text,
        backgroundColor: 'rgba(255,255,255,0.45)',
        borderColor: p.border,
        borderWidth: 1,
      }),
      layout: defaultBlockLayout(),
      data: {
        side: 'groom',
        headingHi: 'वर पक्ष (सपरिवार)',
        headingEn: "Groom's Family Lineage",
        grandfatherName: '',
        grandmotherName: '',
        fatherName: '',
        motherName: '',
        surname: '',
        prefixNote: 'Blessed descendants of',
      },
    },
    {
      id: 'bride-lineage',
      type: 'bride-lineage',
      label: '3. Bride Family Lineage',
      page: 1,
      visible: true,
      order: 3,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 14,
        color: p.text,
        backgroundColor: 'rgba(255,255,255,0.45)',
        borderColor: p.border,
        borderWidth: 1,
      }),
      layout: defaultBlockLayout(),
      data: {
        side: 'bride',
        headingHi: 'वधू पक्ष (सपरिवार)',
        headingEn: "Bride's Family Lineage",
        grandfatherName: '',
        grandmotherName: '',
        fatherName: '',
        motherName: '',
        surname: '',
        prefixNote: 'Blessed descendants of',
      },
    },
    {
      id: 'groom-details',
      type: 'groom-details',
      label: '4. Groom Details',
      page: 1,
      visible: true,
      order: 4,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.headingFont,
        fontSizePx: 30,
        fontWeight: '700',
        color: p.primary,
      }),
      layout: defaultBlockLayout(),
      data: {
        role: 'groom',
        honorificHi: 'आयुष्मान्',
        honorificEn: 'Chi.',
        fullName: groomName,
        relationLabelEn: 'Beloved Son of',
        relationLabelHi: 'सुपुत्र',
        parentsLine: '',
        photoUrl: '',
      },
    },
    {
      id: 'bride-details',
      type: 'bride-details',
      label: '5. Bride Details',
      page: 1,
      visible: true,
      order: 5,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.headingFont,
        fontSizePx: 30,
        fontWeight: '700',
        color: p.primary,
      }),
      layout: defaultBlockLayout(),
      data: {
        role: 'bride',
        honorificHi: 'सौभाग्यकांक्षिणी',
        honorificEn: 'Sau.',
        fullName: brideName,
        relationLabelEn: 'Beloved Daughter of',
        relationLabelHi: 'सुपुत्री',
        parentsLine: '',
        photoUrl: '',
      },
    },
    {
      id: 'invitation-message',
      type: 'invitation-message',
      label: '6. Family Invitation Message',
      page: 1,
      visible: true,
      order: 6,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 15,
        color: p.text,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingEn: 'Shubh Vivah Aamantran',
        headingHi: 'शुभ विवाह निमंत्रण',
        messageEn:
          'With the blessings of our elders and the grace of the Almighty, we cordially invite you to join us in celebrating the auspicious wedding ceremony of our beloved children.',
        messageHi:
          'ईश्वर की असीम अनुकम्पा एवं बड़ों के आशीर्वाद से हमारे प्रिय बच्चों के शुभ पाणिग्रहण संस्कार के पावन अवसर पर सपरिवार पधारने का स्नेहभरा आमंत्रण।',
      },
    },
    {
      id: 'date-muhurat',
      type: 'date-muhurat',
      label: '7. Wedding Date & Muhurat',
      page: 1,
      visible: true,
      order: 7,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.headingFont,
        fontSizePx: 18,
        fontWeight: '600',
        color: p.primary,
        backgroundColor: 'rgba(255,255,255,0.6)',
        borderColor: p.accent,
        borderWidth: 1,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingEn: 'Shubh Vivah Date & Muhurat',
        headingHi: 'शुभ विवाह तिथि एवं मुहूर्त',
        pherasTime: seed?.mainWeddingTime || 'Evening / Godhuli Vela',
        muhurat: '',
        tithi: '',
        showDayOfWeek: true,
        datePrefixNote: 'Auspicious Wedding Day',
      },
    },
    {
      id: 'festivities',
      type: 'festivities',
      label: '8. Wedding Festivities',
      page: 2,
      visible: true,
      order: 8,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 14,
        color: p.text,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingEn: 'Mangalik Karyakram (Wedding Festivities)',
        headingHi: 'मांगलिक कार्यक्रम',
        hiddenFunctionIds: [],
        functionOrderIds,
        functionMeta: {},
        showDressCode: true,
      },
    },
    {
      id: 'venue-location',
      type: 'venue-location',
      label: '9. Venue & Location',
      page: 2,
      visible: true,
      order: 9,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 14,
        color: p.text,
        backgroundColor: 'rgba(255,255,255,0.55)',
        borderColor: p.border,
        borderWidth: 1,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingEn: 'Wedding Venue & Directions',
        headingHi: 'विवाह स्थल एवं मार्गदर्शिका',
        showMapIllustration: true,
        customVenueNote: '',
      },
    },
    {
      id: 'family-closing',
      type: 'family-closing',
      label: '10. Family Closing Message',
      page: 2,
      visible: true,
      order: 10,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.headingFont,
        fontSizePx: 16,
        color: p.primary,
      }),
      layout: defaultBlockLayout(),
      data: {
        closingTextEn: 'We look forward to celebrating this auspicious occasion with you.',
        closingTextHi: 'आपकी स्नेहमयी उपस्थिति हमारे उत्सव की शोभा बढ़ाएगी।',
        groomFamilyLabel: '',
        brideFamilyLabel: '',
      },
    },
    {
      id: 'welcoming-members',
      type: 'welcoming-members',
      label: '11. Looking Forward to Welcome',
      page: 2,
      visible: true,
      order: 11,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 14,
        color: p.text,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingEn: 'Looking Forward to Welcome You (Darshanabhilashi)',
        headingHi: 'दर्शनाभिलाषी / स्वागतातुर',
        members: [],
        layoutStyle: 'vertical',
      },
    },
    {
      id: 'rsvp-info',
      type: 'rsvp-info',
      label: '12. RSVP & Additional Information',
      page: 2,
      visible: true,
      order: 12,
      style: defaultBlockStyle(tpl, {
        fontFamily: tpl.bodyFont,
        fontSizePx: 14,
        color: p.text,
      }),
      layout: defaultBlockLayout(),
      data: {
        headingEn: 'RSVP & Hospitality Desk',
        headingHi: 'सम्पर्क एवं आतिथ्य सूचना',
        contactPerson: '',
        contactNumber: seed?.guestContactPhone || '',
        rsvpUrl: '',
        accommodationDetails: '',
        travelInfo: '',
        additionalNotes: '',
        showRsvpButton: true,
      },
    },
  ];

  return {
    enabled: seed?.eventType ? seed.eventType === 'WEDDING' : true,
    templateId: 'traditional-red-gold',
    language: 'bilingual',
    pageCount: 2,
    pageTitles: ['Patrika Scroll', 'Hospitality & Welcoming'],
    cardWidthPreset: 'classic-5x7',
    palette: { ...tpl.palette },
    borderFrameStyle: tpl.borderFrameStyle,
    cornerMotif: tpl.cornerMotif,
    backdropPattern: tpl.backdropPattern,
    decorativeStickers: [],
    blocks,
    ourStorySection: {
      enabled: true,
      heading: 'Our Story',
      subheading: 'Moments That Led Us Together',
      storyText: '',
      items: [],
    },
    receptionSection: {
      enabled: true,
      theme: 'royal-maroon-gold',
      customBgColor: '#0A483A',
      borderStyle: 'double-gold',
      showCornerRoses: true,
      showGoldSparkles: true,
      heading: 'Grand Reception',
      subheading: 'An Evening of Dinner, Music & Celebration',
      dateOverride: '',
      timeOverride: '',
      venueOverride: '',
      addressOverride: '',
      message: 'Join us for a joyful evening reception to bless the newlyweds and celebrate together.',
    },
    locationSection: {
      enabled: true,
      mapTheme: 'match-invitation',
      heading: 'Venue & Directions',
      routeOriginLabel: 'Your Journey',
      landmarkNote: '',
      showLanternPin: true,
      showCopyButton: true,
      venueNameOverride: '',
      addressOverride: '',
      cityOverride: '',
      directionsUrlOverride: '',
    },
    closingSection: {
      enabled: true,
      showGaneshEmblem: true,
      showLanterns: true,
      showFlorals: true,
      headline: "We can't wait to celebrate with you",
      blessingNote: 'With warm regards, love & divine blessings',
    },
    rsvpSection: {
      eyebrow: 'We would love to celebrate with you',
      heading: 'RSVP & Celebration Plan',
      subheading: 'Kindly share your presence and travel plans so we may welcome you warmly.',
      celebrationPlanHeading: 'Your Celebration Plan',
      surfaceStyle: 'match-invitation',
      showOrnamentalBorder: true,
    },
  };
}

/**
 * Switches the Hindu Wedding template while strictly preserving all user-entered block content,
 * custom blocks, lineage names, photos, visibility, function ordering, and language selection.
 */
export function applyHinduTemplatePreservingContent(
  current: HinduWeddingCardConfig,
  nextTemplateId: HinduTemplateId,
): HinduWeddingCardConfig {
  const nextTpl = getHinduTemplateById(nextTemplateId);
  const prevTpl = getHinduTemplateById(current.templateId);

  const updatedBlocks = current.blocks.map((block) => {
    const isHeadingBlock =
      block.type === 'god-blessings' ||
      block.type === 'groom-details' ||
      block.type === 'bride-details' ||
      block.type === 'date-muhurat' ||
      block.type === 'family-closing';

    const usedDefaultPrevColor =
      block.style.color.toLowerCase() === prevTpl.palette.primary.toLowerCase() ||
      block.style.color.toLowerCase() === prevTpl.palette.text.toLowerCase() ||
      block.style.color.toLowerCase() === current.palette.primary.toLowerCase() ||
      block.style.color.toLowerCase() === current.palette.text.toLowerCase();

    const nextColor = usedDefaultPrevColor
      ? isHeadingBlock
        ? nextTpl.palette.primary
        : nextTpl.palette.text
      : block.style.color;

    const nextFont =
      block.type === 'god-blessings'
        ? nextTpl.devanagariFont
        : isHeadingBlock
          ? nextTpl.headingFont
          : nextTpl.bodyFont;

    const nextBorder =
      block.style.borderWidth > 0 ? nextTpl.palette.border : block.style.borderColor;

    return {
      ...block,
      style: {
        ...block.style,
        color: nextColor,
        fontFamily: nextFont,
        borderColor: nextBorder,
      },
    };
  });

  return {
    ...current,
    templateId: nextTpl.id,
    palette: { ...nextTpl.palette },
    borderFrameStyle: nextTpl.borderFrameStyle,
    cornerMotif: nextTpl.cornerMotif,
    backdropPattern: nextTpl.backdropPattern,
    blocks: updatedBlocks,
  };
}

export function normalizeEnvelopeDesignConfig(
  input?: Record<string, unknown> | Partial<EnvelopeDesignConfig> | null,
  seed?: EventSeedForDesigner,
): EnvelopeDesignConfig {
  const defaults = getDefaultEnvelopeDesignConfig(seed);
  if (!input || typeof input !== 'object') return defaults;
  const raw = input as Partial<EnvelopeDesignConfig>;
  const legacyMap: Record<EnvelopeMaterial, InvitationMaterialFinish> = {
    'handmade-paper': 'textured-paper',
    velvet: 'velvet',
    'silk-brocade': 'silk',
    'embossed-foil': 'embossed',
    'matte-cardstock': 'matte',
  };
  const objectCategory = raw.objectCategory || defaults.objectCategory;
  const rawFinish =
    raw.materialFinish || (raw.material ? legacyMap[raw.material] : undefined) || defaults.materialFinish;
  return {
    ...defaults,
    ...raw,
    enabled: raw.enabled ?? defaults.enabled,
    objectCategory,
    materialFinish: resolveCompatibleMaterial(objectCategory, rawFinish),
    showDeitySymbol: raw.showDeitySymbol ?? defaults.showDeitySymbol,
    showCoupleNames: raw.showCoupleNames ?? defaults.showCoupleNames,
    showWeddingDate: raw.showWeddingDate ?? defaults.showWeddingDate,
    showFamilyName: raw.showFamilyName ?? defaults.showFamilyName,
    ribbonEnabled: raw.ribbonEnabled ?? defaults.ribbonEnabled,
    scene: {
      ...defaults.scene,
      ...(raw.scene && typeof raw.scene === 'object' ? raw.scene : {}),
    },
    animation: {
      ...defaults.animation,
      ...(raw.animation && typeof raw.animation === 'object' ? raw.animation : {}),
    },
    fontScale:
      typeof raw.fontScale === 'number' && Number.isFinite(raw.fontScale)
        ? Math.min(1.5, Math.max(0.75, raw.fontScale))
        : defaults.fontScale,
  };
}

export function normalizeHinduWeddingCardConfig(
  input?: Record<string, unknown> | Partial<HinduWeddingCardConfig> | null,
  seed?: EventSeedForDesigner,
): HinduWeddingCardConfig {
  const defaults = getDefaultHinduWeddingCardConfig(seed);
  if (!input || typeof input !== 'object') return defaults;
  const raw = input as Partial<HinduWeddingCardConfig>;
  const tpl = getHinduTemplateById(raw.templateId);

  const incomingBlocks = Array.isArray(raw.blocks) ? raw.blocks : [];
  const mergedById = new Map<string, HinduWeddingBlock>();
  for (const defBlock of defaults.blocks) {
    mergedById.set(defBlock.id, defBlock);
  }
  for (const b of incomingBlocks) {
    if (!b || typeof b !== 'object' || typeof b.id !== 'string') continue;
    const base = mergedById.get(b.id);
    if (base) {
      mergedById.set(b.id, {
        ...base,
        ...b,
        style: { ...base.style, ...(b.style || {}) },
        layout: { ...base.layout, ...(b.layout || {}) },
        data: { ...base.data, ...(b.data || {}) },
      });
    } else {
      mergedById.set(b.id, {
        id: b.id,
        type: b.type || 'custom-text',
        label: b.label || 'Custom Block',
        page: typeof b.page === 'number' ? Math.max(1, b.page) : 1,
        visible: b.visible ?? true,
        order: typeof b.order === 'number' ? b.order : 99,
        style: { ...defaultBlockStyle(tpl), ...(b.style || {}) },
        layout: { ...defaultBlockLayout(), ...(b.layout || {}) },
        data: b.data && typeof b.data === 'object' ? b.data : {},
      });
    }
  }

  const pageCount = Math.max(
    1,
    Math.min(6, typeof raw.pageCount === 'number' ? raw.pageCount : defaults.pageCount),
  );
  const pageTitles = Array.isArray(raw.pageTitles) && raw.pageTitles.length > 0
    ? raw.pageTitles.slice(0, 6)
    : defaults.pageTitles;

  return {
    ...defaults,
    ...raw,
    enabled: raw.enabled ?? defaults.enabled,
    templateId: tpl.id,
    pageCount,
    pageTitles,
    palette: { ...tpl.palette, ...(raw.palette || {}) },
    decorativeStickers: Array.isArray(raw.decorativeStickers) ? raw.decorativeStickers : [],
    blocks: Array.from(mergedById.values()).sort((a, b) => a.order - b.order),
    ourStorySection: {
      ...defaults.ourStorySection!,
      ...(raw.ourStorySection && typeof raw.ourStorySection === 'object' ? raw.ourStorySection : {}),
      items: Array.isArray(raw.ourStorySection?.items) ? raw.ourStorySection.items : [],
    },
    receptionSection: {
      ...defaults.receptionSection!,
      ...(raw.receptionSection && typeof raw.receptionSection === 'object' ? raw.receptionSection : {}),
    },
    locationSection: {
      ...defaults.locationSection!,
      ...(raw.locationSection && typeof raw.locationSection === 'object' ? raw.locationSection : {}),
    },
    closingSection: {
      ...defaults.closingSection!,
      ...(raw.closingSection && typeof raw.closingSection === 'object' ? raw.closingSection : {}),
    },
    rsvpSection: {
      ...defaults.rsvpSection!,
      ...(raw.rsvpSection && typeof raw.rsvpSection === 'object' ? raw.rsvpSection : {}),
    },
  };
}

export function getHinduDayOfWeek(iso?: string | null, timeZone = 'Asia/Kolkata'): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timeZone || 'Asia/Kolkata',
      weekday: 'long',
    }).format(d);
  } catch {
    return '';
  }
}

export function createCustomCardBlock(
  type: 'custom-text' | 'custom-divider' | 'custom-image',
  page: number,
  nextOrder: number,
  palette: HinduPalettePreset,
  headingFont: string,
  bodyFont: string,
): HinduWeddingBlock {
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    type,
    label:
      type === 'custom-divider'
        ? 'Ornamental Divider'
        : type === 'custom-image'
          ? 'Custom Artwork / Photo'
          : 'Custom Text Block',
    page,
    visible: true,
    order: nextOrder,
    style: {
      fontFamily: type === 'custom-text' ? bodyFont : headingFont,
      fontSizePx: 15,
      fontWeight: '400',
      color: palette.text,
      textAlign: 'center',
      backgroundColor: 'transparent',
      borderColor: palette.border,
      borderWidth: 0,
      borderRadius: 12,
      paddingPx: 10,
      marginBottomPx: 10,
    },
    layout: defaultBlockLayout(),
    data: {
      title: type === 'custom-text' ? 'Special Family Note' : '',
      body: type === 'custom-text' ? 'Enter custom blessings, program note, or poem.' : '',
      imageUrl: '',
      ornamentId: type === 'custom-divider' ? 'lotus' : 'none',
    },
  };
}
