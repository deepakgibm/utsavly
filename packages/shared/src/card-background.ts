export type CardBackgroundMode = 'default' | 'solid' | 'gradient' | 'image' | 'pattern';
export type CardImageScaling = 'cover' | 'contain' | 'original';
export type CardImageRepeat = 'no-repeat' | 'repeat';
export type CardGradientKind = 'linear' | 'radial';
export type CardPatternId =
  | 'none'
  | 'indian-motifs'
  | 'subtle-floral'
  | 'mandala'
  | 'paisley'
  | 'marble'
  | 'silk'
  | 'handmade-paper'
  | 'gold-foil';

export interface CardBackgroundImageConfig {
  url: string;
  scaling: CardImageScaling;
  posX: number;
  posY: number;
  zoom: number;
  opacity: number;
  blur: number;
  repeat: CardImageRepeat;
}

export interface CardBackgroundGradientConfig {
  kind: CardGradientKind;
  stops: 2 | 3;
  direction: string;
  color1: string;
  color2: string;
  color3: string;
}

export interface CardBackgroundPatternConfig {
  id: CardPatternId;
  baseColor: string;
  accentColor: string;
  opacity: number;
}

export interface CardBackgroundOverlayConfig {
  enabled: boolean;
  color: string;
  opacity: number;
}

export interface CardBackgroundConfig {
  mode: CardBackgroundMode;
  presetId?: string | null;
  solidColor: string;
  gradient: CardBackgroundGradientConfig;
  image: CardBackgroundImageConfig;
  pattern: CardBackgroundPatternConfig;
  overlay: CardBackgroundOverlayConfig;
}

export interface CardColorPalettePreset {
  id: string;
  name: string;
  hex: string;
  suggestedTextColor: string;
}

export const CARD_BACKGROUND_SOLID_PALETTES: CardColorPalettePreset[] = [
  { id: 'royal-ivory', name: 'Royal Ivory', hex: '#FAF5EE', suggestedTextColor: '#24181B' },
  { id: 'cream-gold', name: 'Cream & Gold', hex: '#F6EBD8', suggestedTextColor: '#2B2218' },
  { id: 'emerald-green', name: 'Emerald Green', hex: '#0B5D4B', suggestedTextColor: '#FFFDF8' },
  { id: 'royal-maroon', name: 'Royal Maroon', hex: '#5C1124', suggestedTextColor: '#FFFDF8' },
  { id: 'pastel-pink', name: 'Pastel Pink', hex: '#F9E6E8', suggestedTextColor: '#3B1E24' },
  { id: 'champagne-beige', name: 'Champagne Beige', hex: '#EFE4D2', suggestedTextColor: '#29221C' },
  { id: 'traditional-saffron', name: 'Traditional Saffron', hex: '#F3D8BA', suggestedTextColor: '#4B2816' },
  { id: 'peacock-blue', name: 'Peacock Blue', hex: '#0F4C5C', suggestedTextColor: '#FFFDF8' },
  { id: 'pure-white', name: 'Pure White', hex: '#FFFFFF', suggestedTextColor: '#1E1B18' },
];

export interface CardGradientPreset {
  id: string;
  name: string;
  gradient: CardBackgroundGradientConfig;
  suggestedTextColor: string;
}

export const CARD_BACKGROUND_GRADIENT_PRESETS: CardGradientPreset[] = [
  {
    id: 'royal-saffron-silk',
    name: 'Saffron & Ivory Silk',
    gradient: {
      kind: 'linear',
      stops: 3,
      direction: '145deg',
      color1: '#FFF9F0',
      color2: '#F5DFC2',
      color3: '#EBC49A',
    },
    suggestedTextColor: '#3A1F14',
  },
  {
    id: 'velvet-maroon-rose',
    name: 'Royal Maroon Velvet',
    gradient: {
      kind: 'linear',
      stops: 3,
      direction: '150deg',
      color1: '#4A0D1D',
      color2: '#6D162C',
      color3: '#8A233A',
    },
    suggestedTextColor: '#FFFDF8',
  },
  {
    id: 'emerald-regal-aura',
    name: 'Emerald Regal Aura',
    gradient: {
      kind: 'radial',
      stops: 2,
      direction: 'circle at center',
      color1: '#12735D',
      color2: '#063B2F',
      color3: '#063B2F',
    },
    suggestedTextColor: '#FFFDF8',
  },
  {
    id: 'champagne-blush',
    name: 'Champagne Blush',
    gradient: {
      kind: 'linear',
      stops: 2,
      direction: '135deg',
      color1: '#FDF6F0',
      color2: '#F2DCE0',
      color3: '#EBD1D7',
    },
    suggestedTextColor: '#3B1E24',
  },
  {
    id: 'peacock-dusk',
    name: 'Peacock Dusk',
    gradient: {
      kind: 'linear',
      stops: 2,
      direction: '160deg',
      color1: '#0D3B4C',
      color2: '#165E70',
      color3: '#1D7485',
    },
    suggestedTextColor: '#FFFDF8',
  },
];

export interface CardPatternOption {
  id: Exclude<CardPatternId, 'none'>;
  name: string;
  description: string;
  defaultBase: string;
  defaultAccent: string;
}

export const CARD_BACKGROUND_PATTERNS: CardPatternOption[] = [
  {
    id: 'indian-motifs',
    name: 'Traditional Indian Motifs',
    description: 'Delicate arched jaali & auspicious kalash geometry',
    defaultBase: '#FAF5EE',
    defaultAccent: '#C69749',
  },
  {
    id: 'subtle-floral',
    name: 'Subtle Floral',
    description: 'Botanical lotus & vine tracery',
    defaultBase: '#FDF7F4',
    defaultAccent: '#C88D88',
  },
  {
    id: 'mandala',
    name: 'Mandala',
    description: 'Sacred concentric lotus mandala rings',
    defaultBase: '#FAF3E7',
    defaultAccent: '#B58A42',
  },
  {
    id: 'paisley',
    name: 'Paisley',
    description: 'Classic bridal ambi & paisley filigree',
    defaultBase: '#F7EFE2',
    defaultAccent: '#A97C3A',
  },
  {
    id: 'marble',
    name: 'Marble Texture',
    description: 'Warm Makrana marble veining',
    defaultBase: '#FCFBF8',
    defaultAccent: '#C8B9A6',
  },
  {
    id: 'silk',
    name: 'Silk Texture',
    description: 'Fine Banarasi silk weave sheen',
    defaultBase: '#F6EBD8',
    defaultAccent: '#B89049',
  },
  {
    id: 'handmade-paper',
    name: 'Handmade Paper',
    description: 'Artisanal cotton-rag stationery grain',
    defaultBase: '#F9F4EA',
    defaultAccent: '#A6957E',
  },
  {
    id: 'gold-foil',
    name: 'Subtle Gold Foil',
    description: 'Luminous antique gold shimmer flecks',
    defaultBase: '#FBF5E8',
    defaultAccent: '#C59A45',
  },
];

export interface CardBackgroundPresetItem {
  id: string;
  name: string;
  subtitle: string;
  colors: string[];
  config: CardBackgroundConfig;
}

export function getDefaultCardBackgroundConfig(): CardBackgroundConfig {
  return {
    mode: 'default',
    presetId: null,
    solidColor: '#FAF5EE',
    gradient: {
      kind: 'linear',
      stops: 2,
      direction: '145deg',
      color1: '#FFF9F0',
      color2: '#EFE2CB',
      color3: '#DFC498',
    },
    image: {
      url: '',
      scaling: 'cover',
      posX: 50,
      posY: 50,
      zoom: 1,
      opacity: 100,
      blur: 0,
      repeat: 'no-repeat',
    },
    pattern: {
      id: 'none',
      baseColor: '#FAF5EE',
      accentColor: '#C69749',
      opacity: 24,
    },
    overlay: {
      enabled: false,
      color: '#FFFFFF',
      opacity: 25,
    },
  };
}

export const CARD_BACKGROUND_PRESETS: CardBackgroundPresetItem[] = [
  {
    id: 'preset-royal-ivory-mandala',
    name: 'Royal Ivory Mandala',
    subtitle: 'Ivory & Antique Gold',
    colors: ['#FAF5EE', '#C69749'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'pattern',
      presetId: 'preset-royal-ivory-mandala',
      pattern: { id: 'mandala', baseColor: '#FAF5EE', accentColor: '#C69749', opacity: 26 },
    },
  },
  {
    id: 'preset-cream-gold-silk',
    name: 'Cream & Gold Silk',
    subtitle: 'Banarasi Silk Weave',
    colors: ['#F6EBD8', '#B89049'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'pattern',
      presetId: 'preset-cream-gold-silk',
      pattern: { id: 'silk', baseColor: '#F6EBD8', accentColor: '#B89049', opacity: 30 },
    },
  },
  {
    id: 'preset-royal-maroon-velvet',
    name: 'Royal Maroon Velvet',
    subtitle: 'Maroon & Gold Foil',
    colors: ['#5C1124', '#8A233A', '#C69749'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'gradient',
      presetId: 'preset-royal-maroon-velvet',
      gradient: CARD_BACKGROUND_GRADIENT_PRESETS[1].gradient,
    },
  },
  {
    id: 'preset-emerald-regal',
    name: 'Emerald Sanctuary',
    subtitle: 'Deep Emerald Radial',
    colors: ['#0B5D4B', '#063B2F'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'gradient',
      presetId: 'preset-emerald-regal',
      gradient: CARD_BACKGROUND_GRADIENT_PRESETS[2].gradient,
    },
  },
  {
    id: 'preset-saffron-sandstone',
    name: 'Ayodhya Saffron Glow',
    subtitle: 'Warm Saffron & Ivory',
    colors: ['#FFF9F0', '#F5DFC2', '#D97732'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'gradient',
      presetId: 'preset-saffron-sandstone',
      gradient: CARD_BACKGROUND_GRADIENT_PRESETS[0].gradient,
    },
  },
  {
    id: 'preset-pastel-floral',
    name: 'Pastel Rose Floral',
    subtitle: 'Blush Pink & Botanical',
    colors: ['#F9E6E8', '#C88D88'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'pattern',
      presetId: 'preset-pastel-floral',
      pattern: { id: 'subtle-floral', baseColor: '#F9E6E8', accentColor: '#C88D88', opacity: 28 },
    },
  },
  {
    id: 'preset-peacock-paisley',
    name: 'Peacock Paisley',
    subtitle: 'Peacock Blue & Gold',
    colors: ['#0F4C5C', '#D4AF37'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'pattern',
      presetId: 'preset-peacock-paisley',
      pattern: { id: 'paisley', baseColor: '#0F4C5C', accentColor: '#D4AF37', opacity: 22 },
    },
  },
  {
    id: 'preset-makrana-marble',
    name: 'Makrana Marble',
    subtitle: 'Pure Marble & Gold Foil',
    colors: ['#FCFBF8', '#C59A45'],
    config: {
      ...getDefaultCardBackgroundConfig(),
      mode: 'pattern',
      presetId: 'preset-makrana-marble',
      pattern: { id: 'marble', baseColor: '#FCFBF8', accentColor: '#B8A894', opacity: 35 },
    },
  },
];

export function isValidHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test((val || '').trim());
}

export function hexToRgbString(hex: string): string {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

export function rgbStringToHex(input: string): string | null {
  const match = (input || '')
    .trim()
    .match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (!match) return null;
  const nums = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
  return (
    '#' +
    nums
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function getRelativeLuminance(hex: string): number | null {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeHexContrastRatio(hexA: string, hexB: string): number | null {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  if (l1 === null || l2 === null) return null;
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

export interface CardReadabilityReport {
  isDarkBackground: boolean;
  contrastRatio: number | null;
  lowContrastWarning: boolean;
  suggestedTextColor: string;
  message: string | null;
}

function blendHexColors(bgHex: string, overlayHex: string, opacityFraction: number): string {
  const cleanBg = bgHex.replace('#', '');
  const cleanOv = overlayHex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleanBg) || !/^[0-9a-fA-F]{6}$/.test(cleanOv)) return bgHex;
  const a = Math.min(1, Math.max(0, opacityFraction));
  const channels = [0, 2, 4].map((i) => {
    const bgC = parseInt(cleanBg.slice(i, i + 2), 16);
    const ovC = parseInt(cleanOv.slice(i, i + 2), 16);
    return Math.round(bgC * (1 - a) + ovC * a)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

export function evaluateCardBackgroundReadability(
  cfg: CardBackgroundConfig,
  currentTextColor: string,
  fallbackBgHex = '#FAF5EE',
): CardReadabilityReport {
  let effectiveBg = fallbackBgHex;
  if (cfg.mode === 'solid' && isValidHexColor(cfg.solidColor)) {
    effectiveBg = cfg.solidColor;
  } else if (cfg.mode === 'gradient' && isValidHexColor(cfg.gradient.color1)) {
    effectiveBg = cfg.gradient.color1;
  } else if (cfg.mode === 'pattern' && isValidHexColor(cfg.pattern.baseColor)) {
    effectiveBg = cfg.pattern.baseColor;
  }

  if (cfg.overlay.enabled && isValidHexColor(cfg.overlay.color)) {
    effectiveBg = blendHexColors(effectiveBg, cfg.overlay.color, cfg.overlay.opacity / 100);
  }

  const lum = getRelativeLuminance(effectiveBg);
  const isDarkBackground = lum !== null ? lum < 0.35 : false;
  const suggestedTextColor = isDarkBackground ? '#FFFDF8' : '#24181B';
  const contrastRatio = computeHexContrastRatio(effectiveBg, currentTextColor);

  if (cfg.mode === 'image' && cfg.image.url.trim() && !cfg.overlay.enabled) {
    return {
      isDarkBackground,
      contrastRatio,
      lowContrastWarning: true,
      suggestedTextColor,
      message:
        'Custom background photo active without a contrast overlay. Consider adding a subtle overlay if card text feels hard to read.',
    };
  }

  if (contrastRatio !== null && contrastRatio < 4.5) {
    return {
      isDarkBackground,
      contrastRatio,
      lowContrastWarning: true,
      suggestedTextColor,
      message: isDarkBackground
        ? `Low text contrast (${contrastRatio}:1) on a dark background. We suggest light text (${suggestedTextColor}) or a lighter overlay.`
        : `Low text contrast (${contrastRatio}:1) on a light background. We suggest dark text (${suggestedTextColor}) or a contrast overlay.`,
    };
  }

  return {
    isDarkBackground,
    contrastRatio,
    lowContrastWarning: false,
    suggestedTextColor,
    message: null,
  };
}

function clamp(v: unknown, min: number, max: number, fb: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fb;
  return Math.min(max, Math.max(min, v));
}

function hexOrFallback(v: unknown, fb: string): string {
  if (typeof v === 'string' && isValidHexColor(v)) return v.trim().toUpperCase();
  return fb;
}

const VALID_PATTERNS = new Set<CardPatternId>([
  'none',
  'indian-motifs',
  'subtle-floral',
  'mandala',
  'paisley',
  'marble',
  'silk',
  'handmade-paper',
  'gold-foil',
]);

export function normalizeCardBackgroundConfig(
  raw?: Partial<CardBackgroundConfig> | Record<string, unknown> | null,
): CardBackgroundConfig {
  const def = getDefaultCardBackgroundConfig();
  if (!raw || typeof raw !== 'object') return def;
  const o = raw as Record<string, unknown>;

  const mode: CardBackgroundMode =
    o.mode === 'solid' ||
    o.mode === 'gradient' ||
    o.mode === 'image' ||
    o.mode === 'pattern' ||
    o.mode === 'default'
      ? o.mode
      : def.mode;

  const rawGrad = (o.gradient && typeof o.gradient === 'object' ? o.gradient : {}) as Record<string, unknown>;
  const rawImg = (o.image && typeof o.image === 'object' ? o.image : {}) as Record<string, unknown>;
  const rawPat = (o.pattern && typeof o.pattern === 'object' ? o.pattern : {}) as Record<string, unknown>;
  const rawOv = (o.overlay && typeof o.overlay === 'object' ? o.overlay : {}) as Record<string, unknown>;

  const patId =
    typeof rawPat.id === 'string' && VALID_PATTERNS.has(rawPat.id as CardPatternId)
      ? (rawPat.id as CardPatternId)
      : def.pattern.id;

  return {
    mode,
    presetId: typeof o.presetId === 'string' ? o.presetId.slice(0, 80) : null,
    solidColor: hexOrFallback(o.solidColor, def.solidColor),
    gradient: {
      kind: rawGrad.kind === 'radial' ? 'radial' : 'linear',
      stops: rawGrad.stops === 3 ? 3 : 2,
      direction:
        typeof rawGrad.direction === 'string' && rawGrad.direction.trim()
          ? rawGrad.direction.slice(0, 40)
          : def.gradient.direction,
      color1: hexOrFallback(rawGrad.color1, def.gradient.color1),
      color2: hexOrFallback(rawGrad.color2, def.gradient.color2),
      color3: hexOrFallback(rawGrad.color3, def.gradient.color3),
    },
    image: {
      url: typeof rawImg.url === 'string' ? rawImg.url.slice(0, 500) : def.image.url,
      scaling:
        rawImg.scaling === 'contain' || rawImg.scaling === 'original' || rawImg.scaling === 'cover'
          ? rawImg.scaling
          : def.image.scaling,
      posX: clamp(rawImg.posX, 0, 100, def.image.posX),
      posY: clamp(rawImg.posY, 0, 100, def.image.posY),
      zoom: clamp(rawImg.zoom, 0.5, 3, def.image.zoom),
      opacity: clamp(rawImg.opacity, 5, 100, def.image.opacity),
      blur: clamp(rawImg.blur, 0, 20, def.image.blur),
      repeat: rawImg.repeat === 'repeat' ? 'repeat' : 'no-repeat',
    },
    pattern: {
      id: patId,
      baseColor: hexOrFallback(rawPat.baseColor, def.pattern.baseColor),
      accentColor: hexOrFallback(rawPat.accentColor, def.pattern.accentColor),
      opacity: clamp(rawPat.opacity, 5, 80, def.pattern.opacity),
    },
    overlay: {
      enabled: typeof rawOv.enabled === 'boolean' ? rawOv.enabled : def.overlay.enabled,
      color: hexOrFallback(rawOv.color, def.overlay.color),
      opacity: clamp(rawOv.opacity, 0, 85, def.overlay.opacity),
    },
  };
}
