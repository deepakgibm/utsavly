export type SaveTheDateStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type SaveTheDateTemplateSlug =
  | 'floral-romance'
  | 'royal-indian-wedding'
  | 'minimalist-elegance'
  | 'pastel-garden'
  | 'royal-mughal'
  | 'modern-luxury'
  | 'traditional-indian'
  | 'destination-wedding';

export type SaveTheDateWreathStyle =
  | 'floral-wreath'
  | 'royal-arch'
  | 'minimal-frame'
  | 'botanical-oval'
  | 'mughal-arch'
  | 'art-deco-frame'
  | 'marigold-toran'
  | 'destination-arch'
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
  | 'pure-white';

export type SaveTheDateFontFamily =
  | 'Great Vibes'
  | 'Alex Brush'
  | 'Allura'
  | 'Pinyon Script'
  | 'Cormorant Garamond'
  | 'Playfair Display'
  | 'Cinzel'
  | 'DM Serif Display'
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'Montserrat';

export type SaveTheDateTextAlign = 'left' | 'center' | 'right';
export type SaveTheDateOrientation = 'portrait' | 'square' | 'story';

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
    | 'custom-image';
  label: string;
  imageUrl?: string;
  /** Percentage X coordinate from center (-50 to 50) */
  x: number;
  /** Percentage Y coordinate from center (-50 to 50) */
  y: number;
  /** Scale multiplier (0.25 to 2.5) */
  scale: number;
  /** Rotation in degrees (-180 to 180) */
  rotation: number;
  opacity: number;
  color: string;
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
  texture: 'none' | 'paper' | 'linen' | 'shimmer' | 'petals';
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
  showMessage: boolean;
  showDayOfWeek: boolean;
  showTime: boolean;
  showVenue: boolean;
  showAddress: boolean;
  showFamilyNames: boolean;
  showContactDetails: boolean;
  showMusicToggle: boolean;
}

export interface SaveTheDateContentLabels {
  headingText: string;
  timePrefix: string;
  venuePrefix: string;
  footerNote: string;
}

export interface SaveTheDateLayoutConfig {
  orientation: SaveTheDateOrientation;
  paddingX: number;
  paddingY: number;
  contentOffsetY: number;
  dateLayout: 'editorial-bar' | 'stacked-hero' | 'split-columns' | 'pill-badge';
  showSafeGuides?: boolean;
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
}

export interface SaveTheDateTemplateDefinition {
  id: string;
  slug: SaveTheDateTemplateSlug;
  templateName: string;
  templateCategory: string;
  description: string;
  tags: string[];
  accentSwatch: string;
  backgroundSwatch: string;
  sortOrder: number;
  sampleData: {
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
  };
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
];

export const SAVE_THE_DATE_FONT_OPTIONS: Array<{
  value: SaveTheDateFontFamily;
  label: string;
  category: 'Script' | 'Serif' | 'Sans';
}> = [
  { value: 'Great Vibes', label: 'Great Vibes', category: 'Script' },
  { value: 'Alex Brush', label: 'Alex Brush', category: 'Script' },
  { value: 'Allura', label: 'Allura', category: 'Script' },
  { value: 'Pinyon Script', label: 'Pinyon Script', category: 'Script' },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond', category: 'Serif' },
  { value: 'Playfair Display', label: 'Playfair Display', category: 'Serif' },
  { value: 'Cinzel', label: 'Cinzel', category: 'Serif' },
  { value: 'DM Serif Display', label: 'DM Serif Display', category: 'Serif' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', category: 'Sans' },
  { value: 'Montserrat', label: 'Montserrat', category: 'Sans' },
  { value: 'Inter', label: 'Inter', category: 'Sans' },
];

export const SAVE_THE_DATE_TEMPLATES: SaveTheDateTemplateDefinition[] = [
  {
    id: 'std-tpl-floral-romance',
    slug: 'floral-romance',
    templateName: 'Floral Romance',
    templateCategory: 'Floral & Romantic',
    description:
      'Soft blush watercolor canvas with a delicate rose-and-peony wreath cradling the couple names in warm sepia gold typography.',
    tags: ['Floral', 'Watercolor', 'Romantic', 'Pastel'],
    accentSwatch: '#C68A7B',
    backgroundSwatch: '#FCF3F2',
    sortOrder: 1,
    sampleData: {
      groomName: 'Aarav',
      brideName: 'Meera',
      introMessage: 'Together with their families',
      weddingDate: '2027-02-14',
      weddingTime: '6:30 PM onwards',
      venueName: 'The Rosewater Pavilion',
      venueAddress: 'Civil Lines Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      message: 'Please save the date as we begin our forever together.',
      familyNames: 'With love, Sharma & Kapoor Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#FCF3F2',
        gradientTo: '#F5E1E1',
        gradientAngle: 165,
        presetId: 'blush-silk',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.15,
        texture: 'paper',
      },
      decorations: {
        wreathStyle: 'floral-wreath',
        wreathColor: '#C98A82',
        wreathAccentColor: '#7A9678',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.92,
        cornerStyle: 'rose-corners',
        cornerColor: '#D49A93',
        cornerAccentColor: '#869F83',
        cornerScale: 1,
        cornerOpacity: 0.85,
        borderStyle: 'single',
        borderColor: '#D9B8B0',
        borderInset: 18,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Cinzel',
          fontSize: 12,
          color: '#9A6B52',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.34,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Great Vibes',
          fontSize: 54,
          color: '#6C3D35',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: 0.01,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#735048',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 38,
          color: '#6C3D35',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: 0.08,
        },
        venue: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 12,
          color: '#6B524C',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.55,
          letterSpacing: 0.08,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13,
          color: '#8D665C',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.06,
          italic: true,
        },
      },
      couple: {
        separator: '&',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 28,
        separatorColor: '#B8836B',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'At',
        venuePrefix: '',
        footerNote: 'Formal invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 34,
        paddingY: 40,
        contentOffsetY: 0,
        dateLayout: 'editorial-bar',
      },
    },
  },
  {
    id: 'std-tpl-royal-indian',
    slug: 'royal-indian-wedding',
    templateName: 'Royal Indian Wedding',
    templateCategory: 'Royal & Heritage',
    description:
      'Regal deep maroon velvet framed in antique gold paisley arches, lotus motifs, and timeless heirloom serif lettering.',
    tags: ['Royal', 'Maroon', 'Gold', 'Traditional'],
    accentSwatch: '#D4AF5A',
    backgroundSwatch: '#4F1122',
    sortOrder: 2,
    sampleData: {
      groomName: 'Vikramaditya',
      brideName: 'Ananya',
      introMessage: 'With the blessings of our elders',
      weddingDate: '2027-01-29',
      weddingTime: '7:00 PM Muhurat',
      venueName: 'Rambagh Palace Lawns',
      venueAddress: 'Bhawani Singh Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      message: 'Join us as two families unite in sacred celebration.',
      familyNames: 'Rathore & Deshmukh Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#521223',
        gradientTo: '#2B0812',
        gradientAngle: 160,
        presetId: 'royal-maroon',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.2,
        texture: 'shimmer',
      },
      decorations: {
        wreathStyle: 'royal-arch',
        wreathColor: '#DFB968',
        wreathAccentColor: '#9E6E2B',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.94,
        cornerStyle: 'paisley-gold',
        cornerColor: '#D9B15E',
        cornerAccentColor: '#A17430',
        cornerScale: 1,
        cornerOpacity: 0.9,
        borderStyle: 'ornate',
        borderColor: '#D4AF5A',
        borderInset: 16,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Cinzel',
          fontSize: 12,
          color: '#E5C67E',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.36,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Playfair Display',
          fontSize: 38,
          color: '#FBF0D6',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.16,
          letterSpacing: 0.03,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#EADBB9',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.03,
          italic: true,
        },
        date: {
          fontFamily: 'Cinzel',
          fontSize: 34,
          color: '#F3D792',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.12,
          letterSpacing: 0.14,
        },
        venue: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 11.5,
          color: '#EFE2C5',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.6,
          letterSpacing: 0.12,
          uppercase: true,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13.5,
          color: '#DFC485',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.06,
          italic: true,
        },
      },
      couple: {
        separator: '&',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 28,
        separatorColor: '#DFB968',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'Muhurat',
        venuePrefix: '',
        footerNote: 'Formal invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 34,
        paddingY: 40,
        contentOffsetY: 0,
        dateLayout: 'stacked-hero',
      },
    },
  },
  {
    id: 'std-tpl-minimalist-elegance',
    slug: 'minimalist-elegance',
    templateName: 'Minimalist Elegance',
    templateCategory: 'Minimal & Editorial',
    description:
      'Gallery-inspired warm ivory layout featuring crisp hairline borders, generous breathing room, and refined editorial serif typography.',
    tags: ['Minimal', 'Ivory', 'Editorial', 'Classic'],
    accentSwatch: '#3A322D',
    backgroundSwatch: '#FCF9F3',
    sortOrder: 3,
    sampleData: {
      groomName: 'Kabir',
      brideName: 'Tara',
      introMessage: 'We are getting married',
      weddingDate: '2027-03-06',
      weddingTime: '5:00 PM',
      venueName: 'Sujan Rajmahal Courtyard',
      venueAddress: 'Sardar Patel Marg',
      city: 'Jaipur',
      state: 'Rajasthan',
      message: 'Mark your calendar for an intimate evening celebration.',
      familyNames: 'Malhotra & Oberoi Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'solid',
        color: '#FCF9F3',
        gradientTo: '#F4EFE5',
        gradientAngle: 180,
        presetId: 'ivory-linen',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.08,
        texture: 'linen',
      },
      decorations: {
        wreathStyle: 'minimal-frame',
        wreathColor: '#9E9082',
        wreathAccentColor: '#3A322D',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.72,
        cornerStyle: 'hairline-ticks',
        cornerColor: '#B8AB9C',
        cornerAccentColor: '#3A322D',
        cornerScale: 1,
        cornerOpacity: 0.7,
        borderStyle: 'single',
        borderColor: '#D6CCBF',
        borderInset: 22,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Montserrat',
          fontSize: 10.5,
          color: '#766A60',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.42,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'DM Serif Display',
          fontSize: 44,
          color: '#2B241F',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.08,
          letterSpacing: 0.01,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#5B5149',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.55,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'DM Serif Display',
          fontSize: 40,
          color: '#2B241F',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: 0.06,
        },
        venue: {
          fontFamily: 'Montserrat',
          fontSize: 10.5,
          color: '#5B5149',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.7,
          letterSpacing: 0.16,
          uppercase: true,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13,
          color: '#7F7368',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.08,
          italic: true,
        },
      },
      couple: {
        separator: 'and',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 18,
        separatorColor: '#8B7E70',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: '',
        venuePrefix: '',
        footerNote: 'Invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 40,
        paddingY: 44,
        contentOffsetY: 0,
        dateLayout: 'split-columns',
      },
    },
  },
  {
    id: 'std-tpl-pastel-garden',
    slug: 'pastel-garden',
    templateName: 'Pastel Garden',
    templateCategory: 'Botanical & Garden',
    description:
      'Airy sage, lavender, and blush botanical canvas adorned with eucalyptus sprigs and wildflower corner bouquets.',
    tags: ['Botanical', 'Sage', 'Lavender', 'Daytime'],
    accentSwatch: '#7F9981',
    backgroundSwatch: '#F2F6F1',
    sortOrder: 4,
    sampleData: {
      groomName: 'Rohan',
      brideName: 'Diya',
      introMessage: 'Joyfully invite you to celebrate',
      weddingDate: '2027-04-11',
      weddingTime: '11:00 AM',
      venueName: 'The Conservatory Gardens',
      venueAddress: 'Mehrauli Heritage Park',
      city: 'New Delhi',
      state: 'Delhi',
      message: 'A sunlit celebration of love amidst blooming gardens.',
      familyNames: 'Verma & Nair Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#F2F6F1',
        gradientTo: '#EDE6F2',
        gradientAngle: 150,
        presetId: 'sage-mist',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.12,
        texture: 'paper',
      },
      decorations: {
        wreathStyle: 'botanical-oval',
        wreathColor: '#6E8C72',
        wreathAccentColor: '#B594C0',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.92,
        cornerStyle: 'eucalyptus-sprigs',
        cornerColor: '#7A997E',
        cornerAccentColor: '#C59EB0',
        cornerScale: 1,
        cornerOpacity: 0.88,
        borderStyle: 'double',
        borderColor: '#C2D0C0',
        borderInset: 18,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 11,
          color: '#5B745F',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.34,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Alex Brush',
          fontSize: 56,
          color: '#3A4F3E',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: 0.01,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#5A6163',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 38,
          color: '#3A4F3E',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: 0.08,
        },
        venue: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 11.5,
          color: '#546457',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.55,
          letterSpacing: 0.08,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13,
          color: '#7A6B88',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.06,
          italic: true,
        },
      },
      couple: {
        separator: '&',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 28,
        separatorColor: '#9E82AD',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'At',
        venuePrefix: '',
        footerNote: 'Formal invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 34,
        paddingY: 40,
        contentOffsetY: 0,
        dateLayout: 'editorial-bar',
      },
    },
  },
  {
    id: 'std-tpl-royal-mughal',
    slug: 'royal-mughal',
    templateName: 'Royal Mughal',
    templateCategory: 'Royal & Heritage',
    description:
      'Emerald green palace palette elevated with a cusped Mughal arch, antique gold filigree corners, and jewel-toned serenity.',
    tags: ['Mughal', 'Emerald', 'Gold', 'Arch'],
    accentSwatch: '#D5B263',
    backgroundSwatch: '#0F3D2E',
    sortOrder: 5,
    sampleData: {
      groomName: 'Arjun',
      brideName: 'Zoya',
      introMessage: 'In the grace of timeless tradition',
      weddingDate: '2027-02-20',
      weddingTime: '6:30 PM',
      venueName: 'Taj Lake Palace Terrace',
      venueAddress: 'Pichola Lakefront',
      city: 'Udaipur',
      state: 'Rajasthan',
      message: 'Reserve this evening to witness our royal union.',
      familyNames: 'Sengupta & Siddiqui Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#0F3D2E',
        gradientTo: '#072219',
        gradientAngle: 165,
        presetId: 'emerald-velvet',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.18,
        texture: 'shimmer',
      },
      decorations: {
        wreathStyle: 'mughal-arch',
        wreathColor: '#D9B664',
        wreathAccentColor: '#9D7B36',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.94,
        cornerStyle: 'mughal-filigree',
        cornerColor: '#D9B664',
        cornerAccentColor: '#8E6D2F',
        cornerScale: 1,
        cornerOpacity: 0.9,
        borderStyle: 'double',
        borderColor: '#C9A657',
        borderInset: 16,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Cinzel',
          fontSize: 12,
          color: '#E7CA82',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.36,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Pinyon Script',
          fontSize: 54,
          color: '#FBF1D8',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: 0.01,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#DCE7DF',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'Cinzel',
          fontSize: 34,
          color: '#EBD18E',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: 0.14,
        },
        venue: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 11.5,
          color: '#D4E1D9',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.6,
          letterSpacing: 0.12,
          uppercase: true,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13.5,
          color: '#D9B664',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.06,
          italic: true,
        },
      },
      couple: {
        separator: '&',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 30,
        separatorColor: '#E5C474',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'Evening',
        venuePrefix: '',
        footerNote: 'Formal invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 34,
        paddingY: 42,
        contentOffsetY: 0,
        dateLayout: 'stacked-hero',
      },
    },
  },
  {
    id: 'std-tpl-modern-luxury',
    slug: 'modern-luxury',
    templateName: 'Modern Luxury',
    templateCategory: 'Luxury & Contemporary',
    description:
      'Champagne beige tones paired with crisp geometric art-deco framing, warm espresso typography, and refined luxury poise.',
    tags: ['Luxury', 'Champagne', 'Geometric', 'Modern'],
    accentSwatch: '#B48D4F',
    backgroundSwatch: '#F5EFE4',
    sortOrder: 6,
    sampleData: {
      groomName: 'Siddharth',
      brideName: 'Kiara',
      introMessage: 'The wedding of',
      weddingDate: '2027-03-19',
      weddingTime: '7:30 PM',
      venueName: 'The Oberoi Ballroom',
      venueAddress: 'Nariman Point',
      city: 'Mumbai',
      state: 'Maharashtra',
      message: 'An unforgettable weekend of elegance awaits.',
      familyNames: 'Mehta & Singhal Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#F5EFE4',
        gradientTo: '#E8DAC6',
        gradientAngle: 155,
        presetId: 'champagne-beige',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.1,
        texture: 'shimmer',
      },
      decorations: {
        wreathStyle: 'art-deco-frame',
        wreathColor: '#B48D4F',
        wreathAccentColor: '#3E3024',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.88,
        cornerStyle: 'geometric-corners',
        cornerColor: '#B48D4F',
        cornerAccentColor: '#6B563E',
        cornerScale: 1,
        cornerOpacity: 0.85,
        borderStyle: 'double',
        borderColor: '#C5A46D',
        borderInset: 18,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Cinzel',
          fontSize: 11.5,
          color: '#8E6D3B',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.38,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Playfair Display',
          fontSize: 42,
          color: '#2E231B',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: 0.04,
          uppercase: true,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#5E4B3A',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'Cinzel',
          fontSize: 36,
          color: '#2E231B',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.08,
          letterSpacing: 0.14,
        },
        venue: {
          fontFamily: 'Montserrat',
          fontSize: 10.5,
          color: '#5E4B3A',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.65,
          letterSpacing: 0.16,
          uppercase: true,
        },
        footer: {
          fontFamily: 'Montserrat',
          fontSize: 10,
          color: '#8E6D3B',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.22,
          uppercase: true,
        },
      },
      couple: {
        separator: '&',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 22,
        separatorColor: '#B48D4F',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'At',
        venuePrefix: '',
        footerNote: 'Formal invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 36,
        paddingY: 42,
        contentOffsetY: 0,
        dateLayout: 'pill-badge',
      },
    },
  },
  {
    id: 'std-tpl-traditional-indian',
    slug: 'traditional-indian',
    templateName: 'Traditional Indian',
    templateCategory: 'Festive & Cultural',
    description:
      'Sun-kissed saffron and ivory card adorned with lush marigold torans, mango leaves, vermilion accents, and festive warmth.',
    tags: ['Marigold', 'Festive', 'Cultural', 'Saffron'],
    accentSwatch: '#E07A16',
    backgroundSwatch: '#FFF8EA',
    sortOrder: 7,
    sampleData: {
      groomName: 'Devansh',
      brideName: 'Kavya',
      introMessage: '॥ श्री गणेशाय नमः ॥',
      weddingDate: '2027-01-22',
      weddingTime: '9:30 AM Shubh Lagna',
      venueName: 'Shree Haveli Courtyard',
      venueAddress: 'Ghat Road, Old City',
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      message: 'We seek your blessings as we step into a new beginning.',
      familyNames: 'Tiwari & Joshi Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#FFF8EA',
        gradientTo: '#FCE7C4',
        gradientAngle: 170,
        presetId: 'saffron-ivory',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.14,
        texture: 'petals',
      },
      decorations: {
        wreathStyle: 'marigold-toran',
        wreathColor: '#E07A16',
        wreathAccentColor: '#9E1F2A',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.96,
        cornerStyle: 'marigold-corners',
        cornerColor: '#E88A1C',
        cornerAccentColor: '#3A7042',
        cornerScale: 1,
        cornerOpacity: 0.92,
        borderStyle: 'ornate',
        borderColor: '#D27D24',
        borderInset: 16,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Cinzel',
          fontSize: 12,
          color: '#A52726',
          fontWeight: 700,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.3,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Allura',
          fontSize: 56,
          color: '#7D191F',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: 0.01,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#6E3B1D',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'Playfair Display',
          fontSize: 36,
          color: '#8D1E22',
          fontWeight: 700,
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: 0.06,
        },
        venue: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 12,
          color: '#6B3D1E',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.55,
          letterSpacing: 0.06,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13.5,
          color: '#A44419',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.05,
          italic: true,
        },
      },
      couple: {
        separator: 'weds',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 22,
        separatorColor: '#C96814',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'Muhurat',
        venuePrefix: '',
        footerNote: 'Formal invitation to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 34,
        paddingY: 42,
        contentOffsetY: 0,
        dateLayout: 'editorial-bar',
      },
    },
  },
  {
    id: 'std-tpl-destination-wedding',
    slug: 'destination-wedding',
    templateName: 'Destination Wedding',
    templateCategory: 'Destination & Travel',
    description:
      'Breezy twilight sand & sky palette with a scenic dome skyline arch, compass star emblem, and breezy coastal elegance.',
    tags: ['Destination', 'Travel', 'Scenic', 'Modern'],
    accentSwatch: '#3C6E7D',
    backgroundSwatch: '#F3EFE9',
    sortOrder: 8,
    sampleData: {
      groomName: 'Vihaan',
      brideName: 'Saanvi',
      introMessage: 'Pack your bags — we are tying the knot',
      weddingDate: '2027-04-24',
      weddingTime: '4:30 PM Sunset Vows',
      venueName: 'Cliffside Bay Resort',
      venueAddress: 'Cavelossim Beach Road',
      city: 'South Goa',
      state: 'Goa',
      message: 'Three sun-drenched days of music, sea breeze, and love.',
      familyNames: 'Bansal & Kulkarni Families',
    },
    templateConfig: {
      version: 1,
      background: {
        mode: 'gradient',
        color: '#F4EFE8',
        gradientTo: '#DAE6EC',
        gradientAngle: 175,
        presetId: 'twilight-sand',
        imageUrl: '',
        imageScale: 100,
        imagePosX: 50,
        imagePosY: 50,
        imageOverlayOpacity: 0.14,
        texture: 'paper',
      },
      decorations: {
        wreathStyle: 'destination-arch',
        wreathColor: '#3C6E7D',
        wreathAccentColor: '#C99864',
        wreathScale: 1,
        wreathRotation: 0,
        wreathOpacity: 0.92,
        cornerStyle: 'botanical-palm',
        cornerColor: '#5B8793',
        cornerAccentColor: '#C8A379',
        cornerScale: 1,
        cornerOpacity: 0.85,
        borderStyle: 'single',
        borderColor: '#AFC1CA',
        borderInset: 18,
        customFloralImageUrl: '',
        showDivider: true,
        elements: [],
      },
      typography: {
        heading: {
          fontFamily: 'Montserrat',
          fontSize: 11,
          color: '#345E6C',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.36,
          uppercase: true,
        },
        coupleNames: {
          fontFamily: 'Great Vibes',
          fontSize: 54,
          color: '#203F4B',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.06,
          letterSpacing: 0.01,
        },
        message: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 16,
          color: '#435C66',
          fontWeight: 400,
          textAlign: 'center',
          lineHeight: 1.5,
          letterSpacing: 0.02,
          italic: true,
        },
        date: {
          fontFamily: 'Playfair Display',
          fontSize: 36,
          color: '#203F4B',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: 0.08,
        },
        venue: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 11.5,
          color: '#3D5761',
          fontWeight: 600,
          textAlign: 'center',
          lineHeight: 1.55,
          letterSpacing: 0.1,
          uppercase: true,
        },
        footer: {
          fontFamily: 'Cormorant Garamond',
          fontSize: 13,
          color: '#9F7448',
          fontWeight: 500,
          textAlign: 'center',
          lineHeight: 1.4,
          letterSpacing: 0.06,
          italic: true,
        },
      },
      couple: {
        separator: '&',
        layout: 'stacked',
        groomOffsetY: 0,
        brideOffsetY: 0,
        separatorSize: 28,
        separatorColor: '#C2915C',
        alignment: 'center',
      },
      visibility: {
        showHeading: true,
        showIntro: true,
        showMessage: true,
        showDayOfWeek: true,
        showTime: true,
        showVenue: true,
        showAddress: true,
        showFamilyNames: true,
        showContactDetails: false,
        showMusicToggle: false,
      },
      labels: {
        headingText: 'Save the Date',
        timePrefix: 'From',
        venuePrefix: '',
        footerNote: 'Travel & itinerary details to follow',
      },
      layout: {
        orientation: 'portrait',
        paddingX: 34,
        paddingY: 40,
        contentOffsetY: 0,
        dateLayout: 'split-columns',
      },
    },
  },
];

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
    'custom-image',
  ]);
  return raw
    .slice(0, 12)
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
        x: safeNum(e.x, 0, -50, 50),
        y: safeNum(e.y, 0, -50, 50),
        scale: safeNum(e.scale, 1, 0.25, 2.5),
        rotation: safeNum(e.rotation, 0, -180, 180),
        opacity: safeNum(e.opacity, 0.9, 0.05, 1),
        color: safeColor(e.color, '#C69749'),
      };
    });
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

  const validWreaths = new Set<string>([
    'floral-wreath',
    'royal-arch',
    'minimal-frame',
    'botanical-oval',
    'mughal-arch',
    'art-deco-frame',
    'marigold-toran',
    'destination-arch',
    'none',
  ]);
  const validCorners = new Set<string>([
    'rose-corners',
    'paisley-gold',
    'hairline-ticks',
    'eucalyptus-sprigs',
    'mughal-filigree',
    'geometric-corners',
    'marigold-corners',
    'botanical-palm',
    'none',
  ]);
  const validBorders = new Set<string>(['none', 'single', 'double', 'ornate', 'dashed']);
  const validTextures = new Set<string>(['none', 'paper', 'linen', 'shimmer', 'petals']);
  const validOrientations = new Set<string>(['portrait', 'square', 'story']);
  const validDateLayouts = new Set<string>([
    'editorial-bar',
    'stacked-hero',
    'split-columns',
    'pill-badge',
  ]);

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
        typeof bg.texture === 'string' && validTextures.has(bg.texture)
          ? (bg.texture as SaveTheDateBackgroundConfig['texture'])
          : fb.background.texture,
    },
    decorations: {
      wreathStyle:
        typeof dec.wreathStyle === 'string' && validWreaths.has(dec.wreathStyle)
          ? (dec.wreathStyle as SaveTheDateWreathStyle)
          : fb.decorations.wreathStyle,
      wreathColor: safeColor(dec.wreathColor, fb.decorations.wreathColor),
      wreathAccentColor: safeColor(dec.wreathAccentColor, fb.decorations.wreathAccentColor),
      wreathScale: safeNum(dec.wreathScale, fb.decorations.wreathScale, 0.6, 1.4),
      wreathRotation: safeNum(dec.wreathRotation, fb.decorations.wreathRotation, -45, 45),
      wreathOpacity: safeNum(dec.wreathOpacity, fb.decorations.wreathOpacity, 0.1, 1),
      cornerStyle:
        typeof dec.cornerStyle === 'string' && validCorners.has(dec.cornerStyle)
          ? (dec.cornerStyle as SaveTheDateCornerStyle)
          : fb.decorations.cornerStyle,
      cornerColor: safeColor(dec.cornerColor, fb.decorations.cornerColor),
      cornerAccentColor: safeColor(dec.cornerAccentColor, fb.decorations.cornerAccentColor),
      cornerScale: safeNum(dec.cornerScale, fb.decorations.cornerScale, 0.5, 1.5),
      cornerOpacity: safeNum(dec.cornerOpacity, fb.decorations.cornerOpacity, 0, 1),
      borderStyle:
        typeof dec.borderStyle === 'string' && validBorders.has(dec.borderStyle)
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
        typeof lyt.orientation === 'string' && validOrientations.has(lyt.orientation)
          ? (lyt.orientation as SaveTheDateOrientation)
          : fb.layout.orientation,
      paddingX: safeNum(lyt.paddingX, fb.layout.paddingX, 16, 64),
      paddingY: safeNum(lyt.paddingY, fb.layout.paddingY, 18, 72),
      contentOffsetY: safeNum(lyt.contentOffsetY, fb.layout.contentOffsetY, -40, 40),
      dateLayout:
        typeof lyt.dateLayout === 'string' && validDateLayouts.has(lyt.dateLayout)
          ? (lyt.dateLayout as SaveTheDateLayoutConfig['dateLayout'])
          : fb.layout.dateLayout,
      showSafeGuides: safeBool(lyt.showSafeGuides, false),
    },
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
    // Handle plain YYYY-MM-DD without timezone drift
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
