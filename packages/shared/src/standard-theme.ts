export const STANDARD_THEME_SLUG = 'emerald-ivory';
export const STANDARD_THEME_NAME = 'Emerald & Ivory';
export const STANDARD_THEME_SUBTITLE = 'Signature Marble & Gold';

export type SacredCrestType = 'om' | 'ganesha' | 'mandala' | 'rings' | 'mono';

export const STANDARD_EMERALD_IVORY_PALETTE = {
  primary: '#084c3e',
  primaryDark: '#042c24',
  primaryLight: '#137962',
  secondary: '#042c24',
  accent: '#b8892f',
  background: '#fbf7ee',
  surface: '#fffdf8',
  ivory: '#fbf7ee',
  rose: '#d8a7a0',
  goldHighlight: '#f4da93',
  text: '#262521',
  mutedText: '#5f5b51',
} as const;

export const STANDARD_EMERALD_IVORY_FONTS = {
  heading: 'Cormorant Garamond',
  display: 'Cinzel',
  body: 'Plus Jakarta Sans',
} as const;

export function getStandardThemePalette(): Record<string, string> {
  return {
    background: STANDARD_EMERALD_IVORY_PALETTE.background,
    surface: STANDARD_EMERALD_IVORY_PALETTE.surface,
    primary: STANDARD_EMERALD_IVORY_PALETTE.primary,
    secondary: STANDARD_EMERALD_IVORY_PALETTE.secondary,
    accent: STANDARD_EMERALD_IVORY_PALETTE.accent,
    text: STANDARD_EMERALD_IVORY_PALETTE.text,
  };
}

export function getStandardThemeFonts(): Record<string, string> {
  return {
    heading: STANDARD_EMERALD_IVORY_FONTS.heading,
    display: STANDARD_EMERALD_IVORY_FONTS.display,
    body: STANDARD_EMERALD_IVORY_FONTS.body,
  };
}
