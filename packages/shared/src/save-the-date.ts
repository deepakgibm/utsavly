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
  type SaveTheDateCustomTextBlock,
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

const VALID_ORIENTATIONS = new Set<string>([
  'portrait',
  'square',
  'story',
  'social-portrait',
  'landscape',
  'custom',
]);

export interface SaveTheDateDimensionsInfo {
  canvasWidth: number;
  canvasHeight: number;
  exportWidth: number;
  exportHeight: number;
  label: string;
  isLandscape: boolean;
}

export function resolveSaveTheDateDimensions(
  layout?: Partial<SaveTheDateLayoutConfig> | null,
): SaveTheDateDimensionsInfo {
  const orientation = layout?.orientation || 'portrait';
  switch (orientation) {
    case 'story':
      return {
        canvasWidth: 396,
        canvasHeight: 704,
        exportWidth: 1080,
        exportHeight: 1920,
        label: 'Portrait / Story (1080 × 1920)',
        isLandscape: false,
      };
    case 'square':
      return {
        canvasWidth: 420,
        canvasHeight: 420,
        exportWidth: 1080,
        exportHeight: 1080,
        label: 'Square (1080 × 1080)',
        isLandscape: false,
      };
    case 'social-portrait':
      return {
        canvasWidth: 420,
        canvasHeight: 525,
        exportWidth: 1080,
        exportHeight: 1350,
        label: 'Portrait Social (1080 × 1350)',
        isLandscape: false,
      };
    case 'landscape':
      return {
        canvasWidth: 640,
        canvasHeight: 360,
        exportWidth: 1920,
        exportHeight: 1080,
        label: 'Landscape (1920 × 1080)',
        isLandscape: true,
      };
    case 'custom': {
      const ew = Math.min(2400, Math.max(600, Number(layout?.customWidth) || 1080));
      const eh = Math.min(2400, Math.max(600, Number(layout?.customHeight) || 1350));
      const isLandscape = ew > eh;
      const baseLong = isLandscape ? 620 : 420;
      const canvasWidth = isLandscape ? baseLong : Math.round((ew / Math.max(ew, eh)) * 560);
      const canvasHeight = isLandscape ? Math.round((eh / ew) * baseLong) : Math.round((eh / ew) * canvasWidth);
      return {
        canvasWidth: Math.max(300, Math.min(680, canvasWidth)),
        canvasHeight: Math.max(260, Math.min(720, canvasHeight)),
        exportWidth: ew,
        exportHeight: eh,
        label: `Custom (${ew} × ${eh})`,
        isLandscape,
      };
    }
    case 'portrait':
    default:
      return {
        canvasWidth: 420,
        canvasHeight: 588,
        exportWidth: 1080,
        exportHeight: 1512,
        label: 'Classic Portrait (5:7)',
        isLandscape: false,
      };
  }
}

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
    offsetX: safeNum(s.offsetX, fallback.offsetX ?? 0, -120, 120),
    offsetY: safeNum(s.offsetY, fallback.offsetY ?? 0, -120, 120),
    visible: safeBool(s.visible, fallback.visible ?? true),
  };
}

function normalizeCustomTexts(raw: unknown): SaveTheDateCustomTextBlock[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 12)
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const b = item as Partial<SaveTheDateCustomTextBlock>;
      return {
        id: safeStr(b.id, `txt-${idx + 1}`, 48),
        text: safeStr(b.text, 'Custom Note', 220),
        x: safeNum(b.x, 0, -46, 46),
        y: safeNum(b.y, 0, -46, 46),
        fontFamily:
          typeof b.fontFamily === 'string' && VALID_FONTS.has(b.fontFamily)
            ? (b.fontFamily as SaveTheDateFontFamily)
            : 'Cormorant Garamond',
        fontSize: safeNum(b.fontSize, 16, 8, 72),
        color: safeColor(b.color, '#4A1022'),
        fontWeight:
          typeof b.fontWeight === 'number' && VALID_WEIGHTS.has(b.fontWeight)
            ? (b.fontWeight as SaveTheDateCustomTextBlock['fontWeight'])
            : 500,
        textAlign:
          typeof b.textAlign === 'string' && VALID_ALIGN.has(b.textAlign)
            ? (b.textAlign as SaveTheDateTextAlign)
            : 'center',
        rotation: safeNum(b.rotation, 0, -180, 180),
        opacity: safeNum(b.opacity, 1, 0.1, 1),
        zIndex: safeNum(b.zIndex, 12, 1, 40),
        locked: safeBool(b.locked, false),
        visible: safeBool(b.visible, true),
      };
    });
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
        locked: safeBool(e.locked, false),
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
    secondaryImageUrl: '',
    layoutMode: 'single' as const,
    frameShape: 'arch' as const,
    scale: 100,
    posX: 50,
    posY: 40,
    grayscale: false,
    visible: false,
  };
  return {
    imageUrl: safeStr(p.imageUrl, fb.imageUrl, 600),
    secondaryImageUrl: safeStr(p.secondaryImageUrl, fb.secondaryImageUrl ?? '', 600),
    layoutMode:
      p.layoutMode === 'duo-side' || p.layoutMode === 'duo-arch' ? p.layoutMode : 'single',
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
      showCoupleNames: safeBool(vis.showCoupleNames, fb.visibility.showCoupleNames ?? true),
      showDate: safeBool(vis.showDate, fb.visibility.showDate ?? true),
      showCountdown: safeBool(vis.showCountdown, fb.visibility.showCountdown ?? false),
      showMessage: safeBool(vis.showMessage, fb.visibility.showMessage),
      showDayOfWeek: safeBool(vis.showDayOfWeek, fb.visibility.showDayOfWeek),
      showTime: safeBool(vis.showTime, fb.visibility.showTime),
      showVenue: safeBool(vis.showVenue, fb.visibility.showVenue),
      showAddress: safeBool(vis.showAddress, fb.visibility.showAddress),
      showFamilyNames: safeBool(vis.showFamilyNames, fb.visibility.showFamilyNames),
      showContactDetails: safeBool(vis.showContactDetails, fb.visibility.showContactDetails),
      showMusicToggle: safeBool(vis.showMusicToggle, fb.visibility.showMusicToggle),
      showAddToCalendar: safeBool(vis.showAddToCalendar, fb.visibility.showAddToCalendar ?? false),
      showFormalToFollow: safeBool(vis.showFormalToFollow, fb.visibility.showFormalToFollow ?? false),
    },
    labels: {
      headingText: safeStr(lbl.headingText, fb.labels.headingText, 60),
      timePrefix: safeStr(lbl.timePrefix, fb.labels.timePrefix, 30),
      venuePrefix: safeStr(lbl.venuePrefix, fb.labels.venuePrefix, 30),
      footerNote: safeStr(lbl.footerNote, fb.labels.footerNote, 120),
      formalToFollowText: safeStr(
        lbl.formalToFollowText,
        fb.labels.formalToFollowText ?? 'Formal invitation to follow',
        140,
      ),
      monogramText: safeStr(lbl.monogramText, fb.labels.monogramText ?? '', 12),
    },
    layout: {
      orientation:
        typeof lyt.orientation === 'string' && VALID_ORIENTATIONS.has(lyt.orientation)
          ? (lyt.orientation as SaveTheDateOrientation)
          : fb.layout.orientation,
      customWidth: safeNum(lyt.customWidth, fb.layout.customWidth ?? 1080, 600, 2400),
      customHeight: safeNum(lyt.customHeight, fb.layout.customHeight ?? 1350, 600, 2400),
      paddingX: safeNum(lyt.paddingX, fb.layout.paddingX, 16, 64),
      paddingY: safeNum(lyt.paddingY, fb.layout.paddingY, 18, 72),
      contentOffsetY: safeNum(lyt.contentOffsetY, fb.layout.contentOffsetY, -40, 40),
      dateLayout:
        typeof lyt.dateLayout === 'string' && VALID_DATE_LAYOUTS.has(lyt.dateLayout)
          ? (lyt.dateLayout as SaveTheDateLayoutConfig['dateLayout'])
          : fb.layout.dateLayout,
      showSafeGuides: safeBool(lyt.showSafeGuides, false),
      showQrOnExport: safeBool(lyt.showQrOnExport, fb.layout.showQrOnExport ?? false),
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
    customTexts: normalizeCustomTexts(obj.customTexts),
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
  isPremium?: boolean;
  popularityScore?: number;
  sortOrder?: number;
  addedAt?: string;
  createdAt?: string | Date;
}

function resolveDateSortKey(addedAt?: string, createdAt?: string | Date): string {
  if (addedAt) return addedAt;
  if (!createdAt) return '';
  return createdAt instanceof Date ? createdAt.toISOString() : String(createdAt);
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
      const dateStr = resolveDateSortKey(item.addedAt, item.createdAt);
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

const CATEGORY_EQUIVALENTS: Record<string, string[]> = {
  'Royal Indian Heritage': ['Royal Indian Heritage', 'Traditional Indian Wedding', 'Royal and Luxury'],
  'Traditional Wedding': ['Traditional Wedding', 'Traditional Indian Wedding'],
  'Modern Minimalist': ['Modern Minimalist'],
  'Floral and Botanical': ['Floral and Botanical', 'Floral and Nature'],
  'Luxury and Elegant': ['Luxury and Elegant', 'Royal and Luxury'],
  'Couple Photography': ['Couple Photography', 'Romantic and Couple'],
  'Illustrated Couple': ['Illustrated Couple', 'Romantic and Couple'],
  Caricature: ['Caricature', 'Contemporary and Creative'],
  'Destination Wedding': ['Destination Wedding', 'Contemporary and Creative'],
  'Vintage and Editorial': ['Vintage and Editorial', 'Modern Minimalist', 'Contemporary and Creative'],
  Contemporary: ['Contemporary', 'Contemporary and Creative'],
  'Cultural and Religious': ['Cultural and Religious', 'Traditional Indian Wedding'],
  'Neutral and Generic': ['Neutral and Generic', 'Modern Minimalist'],
  'Custom Design': ['Custom Design'],
};

function matchesSaveTheDateCategory(
  template: FilterableSaveTheDateTemplate,
  requestedCategory: string,
): boolean {
  if (!requestedCategory || requestedCategory === 'All') return true;
  if (template.templateCategory === requestedCategory) return true;
  const equivs = CATEGORY_EQUIVALENTS[requestedCategory];
  if (equivs && equivs.includes(template.templateCategory)) return true;
  return (template.tags || []).some(
    (t) => t.toLowerCase() === requestedCategory.toLowerCase(),
  );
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
    if (cat && !matchesSaveTheDateCategory(item, cat)) return false;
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
      const aDate = resolveDateSortKey(a.addedAt, a.createdAt);
      const bDate = resolveDateSortKey(b.addedAt, b.createdAt);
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

export interface SaveTheDateCalendarInput {
  title: string;
  weddingDate?: string | Date | null;
  weddingTime?: string | null;
  showTime?: boolean;
  timezone?: string | null;
  venueName?: string | null;
  venueAddress?: string | null;
  city?: string | null;
  description?: string | null;
  url?: string | null;
}

function parseClockTime(raw?: string | null): { hours: number; minutes: number } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(trimmed);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = Number(m[2] || '0');
  const ampm = (m[3] || '').toLowerCase();
  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) return null;
  if (ampm === 'pm' && hours < 12) hours += 12;
  if (ampm === 'am' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23) return null;
  return { hours, minutes };
}

function nextYmdDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export interface SaveTheDateCalendarLinks {
  isAllDay: boolean;
  googleCalendarUrl: string;
  outlookCalendarUrl: string;
  icsContent: string;
  filename: string;
}

/**
 * Generates Google Calendar, Outlook Web, and RFC-5545 ICS payloads.
 * Creates an all-day event whenever event time is absent/unconfirmed so no fake time is invented.
 */
export function buildSaveTheDateCalendarLinks(
  input: SaveTheDateCalendarInput,
): SaveTheDateCalendarLinks | null {
  const parts = formatSaveTheDateParts(input.weddingDate);
  if (!parts) return null;

  const iso = parts.isoDate;
  const compactDate = iso.replace(/-/g, '');
  const nextCompactDate = nextYmdDate(iso).replace(/-/g, '');
  const parsedTime = input.showTime !== false ? parseClockTime(input.weddingTime) : null;
  const isAllDay = !parsedTime;
  const tz = (input.timezone || '').trim() || 'Asia/Kolkata';

  const locationParts = [input.venueName, input.venueAddress, input.city]
    .map((x) => (x || '').trim())
    .filter(Boolean);
  const location = locationParts.join(', ');
  const detailsParts = [
    input.description?.trim(),
    input.url?.trim() ? `Details: ${input.url.trim()}` : null,
  ].filter(Boolean);
  const details = detailsParts.join('\n\n');

  const pad = (n: number) => String(n).padStart(2, '0');

  let gcalDates = `${compactDate}/${nextCompactDate}`;
  let outlookStart = `${iso}`;
  let outlookEnd = `${nextYmdDate(iso)}`;
  let dtStartLine = `DTSTART;VALUE=DATE:${compactDate}`;
  let dtEndLine = `DTEND;VALUE=DATE:${nextCompactDate}`;

  if (parsedTime) {
    const startH = pad(parsedTime.hours);
    const startM = pad(parsedTime.minutes);
    const endHourTotal = (parsedTime.hours * 60 + parsedTime.minutes + 180) % (24 * 60);
    const endH = pad(Math.floor(endHourTotal / 60));
    const endM = pad(endHourTotal % 60);
    const endIso =
      parsedTime.hours * 60 + parsedTime.minutes + 180 >= 24 * 60 ? nextYmdDate(iso) : iso;
    const endCompact = endIso.replace(/-/g, '');

    gcalDates = `${compactDate}T${startH}${startM}00/${endCompact}T${endH}${endM}00`;
    outlookStart = `${iso}T${startH}:${startM}:00`;
    outlookEnd = `${endIso}T${endH}:${endM}:00`;
    dtStartLine = `DTSTART;TZID=${tz}:${compactDate}T${startH}${startM}00`;
    dtEndLine = `DTEND;TZID=${tz}:${endCompact}T${endH}${endM}00`;
  }

  const gParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title || 'Save the Date',
    dates: gcalDates,
    ...(details ? { details } : {}),
    ...(location ? { location } : {}),
    ...(tz ? { ctz: tz } : {}),
  });

  const oParams = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: input.title || 'Save the Date',
    startdt: outlookStart,
    enddt: outlookEnd,
    allday: isAllDay ? 'true' : 'false',
    ...(details ? { body: details } : {}),
    ...(location ? { location } : {}),
  });

  const uid = `${compactDate}-${(input.title || 'std').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}@hamarautsav.com`;
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hamara Utsav//Save the Date//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(input.title || 'Save the Date')}`,
    ...(location ? [`LOCATION:${escapeIcsText(location)}`] : []),
    ...(details ? [`DESCRIPTION:${escapeIcsText(details)}`] : []),
    ...(input.url ? [`URL:${input.url.trim()}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const fileSafe = (input.title || 'save-the-date')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return {
    isAllDay,
    googleCalendarUrl: `https://calendar.google.com/calendar/render?${gParams.toString()}`,
    outlookCalendarUrl: `https://outlook.live.com/calendar/0/deeplink/compose?${oParams.toString()}`,
    icsContent: `${icsLines.join('\r\n')}\r\n`,
    filename: `${fileSafe || 'save-the-date'}.ics`,
  };
}
