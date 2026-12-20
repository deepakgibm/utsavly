export * from './save-the-date-types';
export { SAVE_THE_DATE_TEMPLATES } from './save-the-date-catalogue';

import { SAVE_THE_DATE_TEMPLATES } from './save-the-date-catalogue';
import {
  SAVE_THE_DATE_BG_PRESETS,
  SAVE_THE_DATE_FONT_OPTIONS,
  type SaveTheDateBackgroundConfig,
  type SaveTheDateBgPreset,
  type SaveTheDateCollection,
  type SaveTheDateComposition,
  type SaveTheDateContentLabels,
  type SaveTheDateCornerStyle,
  type SaveTheDateCoupleConfig,
  type SaveTheDateCustomizationConfig,
  type SaveTheDateDecorativeElement,
  type SaveTheDateDecorationsConfig,
  type SaveTheDateFontFamily,
  type SaveTheDateLayoutConfig,
  type SaveTheDateOrientation,
  type SaveTheDatePhotoConfig,
  type SaveTheDateSortOption,
  type SaveTheDateTemplateDefinition,
  type SaveTheDateTextAlign,
  type SaveTheDateTextStyle,
  type SaveTheDateTexture,
  type SaveTheDateVisibilityConfig,
  type SaveTheDateWreathStyle,
} from './save-the-date-types';

export function cloneSaveTheDateConfig(
  cfg: SaveTheDateCustomizationConfig,
): SaveTheDateCustomizationConfig {
  return JSON.parse(JSON.stringify(cfg)) as SaveTheDateCustomizationConfig;
}

export function getSaveTheDateTemplateBySlug(
  slug?: string | null,
): SaveTheDateTemplateDefinition {
  return (
    SAVE_THE_DATE_TEMPLATES.find((t) => t.slug === slug) ||
    SAVE_THE_DATE_TEMPLATES[0]
  );
}

export function getDefaultSaveTheDateCustomization(
  slug?: string | null,
): SaveTheDateCustomizationConfig {
  return cloneSaveTheDateConfig(getSaveTheDateTemplateBySlug(slug).templateConfig);
}

const VALID_FONTS = new Set<string>(SAVE_THE_DATE_FONT_OPTIONS.map((f) => f.value));
const VALID_ALIGN = new Set<string>(['left', 'center', 'right']);
const VALID_WEIGHTS = new Set<number>([300, 400, 500, 600, 700]);
const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\([^)]{1,40}\)|transparent)$/;

const VALID_WREATHS = new Set<string>([
  'floral-wreath',
  'royal-arch',
  'minimal-frame',
  'botanical-oval',
  'mughal-arch',
  'art-deco-frame',
  'marigold-toran',
  'destination-arch',
  'mandala-ring',
  'temple-arch',
  'rose-garland',
  'lavender-wreath',
  'tropical-canopy',
  'heart-wreath',
  'oval-foil',
  'jharokha-frame',
  'none',
]);

const VALID_CORNERS = new Set<string>([
  'rose-corners',
  'paisley-gold',
  'hairline-ticks',
  'eucalyptus-sprigs',
  'mughal-filigree',
  'geometric-corners',
  'marigold-corners',
  'botanical-palm',
  'lotus-corners',
  'deco-fans',
  'lavender-sprigs',
  'vintage-flourish',
  'none',
]);

const VALID_BORDERS = new Set<string>(['none', 'single', 'double', 'ornate', 'dashed']);

const VALID_TEXTURES = new Set<string>([
  'none',
  'paper',
  'linen',
  'shimmer',
  'petals',
  'marble',
  'velvet',
  'foil',
  'newsprint',
  'watercolor',
  'stars',
  'botanical-shadow',
]);

const VALID_ORIENTATIONS = new Set<string>(['portrait', 'square', 'story']);

const VALID_DATE_LAYOUTS = new Set<string>([
  'editorial-bar',
  'stacked-hero',
  'split-columns',
  'pill-badge',
]);

const VALID_COMPOSITIONS = new Set<string>([
  'classic-center',
  'temple-gopuram',
  'mandala-medallion',
  'palace-window',
  'editorial-split',
  'magazine-cover',
  'newspaper',
  'passport',
  'boarding-pass',
  'calendar-grid',
  'polaroid',
  'cinematic-poster',
  'vintage-postcard',
  'modern-collage',
  'couple-silhouette',
  'sunset-horizon',
  'heart-monogram',
  'storybook-cover',
  'luxury-marble',
  'floral-arch-full',
  'tropical-frame',
  'minimal-monogram',
]);

const VALID_PHOTO_SHAPES = new Set<string>(['arch', 'circle', 'rect', 'polaroid', 'oval']);

function safeStr(val: unknown, fallback: string, maxLen: number): string {
  return typeof val === 'string' ? val.slice(0, maxLen) : fallback;
}

function safeColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && COLOR_RE.test(val.trim())) return val.trim();
  return fallback;
}

function safeNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.min(max, Math.max(min, val));
  }
  return fallback;
}

function safeBool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function normalizeTextStyle(
  raw: unknown,
  fallback: SaveTheDateTextStyle,
): SaveTheDateTextStyle {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<SaveTheDateTextStyle>;
  return {
    fontFamily:
      typeof s.fontFamily === 'string' && VALID_FONTS.has(s.fontFamily)
        ? (s.fontFamily as SaveTheDateFontFamily)
        : fallback.fontFamily,
    fontSize: safeNum(s.fontSize, fallback.fontSize, 8, 96),
    color: safeColor(s.color, fallback.color),
    fontWeight:
      typeof s.fontWeight === 'number' && VALID_WEIGHTS.has(s.fontWeight)
        ? (s.fontWeight as SaveTheDateTextStyle['fontWeight'])
        : fallback.fontWeight,
    textAlign:
      typeof s.textAlign === 'string' && VALID_ALIGN.has(s.textAlign)
        ? (s.textAlign as SaveTheDateTextAlign)
        : fallback.textAlign,
    lineHeight: safeNum(s.lineHeight, fallback.lineHeight, 0.85, 2.4),
    letterSpacing: safeNum(s.letterSpacing, fallback.letterSpacing, -0.08, 0.6),
    italic: safeBool(s.italic, Boolean(fallback.italic)),
    uppercase: safeBool(s.uppercase, Boolean(fallback.uppercase)),
  };
}

function normalizeElements(raw: unknown): SaveTheDateDecorativeElement[] {
  if (!Array.isArray(raw)) return [];
  const validKinds = new Set([
    'floral-cluster',
    'lotus',
    'sparkle',
    'heart',
    'leaf-sprig',
    'marigold',
    'monogram-ring',
    'compass',
    'diya',
    'bell',
    'star-burst',
    'custom-image',
  ]);
  return raw
    .slice(0, 16)
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const e = item as Partial<SaveTheDateDecorativeElement>;
      return {
        id: safeStr(e.id, `el-${idx + 1}`, 48),
        kind:
          typeof e.kind === 'string' && validKinds.has(e.kind)
            ? (e.kind as SaveTheDateDecorativeElement['kind'])
            : 'sparkle',
        label: safeStr(e.label, 'Decoration', 60),
        imageUrl: e.imageUrl ? safeStr(e.imageUrl, '', 600) : undefined,
        // Safe boundaries keep dragged/placed decorations inside the card canvas
        x: safeNum(e.x, 0, -46, 46),
        y: safeNum(e.y, 0, -46, 46),
        scale: safeNum(e.scale, 1, 0.25, 2.5),
        rotation: safeNum(e.rotation, 0, -180, 180),
        opacity: safeNum(e.opacity, 0.9, 0.05, 1),
        color: safeColor(e.color, '#C69749'),
        zIndex: safeNum(e.zIndex, 6, 1, 30),
        visible: safeBool(e.visible, true),
      };
    });
}

function normalizePhoto(
  raw: unknown,
  fallback?: SaveTheDatePhotoConfig,
): SaveTheDatePhotoConfig {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<SaveTheDatePhotoConfig>;
  const fb = fallback || {
    imageUrl: '',
    frameShape: 'arch' as const,
    scale: 100,
    posX: 50,
    posY: 40,
    grayscale: false,
    visible: false,
  };
  return {
    imageUrl: safeStr(p.imageUrl, fb.imageUrl, 600),
    frameShape:
      typeof p.frameShape === 'string' && VALID_PHOTO_SHAPES.has(p.frameShape)
        ? (p.frameShape as SaveTheDatePhotoConfig['frameShape'])
        : fb.frameShape,
    scale: safeNum(p.scale, fb.scale, 80, 220),
    posX: safeNum(p.posX, fb.posX, 0, 100),
    posY: safeNum(p.posY, fb.posY, 0, 100),
    grayscale: safeBool(p.grayscale, Boolean(fb.grayscale)),
    visible: safeBool(p.visible, Boolean(fb.visible)),
  };
}

export function normalizeSaveTheDateCustomization(
  raw: unknown,
  fallbackSlug?: string | null,
): SaveTheDateCustomizationConfig {
  const fb = getDefaultSaveTheDateCustomization(fallbackSlug);
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<SaveTheDateCustomizationConfig>;
  const bg = (obj.background || {}) as Partial<SaveTheDateBackgroundConfig>;
  const dec = (obj.decorations || {}) as Partial<SaveTheDateDecorationsConfig>;
  const typ = (obj.typography || {}) as Partial<SaveTheDateCustomizationConfig['typography']>;
  const cpl = (obj.couple || {}) as Partial<SaveTheDateCoupleConfig>;
  const vis = (obj.visibility || {}) as Partial<SaveTheDateVisibilityConfig>;
  const lbl = (obj.labels || {}) as Partial<SaveTheDateContentLabels>;
  const lyt = (obj.layout || {}) as Partial<SaveTheDateLayoutConfig>;

  return {
    version: 1,
    background: {
      mode: bg.mode === 'solid' || bg.mode === 'gradient' || bg.mode === 'image' ? bg.mode : fb.background.mode,
      color: safeColor(bg.color, fb.background.color),
      gradientTo: safeColor(bg.gradientTo, fb.background.gradientTo),
      gradientAngle: safeNum(bg.gradientAngle, fb.background.gradientAngle, 0, 360),
      presetId:
        typeof bg.presetId === 'string' && SAVE_THE_DATE_BG_PRESETS.some((p) => p.id === bg.presetId)
          ? (bg.presetId as SaveTheDateBgPreset)
          : fb.background.presetId,
      imageUrl: safeStr(bg.imageUrl, fb.background.imageUrl, 600),
      imageScale: safeNum(bg.imageScale, fb.background.imageScale, 50, 250),
      imagePosX: safeNum(bg.imagePosX, fb.background.imagePosX, 0, 100),
      imagePosY: safeNum(bg.imagePosY, fb.background.imagePosY, 0, 100),
      imageOverlayOpacity: safeNum(bg.imageOverlayOpacity, fb.background.imageOverlayOpacity, 0, 0.85),
      texture:
        typeof bg.texture === 'string' && VALID_TEXTURES.has(bg.texture)
          ? (bg.texture as SaveTheDateTexture)
          : fb.background.texture,
    },
    decorations: {
      wreathStyle:
        typeof dec.wreathStyle === 'string' && VALID_WREATHS.has(dec.wreathStyle)
          ? (dec.wreathStyle as SaveTheDateWreathStyle)
          : fb.decorations.wreathStyle,
      wreathColor: safeColor(dec.wreathColor, fb.decorations.wreathColor),
      wreathAccentColor: safeColor(dec.wreathAccentColor, fb.decorations.wreathAccentColor),
      wreathScale: safeNum(dec.wreathScale, fb.decorations.wreathScale, 0.6, 1.4),
      wreathRotation: safeNum(dec.wreathRotation, fb.decorations.wreathRotation, -45, 45),
      wreathOpacity: safeNum(dec.wreathOpacity, fb.decorations.wreathOpacity, 0.1, 1),
      cornerStyle:
        typeof dec.cornerStyle === 'string' && VALID_CORNERS.has(dec.cornerStyle)
          ? (dec.cornerStyle as SaveTheDateCornerStyle)
          : fb.decorations.cornerStyle,
      cornerColor: safeColor(dec.cornerColor, fb.decorations.cornerColor),
      cornerAccentColor: safeColor(dec.cornerAccentColor, fb.decorations.cornerAccentColor),
      cornerScale: safeNum(dec.cornerScale, fb.decorations.cornerScale, 0.5, 1.5),
      cornerOpacity: safeNum(dec.cornerOpacity, fb.decorations.cornerOpacity, 0, 1),
      borderStyle:
        typeof dec.borderStyle === 'string' && VALID_BORDERS.has(dec.borderStyle)
          ? (dec.borderStyle as SaveTheDateDecorationsConfig['borderStyle'])
          : fb.decorations.borderStyle,
      borderColor: safeColor(dec.borderColor, fb.decorations.borderColor),
      borderInset: safeNum(dec.borderInset, fb.decorations.borderInset, 6, 40),
      customFloralImageUrl: safeStr(dec.customFloralImageUrl, fb.decorations.customFloralImageUrl, 600),
      showDivider: safeBool(dec.showDivider, fb.decorations.showDivider),
      elements: normalizeElements(dec.elements),
    },
    typography: {
      heading: normalizeTextStyle(typ.heading, fb.typography.heading),
      coupleNames: normalizeTextStyle(typ.coupleNames, fb.typography.coupleNames),
      message: normalizeTextStyle(typ.message, fb.typography.message),
      date: normalizeTextStyle(typ.date, fb.typography.date),
      venue: normalizeTextStyle(typ.venue, fb.typography.venue),
      footer: normalizeTextStyle(typ.footer, fb.typography.footer),
    },
    couple: {
      separator: safeStr(cpl.separator, fb.couple.separator, 16) || '&',
      layout: cpl.layout === 'inline' ? 'inline' : 'stacked',
      groomOffsetY: safeNum(cpl.groomOffsetY, fb.couple.groomOffsetY, -24, 24),
      brideOffsetY: safeNum(cpl.brideOffsetY, fb.couple.brideOffsetY, -24, 24),
      separatorSize: safeNum(cpl.separatorSize, fb.couple.separatorSize, 12, 64),
      separatorColor: safeColor(cpl.separatorColor, fb.couple.separatorColor),
      alignment:
        typeof cpl.alignment === 'string' && VALID_ALIGN.has(cpl.alignment)
          ? (cpl.alignment as SaveTheDateTextAlign)
          : fb.couple.alignment,
    },
    visibility: {
      showHeading: safeBool(vis.showHeading, fb.visibility.showHeading),
      showIntro: safeBool(vis.showIntro, fb.visibility.showIntro),
      showMessage: safeBool(vis.showMessage, fb.visibility.showMessage),
      showDayOfWeek: safeBool(vis.showDayOfWeek, fb.visibility.showDayOfWeek),
      showTime: safeBool(vis.showTime, fb.visibility.showTime),
      showVenue: safeBool(vis.showVenue, fb.visibility.showVenue),
      showAddress: safeBool(vis.showAddress, fb.visibility.showAddress),
      showFamilyNames: safeBool(vis.showFamilyNames, fb.visibility.showFamilyNames),
      showContactDetails: safeBool(vis.showContactDetails, fb.visibility.showContactDetails),
      showMusicToggle: safeBool(vis.showMusicToggle, fb.visibility.showMusicToggle),
    },
    labels: {
      headingText: safeStr(lbl.headingText, fb.labels.headingText, 60),
      timePrefix: safeStr(lbl.timePrefix, fb.labels.timePrefix, 30),
      venuePrefix: safeStr(lbl.venuePrefix, fb.labels.venuePrefix, 30),
      footerNote: safeStr(lbl.footerNote, fb.labels.footerNote, 120),
    },
    layout: {
      orientation:
        typeof lyt.orientation === 'string' && VALID_ORIENTATIONS.has(lyt.orientation)
          ? (lyt.orientation as SaveTheDateOrientation)
          : fb.layout.orientation,
      paddingX: safeNum(lyt.paddingX, fb.layout.paddingX, 16, 64),
      paddingY: safeNum(lyt.paddingY, fb.layout.paddingY, 18, 72),
      contentOffsetY: safeNum(lyt.contentOffsetY, fb.layout.contentOffsetY, -40, 40),
      dateLayout:
        typeof lyt.dateLayout === 'string' && VALID_DATE_LAYOUTS.has(lyt.dateLayout)
          ? (lyt.dateLayout as SaveTheDateLayoutConfig['dateLayout'])
          : fb.layout.dateLayout,
      showSafeGuides: safeBool(lyt.showSafeGuides, false),
      composition:
        typeof lyt.composition === 'string' && VALID_COMPOSITIONS.has(lyt.composition)
          ? (lyt.composition as SaveTheDateComposition)
          : fb.layout.composition ?? 'classic-center',
      accentBarColor: safeColor(lyt.accentBarColor, fb.layout.accentBarColor ?? fb.decorations.borderColor),
      cardSurfaceColor: lyt.cardSurfaceColor
        ? safeColor(lyt.cardSurfaceColor, fb.layout.cardSurfaceColor ?? '#FFFFFF')
        : fb.layout.cardSurfaceColor,
      editionLabel: lyt.editionLabel ? safeStr(lyt.editionLabel, fb.layout.editionLabel ?? '', 60) : fb.layout.editionLabel,
      sectionGap: safeNum(lyt.sectionGap, fb.layout.sectionGap ?? 10, 4, 24),
    },
    photo: normalizePhoto(obj.photo, fb.photo),
  };
}

export interface SaveTheDateFormattedDate {
  isoDate: string;
  dayOfWeek: string;
  dayOfWeekShort: string;
  dayNumber: string;
  monthLong: string;
  monthShort: string;
  year: string;
  fullDisplay: string;
}

export function formatSaveTheDateParts(
  rawDate?: string | Date | null,
): SaveTheDateFormattedDate | null {
  if (!rawDate) return null;
  let dateObj: Date;
  if (rawDate instanceof Date) {
    dateObj = rawDate;
  } else {
    const trimmed = String(rawDate).trim();
    if (!trimmed) return null;
    const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymd) {
      dateObj = new Date(Date.UTC(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 12, 0, 0));
    } else {
      dateObj = new Date(trimmed);
    }
  }
  if (Number.isNaN(dateObj.getTime())) return null;

  const dayOfWeek = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(dateObj);
  const dayOfWeekShort = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(dateObj);
  const dayNumber = new Intl.DateTimeFormat('en-US', { day: '2-digit', timeZone: 'UTC' }).format(dateObj);
  const monthLong = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(dateObj);
  const monthShort = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(dateObj);
  const year = String(dateObj.getUTCFullYear());
  const isoDate = dateObj.toISOString().slice(0, 10);

  return {
    isoDate,
    dayOfWeek,
    dayOfWeekShort,
    dayNumber,
    monthLong,
    monthShort,
    year,
    fullDisplay: `${dayOfWeek}, ${Number(dayNumber)} ${monthLong} ${year}`,
  };
}

export interface SaveTheDateMonthCalendar {
  monthLong: string;
  year: number;
  selectedDay: number;
  /** 0 = Sunday ... 6 = Saturday */
  firstWeekday: number;
  daysInMonth: number;
  cells: Array<number | null>;
}

export function buildSaveTheDateMonthCalendar(
  rawDate?: string | Date | null,
): SaveTheDateMonthCalendar {
  const parts = formatSaveTheDateParts(rawDate) || formatSaveTheDateParts('2027-02-14')!;
  const [yStr, mStr, dStr] = parts.isoDate.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const selectedDay = Number(dStr);
  const firstWeekday = new Date(Date.UTC(year, monthIdx, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return {
    monthLong: parts.monthLong,
    year,
    selectedDay,
    firstWeekday,
    daysInMonth,
    cells,
  };
}

export interface SaveTheDateFilterCriteria {
  search?: string;
  category?: string;
  style?: string;
  color?: string;
  collection?: SaveTheDateCollection | string;
  sort?: SaveTheDateSortOption;
}

export interface FilterableSaveTheDateTemplate {
  templateName: string;
  templateCategory: string;
  description?: string | null;
  tags?: string[];
  designStyle?: string;
  primaryColour?: string;
  isFeatured?: boolean;
  isPopular?: boolean;
  isTrending?: boolean;
  popularityScore?: number;
  sortOrder?: number;
  addedAt?: string;
  createdAt?: string | Date;
}

function toIsoDateString(val?: string | Date): string {
  if (!val) return '';
  return val instanceof Date ? val.toISOString() : val;
}

export function matchesSaveTheDateCollection(
  item: FilterableSaveTheDateTemplate,
  collection?: string,
): boolean {
  if (!collection || collection === 'All') return true;
  switch (collection) {
    case 'Featured Designs':
      return Boolean(item.isFeatured);
    case 'Popular Designs':
      return Boolean(item.isPopular);
    case 'Trending Designs':
      return Boolean(item.isTrending);
    case 'Recently Added': {
      const dateStr = item.addedAt || toIsoDateString(item.createdAt);
      return dateStr >= '2026-12-17';
    }
    case 'Traditional Collection':
      return item.templateCategory === 'Traditional Indian Wedding';
    case 'Modern Collection':
      return item.templateCategory === 'Modern Minimalist';
    case 'Luxury Collection':
      return item.templateCategory === 'Royal and Luxury';
    case 'Floral Collection':
      return item.templateCategory === 'Floral and Nature';
    case 'Romantic Collection':
      return item.templateCategory === 'Romantic and Couple';
    case 'Creative Collection':
      return item.templateCategory === 'Contemporary and Creative';
    default:
      return true;
  }
}

export function filterAndSortSaveTheDateTemplates<T extends FilterableSaveTheDateTemplate>(
  items: T[],
  criteria: SaveTheDateFilterCriteria = {},
): T[] {
  const q = (criteria.search || '').trim().toLowerCase();
  const cat = criteria.category && criteria.category !== 'All' ? criteria.category : '';
  const style = criteria.style && criteria.style !== 'All' ? criteria.style : '';
  const color = criteria.color && criteria.color !== 'All' ? criteria.color : '';
  const col = criteria.collection && criteria.collection !== 'All' ? criteria.collection : '';
  const sort = criteria.sort || 'featured';

  const filtered = items.filter((item) => {
    if (cat && item.templateCategory !== cat) return false;
    if (style && item.designStyle !== style) return false;
    if (color && item.primaryColour !== color) return false;
    if (col && !matchesSaveTheDateCollection(item, col)) return false;
    if (q) {
      const hay = [
        item.templateName,
        item.templateCategory,
        item.designStyle || '',
        item.primaryColour || '',
        item.description || '',
        ...(item.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'popular') {
      return (b.popularityScore ?? 0) - (a.popularityScore ?? 0) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    }
    if (sort === 'recent') {
      const aDate = a.addedAt || toIsoDateString(a.createdAt);
      const bDate = b.addedAt || toIsoDateString(b.createdAt);
      return bDate.localeCompare(aDate) || (b.sortOrder ?? 0) - (a.sortOrder ?? 0);
    }
    if (sort === 'name') {
      return a.templateName.localeCompare(b.templateName);
    }
    // featured default
    const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    if (featDiff !== 0) return featDiff;
    return (b.popularityScore ?? 0) - (a.popularityScore ?? 0) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });
}

export function suggestSaveTheDateSlug(
  groomName?: string | null,
  brideName?: string | null,
): string {
  const parts = [groomName, brideName]
    .map((p) =>
      String(p || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 20),
    )
    .filter(Boolean);
  const base = parts.length > 0 ? parts.join('-') : 'our-wedding';
  return base.replace(/-+/g, '-').slice(0, 44);
}

export function isValidSaveTheDateSlug(slug: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])?$/.test(slug);
}
