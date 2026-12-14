import type { EventSeedForDesigner } from './hindu-wedding-designer';

export type HeroPaletteId =
  | 'peach-champagne'
  | 'royal-red-gold'
  | 'ivory-champagne'
  | 'pastel-pink-peach'
  | 'lavender-silver'
  | 'royal-blue-gold'
  | 'sage-ivory';

export type HeroArtworkPresetId =
  | 'peach-palace-couple'
  | 'royal-red-palace-couple'
  | 'ivory-lavender-pavilion-couple'
  | 'palace-architectural-empty'
  | 'custom';

export interface HeroPalettePreset {
  id: HeroPaletteId;
  name: string;
  subtitle: string;
  headingColor: string;
  detailColor: string;
  accentColor: string;
  badgeBg: string;
  scrimTop: string;
  scrimBottom: string;
  floralTint: string;
  petalColors: [string, string, string];
  defaultArtworkPresetId: HeroArtworkPresetId;
}

export const HERO_THEME_PALETTES: HeroPalettePreset[] = [
  {
    id: 'peach-champagne',
    name: 'Peach, Champagne & Blush (Signature)',
    subtitle: 'Warm peach, ivory marble, muted sage green & antique gold',
    headingColor: '#5B1E29',
    detailColor: '#4F352C',
    accentColor: '#B5843B',
    badgeBg: 'rgba(255, 248, 240, 0.84)',
    scrimTop: 'rgba(255, 244, 234, 0.80)',
    scrimBottom: 'rgba(250, 232, 218, 0.25)',
    floralTint: '#D98A7C',
    petalColors: ['#F2B5A7', '#F6D9BA', '#E8A87C'],
    defaultArtworkPresetId: 'peach-palace-couple',
  },
  {
    id: 'royal-red-gold',
    name: 'Royal Red & Antique Gold',
    subtitle: 'Heritage vermilion drapes, warm sandstone & temple brass glow',
    headingColor: '#69101C',
    detailColor: '#4B281B',
    accentColor: '#B88428',
    badgeBg: 'rgba(255, 246, 234, 0.88)',
    scrimTop: 'rgba(253, 240, 224, 0.82)',
    scrimBottom: 'rgba(92, 17, 29, 0.22)',
    floralTint: '#B92935',
    petalColors: ['#D64B52', '#F0B64D', '#F7DCA1'],
    defaultArtworkPresetId: 'royal-red-palace-couple',
  },
  {
    id: 'ivory-champagne',
    name: 'Ivory & Champagne',
    subtitle: 'Carrara marble sunlight, pearl white jasmine & antique bronze',
    headingColor: '#3E2B1E',
    detailColor: '#5C4633',
    accentColor: '#A97D38',
    badgeBg: 'rgba(255, 253, 248, 0.88)',
    scrimTop: 'rgba(255, 251, 243, 0.82)',
    scrimBottom: 'rgba(235, 222, 200, 0.22)',
    floralTint: '#C8A367',
    petalColors: ['#FAF0DF', '#E8D2AA', '#D6B37C'],
    defaultArtworkPresetId: 'peach-palace-couple',
  },
  {
    id: 'pastel-pink-peach',
    name: 'Pastel Pink & Peach',
    subtitle: 'Soft garden rose pink, warm apricot & romantic rose-gold foil',
    headingColor: '#682534',
    detailColor: '#5A333A',
    accentColor: '#BA766B',
    badgeBg: 'rgba(255, 245, 246, 0.86)',
    scrimTop: 'rgba(255, 241, 242, 0.80)',
    scrimBottom: 'rgba(245, 212, 214, 0.25)',
    floralTint: '#DF8B96',
    petalColors: ['#F4B8C1', '#F7CCB8', '#FCE4E6'],
    defaultArtworkPresetId: 'peach-palace-couple',
  },
  {
    id: 'lavender-silver',
    name: 'Lavender & Silver',
    subtitle: 'Twilight wistaria pavilion, jasmine ivory & sterling platinum',
    headingColor: '#35264E',
    detailColor: '#433859',
    accentColor: '#7C7498',
    badgeBg: 'rgba(249, 247, 255, 0.88)',
    scrimTop: 'rgba(246, 242, 255, 0.82)',
    scrimBottom: 'rgba(72, 56, 108, 0.22)',
    floralTint: '#9D8EC4',
    petalColors: ['#D4C8F0', '#ECE8F8', '#B8D0B8'],
    defaultArtworkPresetId: 'ivory-lavender-pavilion-couple',
  },
  {
    id: 'royal-blue-gold',
    name: 'Royal Blue & Gold',
    subtitle: 'Jodhpur sapphire arches, ivory marble steps & sunlit gold trim',
    headingColor: '#172E58',
    detailColor: '#2B3A54',
    accentColor: '#B58934',
    badgeBg: 'rgba(249, 247, 241, 0.90)',
    scrimTop: 'rgba(245, 242, 234, 0.84)',
    scrimBottom: 'rgba(20, 42, 84, 0.22)',
    floralTint: '#C6973F',
    petalColors: ['#E6C47A', '#F4E5C2', '#8AA4D6'],
    defaultArtworkPresetId: 'ivory-lavender-pavilion-couple',
  },
  {
    id: 'sage-ivory',
    name: 'Sage Green & Ivory',
    subtitle: 'Muted eucalyptus leaves, ivory lotus blooms & warm antique gold',
    headingColor: '#233A2A',
    detailColor: '#3E4C3F',
    accentColor: '#9C7B3B',
    badgeBg: 'rgba(250, 252, 246, 0.88)',
    scrimTop: 'rgba(248, 250, 243, 0.82)',
    scrimBottom: 'rgba(65, 92, 68, 0.22)',
    floralTint: '#7C9B7C',
    petalColors: ['#CFE0C8', '#FAF3E3', '#E8CFA2'],
    defaultArtworkPresetId: 'ivory-lavender-pavilion-couple',
  },
];

export interface HeroArtworkPreset {
  id: HeroArtworkPresetId;
  name: string;
  subtitle: string;
  imageUrl: string;
  includesCouple: boolean;
}

export const HERO_ARTWORK_PRESETS: HeroArtworkPreset[] = [
  {
    id: 'peach-palace-couple',
    name: 'Peach & Champagne Palace Staircase (With Couple)',
    subtitle: 'Grand sunlit ivory marble staircase, jasmine garlands, brass lamps & 3D animated couple',
    imageUrl: '/images/wedding-hero/palace-peach-champagne.jpg',
    includesCouple: true,
  },
  {
    id: 'royal-red-palace-couple',
    name: 'Royal Red & Gold Palace Courtyard (With Couple)',
    subtitle: 'Crimson heritage drapes, marigold garlands, brass diyas & royal couple on marble steps',
    imageUrl: '/images/wedding-hero/palace-royal-red-gold.jpg',
    includesCouple: true,
  },
  {
    id: 'ivory-lavender-pavilion-couple',
    name: 'Ivory, Lavender & Sage Pavilion (With Couple)',
    subtitle: 'Ethereal garden-palace columns, hanging blooms, sage foliage & couple in lower frame',
    imageUrl: '/images/wedding-hero/palace-lavender-ivory.jpg',
    includesCouple: true,
  },
  {
    id: 'palace-architectural-empty',
    name: 'Grand Palace Staircase Only (No Couple)',
    subtitle: 'Clean sunlit palace architecture ready for your own uploaded couple portrait',
    imageUrl: '/images/wedding-hero/palace-backdrop-empty.jpg',
    includesCouple: false,
  },
  {
    id: 'custom',
    name: 'Custom Uploaded Hero Artwork',
    subtitle: 'Upload your own pre-wedding artwork or palace photograph',
    imageUrl: '',
    includesCouple: false,
  },
];

export type ContinuousBackdropStyle =
  | 'match-theme'
  | 'palace-marble'
  | 'royal-haveli'
  | 'floral-garden'
  | 'temple-sandstone'
  | 'banarasi-silk'
  | 'custom';

export interface CinematicHeroConfig {
  enabled: boolean;
  paletteId: HeroPaletteId;
  artworkPresetId: HeroArtworkPresetId;
  customBackgroundUrl: string;
  coupleArtworkMode: 'integrated-scene' | 'custom-uploaded' | 'hidden';
  customCoupleImageUrl: string;
  coupleNamesOverride: string;
  nameSeparator: '♡' | '&' | 'weds' | 'and';
  introLine: string;
  customDateOverride: string;
  weddingTimeOverride: string;
  venueNameOverride: string;
  locationOverride: string;
  romanticMessage: string;
  language: 'en' | 'hi' | 'bilingual';
  headingFont: 'Cormorant Garamond' | 'Cinzel' | 'Playfair Display' | 'Noto Serif Devanagari';
  textPlacement: 'upper-middle' | 'center' | 'top';
  textColorOverride: string;
  showHangingFlorals: boolean;
  showFallingPetals: boolean;
  showLightRays: boolean;
  enableSlowZoom: boolean;
  showVenueDetails: boolean;
  showGaneshEmblem?: boolean;
  ctaLabel: string;
  continuousBackdropStyle?: ContinuousBackdropStyle;
  customBackdropUrl?: string;
  backdropOpacity?: number;
  backdropPosY?: number;
  backdropScale?: number;
  backdropShowArches?: boolean;
  backdropShowFlorals?: boolean;
}

export function getHeroPaletteById(id?: string | null): HeroPalettePreset {
  return (
    HERO_THEME_PALETTES.find((p) => p.id === id) ||
    HERO_THEME_PALETTES[0]
  );
}

export function getHeroArtworkById(id?: string | null): HeroArtworkPreset {
  return (
    HERO_ARTWORK_PRESETS.find((a) => a.id === id) ||
    HERO_ARTWORK_PRESETS[0]
  );
}

export function getDefaultCinematicHeroConfig(seed?: EventSeedForDesigner): CinematicHeroConfig {
  return {
    enabled: true,
    paletteId: 'peach-champagne',
    artworkPresetId: 'peach-palace-couple',
    customBackgroundUrl: '',
    coupleArtworkMode: 'integrated-scene',
    customCoupleImageUrl: '',
    coupleNamesOverride: '',
    nameSeparator: '♡',
    introLine: 'And so,\ntheir forever begins...',
    customDateOverride: '',
    weddingTimeOverride: seed?.mainWeddingTime?.trim() || '',
    venueNameOverride: '',
    locationOverride: '',
    romanticMessage: 'An evening of love, laughter & happily ever after.',
    language: 'en',
    headingFont: 'Cormorant Garamond',
    textPlacement: 'upper-middle',
    textColorOverride: '',
    showHangingFlorals: true,
    showFallingPetals: true,
    showLightRays: true,
    enableSlowZoom: true,
    showVenueDetails: true,
    showGaneshEmblem: true,
    ctaLabel: 'Explore Wedding Invitation',
    continuousBackdropStyle: 'match-theme',
    customBackdropUrl: '',
    backdropOpacity: 68,
    backdropPosY: 35,
    backdropScale: 107,
    backdropShowArches: true,
    backdropShowFlorals: true,
  };
}

export function normalizeCinematicHeroConfig(
  input?: Record<string, unknown> | Partial<CinematicHeroConfig> | null,
  seed?: EventSeedForDesigner,
): CinematicHeroConfig {
  const defaults = getDefaultCinematicHeroConfig(seed);
  if (!input || typeof input !== 'object') return defaults;
  const raw = input as Partial<CinematicHeroConfig>;
  return {
    ...defaults,
    ...raw,
    enabled: raw.enabled ?? defaults.enabled,
    showHangingFlorals: raw.showHangingFlorals ?? defaults.showHangingFlorals,
    showFallingPetals: raw.showFallingPetals ?? defaults.showFallingPetals,
    showLightRays: raw.showLightRays ?? defaults.showLightRays,
    enableSlowZoom: raw.enableSlowZoom ?? defaults.enableSlowZoom,
    showVenueDetails: raw.showVenueDetails ?? defaults.showVenueDetails,
    showGaneshEmblem: raw.showGaneshEmblem ?? defaults.showGaneshEmblem,
  };
}
