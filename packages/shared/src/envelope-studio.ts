export type EnvelopeSceneId =
  | 'royal-palace-haveli'
  | 'temple-mandap-stone'
  | 'floral-table-roses'
  | 'white-marble-luxury'
  | 'banarasi-silk-drape'
  | 'carved-rosewood-platform'
  | 'wedding-mandap-drape'
  | 'modern-luxury-studio'
  | 'custom';

export type InvitationObjectCategory =
  | 'envelope'
  | 'box'
  | 'book'
  | 'scroll'
  | 'folded'
  | 'keepsake';

export type InvitationObjectSubtype =
  // Envelopes
  | 'folded-paper'
  | 'wax-sealed'
  | 'floral-envelope'
  | 'traditional-indian'
  | 'textured-premium'
  // Boxes
  | 'royal-decorative'
  | 'luxury-velvet'
  | 'lacquer-finish'
  | 'wooden-engraved'
  | 'floral-decorated'
  | 'indian-jaali'
  // Books
  | 'luxury-hardcover'
  | 'royal-book'
  | 'floral-hardcover'
  | 'minimal-book'
  // Other formats
  | 'traditional-scroll'
  | 'multi-fold'
  | 'decorative-keepsake';

export type EnvelopeCollectionCategory =
  | 'royal-traditional'
  | 'ivory-luxury'
  | 'floral-collection'
  | 'modern-luxury'
  | 'heritage-cultural'
  | 'nature-contemporary'
  | 'emerald-collection';

export type InvitationMaterialFinish =
  | 'textured-paper'
  | 'velvet'
  | 'silk'
  | 'matte'
  | 'lacquer'
  | 'wooden'
  | 'metallic-foil'
  | 'embossed';

export interface ScenePresetDefinition {
  id: EnvelopeSceneId;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  defaultBrightness: number;
}

export type SceneMoodTint =
  | 'natural'
  | 'warm-gold'
  | 'candlelight'
  | 'moonlit-indigo'
  | 'ivory-soft';

export type InnerLiningStyle =
  | 'gold-leaf'
  | 'ivory-silk'
  | 'crimson-velvet'
  | 'floral-botanical'
  | 'midnight-foil';

export const ENVELOPE_SCENES: ScenePresetDefinition[] = [
  {
    id: 'floral-table-roses',
    name: 'Floral Table (Roses & Jasmine)',
    category: 'Floral & Daylight',
    description: 'Soft linen table framed by blush garden roses and fresh jasmine buds',
    imageUrl: '/images/envelope-scenes/floral-table-roses.jpg',
    defaultBrightness: 100,
  },
  {
    id: 'royal-palace-haveli',
    name: 'Royal Palace & Haveli Terrace',
    category: 'Royal Heritage',
    description: 'Carved Rajasthani sandstone jharokhas with sunlit marble plinth',
    imageUrl: '/images/envelope-scenes/royal-palace-haveli.jpg',
    defaultBrightness: 98,
  },
  {
    id: 'temple-mandap-stone',
    name: 'Temple Courtyard Sandstone',
    category: 'Sacred & Traditional',
    description: 'Ancient temple sandstone surface with soft marigold petals & diya light',
    imageUrl: '/images/envelope-scenes/temple-mandap-stone.jpg',
    defaultBrightness: 96,
  },
  {
    id: 'white-marble-luxury',
    name: 'White Carrara Marble',
    category: 'Ivory & Minimal',
    description: 'Polished white marble with delicate gold veining and soft window light',
    imageUrl: '/images/envelope-scenes/white-marble-luxury.jpg',
    defaultBrightness: 102,
  },
  {
    id: 'banarasi-silk-drape',
    name: 'Banarasi Silk & Zari Backdrop',
    category: 'Textile Heritage',
    description: 'Draped ivory and champagne woven silk textile with antique zari edge',
    imageUrl: '/images/envelope-scenes/banarasi-silk-drape.jpg',
    defaultBrightness: 98,
  },
  {
    id: 'carved-rosewood-platform',
    name: 'Royal Carved Rosewood Platform',
    category: 'Wood & Brass',
    description: 'Dark carved rosewood tabletop with antique brass inlay & warm glow',
    imageUrl: '/images/envelope-scenes/carved-rosewood-platform.jpg',
    defaultBrightness: 95,
  },
  {
    id: 'wedding-mandap-drape',
    name: 'Wedding Mandap Pedestal',
    category: 'Outdoor Celebration',
    description: 'Golden-hour mandap floral canopy behind a smooth travertine plinth',
    imageUrl: '/images/envelope-scenes/wedding-mandap-drape.jpg',
    defaultBrightness: 98,
  },
  {
    id: 'modern-luxury-studio',
    name: 'Modern Obsidian Studio',
    category: 'Contemporary Luxury',
    description: 'Architectural matte obsidian basalt stone under soft gallery lighting',
    imageUrl: '/images/envelope-scenes/modern-luxury-studio.jpg',
    defaultBrightness: 100,
  },
  {
    id: 'custom',
    name: 'Custom Uploaded Scene',
    category: 'Custom',
    description: 'Upload your own venue or styling backdrop photograph',
    imageUrl: '',
    defaultBrightness: 100,
  },
];

export const OBJECT_SUBTYPES_BY_CATEGORY: Record<
  InvitationObjectCategory,
  Array<{ id: InvitationObjectSubtype; label: string; desc: string }>
> = {
  envelope: [
    { id: 'wax-sealed', label: 'Wax-Sealed Envelope', desc: 'Handcrafted cotton envelope with stamped wax crest' },
    { id: 'folded-paper', label: 'Luxury Folded Paper Envelope', desc: 'Crisp pocket fold with gold liner' },
    { id: 'floral-envelope', label: 'Floral Envelope', desc: 'Soft botanical sprigs & scalloped closure' },
    { id: 'traditional-indian', label: 'Traditional Indian Envelope', desc: 'Shagun pocket with sacred arch & filigree' },
    { id: 'textured-premium', label: 'Premium Textured Envelope', desc: 'Architectural edge with brushed metallic foil' },
  ],
  box: [
    { id: 'royal-decorative', label: 'Royal Decorative Box', desc: 'Hinged presentation box with brass corner clasps' },
    { id: 'luxury-velvet', label: 'Luxury Velvet Box', desc: 'Plush velvet keepsake box with cushioned tray' },
    { id: 'lacquer-finish', label: 'Lacquer-Finish Box', desc: 'Mirror-gloss lacquer lid with beveled gold trim' },
    { id: 'wooden-engraved', label: 'Wooden Engraved Box', desc: 'Carved heirloom timber box with brass inlay' },
    { id: 'floral-decorated', label: 'Floral Decorated Box', desc: 'Delicate bloom accent & satin ribbon wrap' },
    { id: 'indian-jaali', label: 'Traditional Indian Jaali Box', desc: 'Laser-cut heritage jaali lattice lid reveal' },
  ],
  book: [
    { id: 'royal-book', label: 'Traditional Royal Invitation Book', desc: 'Bound spine tome with metallic crest cover' },
    { id: 'luxury-hardcover', label: 'Luxury Hardcover Book', desc: 'Padded cloth hardcover with silk ribbon bookmark' },
    { id: 'floral-hardcover', label: 'Floral Hardcover Book', desc: 'Pressed floral cover art opening to parchment page' },
    { id: 'minimal-book', label: 'Minimal Contemporary Book', desc: 'Clean editorial folio cover with refined spine' },
  ],
  scroll: [
    { id: 'traditional-scroll', label: 'Traditional Invitation Scroll', desc: 'Turned wooden finials with silk sash unroll' },
  ],
  folded: [
    { id: 'multi-fold', label: 'Multi-Fold Gate Invitation', desc: 'Symmetrical double-door panels unfolding outward' },
  ],
  keepsake: [
    { id: 'decorative-keepsake', label: 'Decorative Keepsake Plaque', desc: 'Framed collector plaque case lifting smoothly' },
  ],
};

export const OBJECT_SUPPORTED_MATERIALS: Record<
  InvitationObjectCategory,
  InvitationMaterialFinish[]
> = {
  envelope: ['textured-paper', 'velvet', 'silk', 'matte', 'lacquer', 'metallic-foil', 'embossed'],
  box: ['velvet', 'silk', 'matte', 'lacquer', 'wooden', 'metallic-foil', 'embossed'],
  book: ['textured-paper', 'velvet', 'silk', 'matte', 'lacquer', 'wooden', 'metallic-foil', 'embossed'],
  scroll: ['silk', 'textured-paper', 'matte', 'wooden', 'metallic-foil', 'embossed'],
  folded: ['textured-paper', 'silk', 'matte', 'metallic-foil', 'embossed'],
  keepsake: ['lacquer', 'wooden', 'velvet', 'matte', 'metallic-foil', 'embossed'],
};

export const MATERIAL_FINISH_LABELS: Record<
  InvitationMaterialFinish,
  { label: string; desc: string }
> = {
  'textured-paper': { label: 'Premium Textured Paper', desc: '350gsm handmade deckled cotton grain' },
  velvet: { label: 'Plush Velvet', desc: 'Soft directional crushed-velvet sheen' },
  silk: { label: 'Raw Banarasi Silk', desc: 'Woven diagonal warp & weft shimmer' },
  matte: { label: 'Architectural Matte', desc: 'Velvety non-reflective luxury finish' },
  lacquer: { label: 'Glossy Lacquer', desc: 'Piano-gloss enamel with specular reflection' },
  wooden: { label: 'Carved Wooden Finish', desc: 'Warm seasoned rosewood/walnut grain' },
  'metallic-foil': { label: 'Metallic Foil', desc: 'Hot-stamped antique gold / silver foil glint' },
  embossed: { label: 'Embossed & Engraved', desc: 'Raised tactile blind-debossed borders' },
};

export function resolveCompatibleMaterial(
  category: InvitationObjectCategory,
  material: InvitationMaterialFinish,
): InvitationMaterialFinish {
  const supported = OBJECT_SUPPORTED_MATERIALS[category] || OBJECT_SUPPORTED_MATERIALS.envelope;
  if (supported.includes(material)) return material;
  return supported[0];
}

export interface CollectionThemePreset {
  id: string;
  collection: EnvelopeCollectionCategory;
  collectionLabel: string;
  name: string;
  subtitle: string;
  frontColor: string;
  backColor: string;
  flapColor: string;
  accentColor: string;
  textColor: string;
  borderColor: string;
  waxSealColor: string;
  ribbonColor: string;
  borderPattern:
    | 'none'
    | 'gold-filigree'
    | 'rajasthani-jharokha'
    | 'floral-vine'
    | 'temple-arch'
    | 'lotus-frame'
    | 'jaali-lattice'
    | 'geometric-clean';
  headingFont: string;
}

export const DESIGN_COLLECTION_THEMES: CollectionThemePreset[] = [
  // A. Royal Traditional
  {
    id: 'royal-maroon-antique-gold',
    collection: 'royal-traditional',
    collectionLabel: 'A. Royal Traditional',
    name: 'Maroon & Antique Gold',
    subtitle: 'Udaipur palace maroon with heirloom antique gold filigree',
    frontColor: '#5C1124',
    backColor: '#450B19',
    flapColor: '#6D162C',
    accentColor: '#D6A64F',
    textColor: '#FFF7E8',
    borderColor: '#D6A64F',
    waxSealColor: '#8F1926',
    ribbonColor: '#B8892F',
    borderPattern: 'rajasthani-jharokha',
    headingFont: 'Cinzel',
  },
  {
    id: 'royal-red-antique-gold',
    collection: 'royal-traditional',
    collectionLabel: 'A. Royal Traditional',
    name: 'Deep Red & Antique Gold',
    subtitle: 'Kumkum vermilion red paired with burnished temple gold',
    frontColor: '#7A121C',
    backColor: '#5A0B12',
    flapColor: '#8E1722',
    accentColor: '#DFB15B',
    textColor: '#FFF9EF',
    borderColor: '#DFB15B',
    waxSealColor: '#A11924',
    ribbonColor: '#C6973F',
    borderPattern: 'gold-filigree',
    headingFont: 'Cormorant Garamond',
  },
  {
    id: 'royal-blue-gold',
    collection: 'royal-traditional',
    collectionLabel: 'A. Royal Traditional',
    name: 'Royal Blue & Gold',
    subtitle: 'Sapphire Jodhpur royal blue accented by sunlit gold',
    frontColor: '#132A54',
    backColor: '#0B1B38',
    flapColor: '#1B3A70',
    accentColor: '#DFB55B',
    textColor: '#F9F6EE',
    borderColor: '#D4A84F',
    waxSealColor: '#1E3F7A',
    ribbonColor: '#C6973F',
    borderPattern: 'rajasthani-jharokha',
    headingFont: 'Cinzel',
  },
  {
    id: 'royal-burgundy-champagne',
    collection: 'royal-traditional',
    collectionLabel: 'A. Royal Traditional',
    name: 'Burgundy & Champagne',
    subtitle: 'Velvet burgundy paired with soft champagne metallic trim',
    frontColor: '#4B1526',
    backColor: '#360D1A',
    flapColor: '#5D1C31',
    accentColor: '#E4CFA8',
    textColor: '#FDF7F0',
    borderColor: '#D4B688',
    waxSealColor: '#6E1D34',
    ribbonColor: '#CEAE7D',
    borderPattern: 'gold-filigree',
    headingFont: 'Playfair Display',
  },
  {
    id: 'royal-rani-pink-zari',
    collection: 'royal-traditional',
    collectionLabel: 'A. Royal Traditional',
    name: 'Jaipur Rani Pink & Gold',
    subtitle: 'Vibrant Rajasthani magenta silk accented with antique gold zari',
    frontColor: '#8B184B',
    backColor: '#630E34',
    flapColor: '#A11F59',
    accentColor: '#F1CA6C',
    textColor: '#FFF8F2',
    borderColor: '#E3B452',
    waxSealColor: '#7A113F',
    ribbonColor: '#D8A43F',
    borderPattern: 'rajasthani-jharokha',
    headingFont: 'Cinzel',
  },

  // B. Ivory & Luxury
  {
    id: 'ivory-champagne-gold',
    collection: 'ivory-luxury',
    collectionLabel: 'B. Ivory & Luxury',
    name: 'Ivory & Champagne Gold',
    subtitle: 'Warm cotton ivory stationery with brushed champagne gold foil',
    frontColor: '#FBF5E9',
    backColor: '#F2E7D3',
    flapColor: '#FFFDF7',
    accentColor: '#B5893D',
    textColor: '#3A281A',
    borderColor: '#C9A258',
    waxSealColor: '#B07F35',
    ribbonColor: '#C9A96E',
    borderPattern: 'lotus-frame',
    headingFont: 'Cormorant Garamond',
  },
  {
    id: 'pearl-white-silver',
    collection: 'ivory-luxury',
    collectionLabel: 'B. Ivory & Luxury',
    name: 'Pearl White & Silver',
    subtitle: 'Luminous pearl cardstock etched with fine sterling silver',
    frontColor: '#F8F8FA',
    backColor: '#EAECEF',
    flapColor: '#FFFFFF',
    accentColor: '#8B95A5',
    textColor: '#232830',
    borderColor: '#AEB6C2',
    waxSealColor: '#7D8796',
    ribbonColor: '#B8C0CC',
    borderPattern: 'geometric-clean',
    headingFont: 'Playfair Display',
  },
  {
    id: 'beige-bronze-embossed',
    collection: 'ivory-luxury',
    collectionLabel: 'B. Ivory & Luxury',
    name: 'Beige & Antique Bronze',
    subtitle: 'Embossed champagne beige linen with warm bronze foil details',
    frontColor: '#EFE4D2',
    backColor: '#E1D2BA',
    flapColor: '#F6EDE0',
    accentColor: '#8A5F32',
    textColor: '#332214',
    borderColor: '#A67A48',
    waxSealColor: '#8A562C',
    ribbonColor: '#9E7344',
    borderPattern: 'gold-filigree',
    headingFont: 'Cormorant Garamond',
  },

  // C. Floral Collection
  {
    id: 'pastel-pink-ivory',
    collection: 'floral-collection',
    collectionLabel: 'C. Floral Collection',
    name: 'Pastel Pink & Ivory',
    subtitle: 'Soft garden rose pink accented with ivory & rose-gold blooms',
    frontColor: '#F7E1E4',
    backColor: '#ECD0D4',
    flapColor: '#FCF0F1',
    accentColor: '#B8786E',
    textColor: '#4A2229',
    borderColor: '#CE988E',
    waxSealColor: '#B96F76',
    ribbonColor: '#D69CA0',
    borderPattern: 'floral-vine',
    headingFont: 'Playfair Display',
  },
  {
    id: 'peach-champagne-floral',
    collection: 'floral-collection',
    collectionLabel: 'C. Floral Collection',
    name: 'Peach & Champagne',
    subtitle: 'Sun-kissed apricot peach silk with champagne floral corners',
    frontColor: '#FBE5D8',
    backColor: '#F0D3C2',
    flapColor: '#FFF1E8',
    accentColor: '#B98456',
    textColor: '#47281B',
    borderColor: '#CF9E72',
    waxSealColor: '#C27457',
    ribbonColor: '#DBA583',
    borderPattern: 'floral-vine',
    headingFont: 'Cormorant Garamond',
  },
  {
    id: 'lavender-silver-floral',
    collection: 'floral-collection',
    collectionLabel: 'C. Floral Collection',
    name: 'Lavender & Silver',
    subtitle: 'Soft misty lavender stationery paired with botanical silver trim',
    frontColor: '#ECE6F5',
    backColor: '#DDD4EB',
    flapColor: '#F5F1FC',
    accentColor: '#7D7496',
    textColor: '#2E2640',
    borderColor: '#A398BA',
    waxSealColor: '#6D5D8A',
    ribbonColor: '#9A8FB8',
    borderPattern: 'lotus-frame',
    headingFont: 'Playfair Display',
  },
  {
    id: 'floral-dusty-rose-gold',
    collection: 'floral-collection',
    collectionLabel: 'C. Floral Collection',
    name: 'Dusty Rose & Rose Gold',
    subtitle: 'Romantic mauve rose linen framed by brushed copper rose gold',
    frontColor: '#D8B4B8',
    backColor: '#C49CA1',
    flapColor: '#E5C6CA',
    accentColor: '#7D4046',
    textColor: '#36171B',
    borderColor: '#9E5E64',
    waxSealColor: '#8C3F47',
    ribbonColor: '#A8646B',
    borderPattern: 'floral-vine',
    headingFont: 'Cormorant Garamond',
  },

  // D. Modern Luxury
  {
    id: 'modern-black-gold',
    collection: 'modern-luxury',
    collectionLabel: 'D. Modern Luxury',
    name: 'Black & Brushed Gold',
    subtitle: 'Matte obsidian black stationery with sharp architectural gold',
    frontColor: '#161618',
    backColor: '#0D0D0F',
    flapColor: '#1F1F23',
    accentColor: '#D8B15E',
    textColor: '#F7F2E8',
    borderColor: '#C59C48',
    waxSealColor: '#26231E',
    ribbonColor: '#C59C48',
    borderPattern: 'geometric-clean',
    headingFont: 'Cinzel',
  },
  {
    id: 'modern-navy-silver',
    collection: 'modern-luxury',
    collectionLabel: 'D. Modern Luxury',
    name: 'Midnight Navy & Silver',
    subtitle: 'Deep evening navy with crisp metallic platinum typography',
    frontColor: '#141E30',
    backColor: '#0B121F',
    flapColor: '#1C2A42',
    accentColor: '#C4CCD8',
    textColor: '#F4F7FB',
    borderColor: '#9BA6B8',
    waxSealColor: '#24344F',
    ribbonColor: '#9BA6B8',
    borderPattern: 'geometric-clean',
    headingFont: 'Playfair Display',
  },
  {
    id: 'modern-taupe-champagne',
    collection: 'modern-luxury',
    collectionLabel: 'D. Modern Luxury',
    name: 'Taupe & Champagne',
    subtitle: 'Warm architectural stone taupe with minimalist champagne detailing',
    frontColor: '#CFC4B8',
    backColor: '#BEB1A2',
    flapColor: '#DDD3C8',
    accentColor: '#735838',
    textColor: '#261E17',
    borderColor: '#8F714C',
    waxSealColor: '#6D5338',
    ribbonColor: '#9C7E58',
    borderPattern: 'geometric-clean',
    headingFont: 'Plus Jakarta Sans',
  },

  // E. Heritage & Cultural
  {
    id: 'heritage-temple-saffron',
    collection: 'heritage-cultural',
    collectionLabel: 'E. Heritage & Cultural',
    name: 'Temple Saffron & Vermilion',
    subtitle: 'Sacred Indian temple marigold hues with Vedic arch motifs',
    frontColor: '#963A14',
    backColor: '#73290B',
    flapColor: '#AE471B',
    accentColor: '#F3CB72',
    textColor: '#FFF8ED',
    borderColor: '#E5B24C',
    waxSealColor: '#7A1B1E',
    ribbonColor: '#D9992E',
    borderPattern: 'temple-arch',
    headingFont: 'Noto Serif Devanagari',
  },
  {
    id: 'heritage-banarasi-rose',
    collection: 'heritage-cultural',
    collectionLabel: 'E. Heritage & Cultural',
    name: 'Banarasi Crimson & Zari',
    subtitle: 'Woven Varanasi brocade motifs with Mughal floral borders',
    frontColor: '#6B122A',
    backColor: '#4E0B1D',
    flapColor: '#801734',
    accentColor: '#E0B660',
    textColor: '#FFF7EC',
    borderColor: '#D6A64E',
    waxSealColor: '#8A1634',
    ribbonColor: '#C99B3E',
    borderPattern: 'jaali-lattice',
    headingFont: 'Cormorant Garamond',
  },
  {
    id: 'heritage-south-kanjeevaram',
    collection: 'heritage-cultural',
    collectionLabel: 'E. Heritage & Cultural',
    name: 'South Indian Kanjeevaram Gold',
    subtitle: 'Kanjeevaram turmeric-gold silk with sacred temple gopuram border',
    frontColor: '#8A4814',
    backColor: '#69340B',
    flapColor: '#A1561A',
    accentColor: '#F7D57E',
    textColor: '#FFF9EC',
    borderColor: '#E3B44B',
    waxSealColor: '#6D181B',
    ribbonColor: '#D49E32',
    borderPattern: 'temple-arch',
    headingFont: 'Cinzel',
  },

  // F. Nature & Contemporary
  {
    id: 'nature-sage-ivory',
    collection: 'nature-contemporary',
    collectionLabel: 'F. Nature & Contemporary',
    name: 'Sage Green & Ivory',
    subtitle: 'Soft eucalyptus sage paired with warm organic cotton ivory',
    frontColor: '#5B6D5B',
    backColor: '#455445',
    flapColor: '#6C806C',
    accentColor: '#F3EAD8',
    textColor: '#FAF7F0',
    borderColor: '#DFD2B8',
    waxSealColor: '#4B5B4A',
    ribbonColor: '#C9BEA4',
    borderPattern: 'floral-vine',
    headingFont: 'Cormorant Garamond',
  },
  {
    id: 'nature-terracotta-beige',
    collection: 'nature-contemporary',
    collectionLabel: 'F. Nature & Contemporary',
    name: 'Terracotta & Beige',
    subtitle: 'Warm earthen clay terracotta with hand-pressed cream linen',
    frontColor: '#9E4D36',
    backColor: '#7C3926',
    flapColor: '#B2593F',
    accentColor: '#F4DFC4',
    textColor: '#FFF8F0',
    borderColor: '#E4C39D',
    waxSealColor: '#7B3422',
    ribbonColor: '#D6AF85',
    borderPattern: 'lotus-frame',
    headingFont: 'Playfair Display',
  },
  {
    id: 'nature-pistachio-gold',
    collection: 'nature-contemporary',
    collectionLabel: 'F. Nature & Contemporary',
    name: 'Pistachio & Antique Gold',
    subtitle: 'Pastel mehendi pistachio paper paired with warm champagne gold',
    frontColor: '#DCE4D3',
    backColor: '#C9D4BE',
    flapColor: '#E7EEE0',
    accentColor: '#8B6B2E',
    textColor: '#243122',
    borderColor: '#A68846',
    waxSealColor: '#5B6D4E',
    ribbonColor: '#9A8254',
    borderPattern: 'floral-vine',
    headingFont: 'Cormorant Garamond',
  },

  // G. Emerald Collection (Optional — equal peer among 7 collections)
  {
    id: 'emerald-antique-gold',
    collection: 'emerald-collection',
    collectionLabel: 'G. Emerald Collection',
    name: 'Emerald Lacquer & Gold Jaali',
    subtitle: 'High-gloss royal emerald enamel with carved antique gold jaali',
    frontColor: '#084C3E',
    backColor: '#042C24',
    flapColor: '#0C5F4E',
    accentColor: '#DEC06C',
    textColor: '#FBF7EE',
    borderColor: '#C69A3F',
    waxSealColor: '#05382D',
    ribbonColor: '#B8892F',
    borderPattern: 'jaali-lattice',
    headingFont: 'Cinzel',
  },
  {
    id: 'emerald-ivory-velvet',
    collection: 'emerald-collection',
    collectionLabel: 'G. Emerald Collection',
    name: 'Emerald & Ivory Velvet',
    subtitle: 'Rich botanical emerald velvet balanced with warm Carrara ivory',
    frontColor: '#0B5A48',
    backColor: '#063B2F',
    flapColor: '#106D58',
    accentColor: '#F2DFAA',
    textColor: '#FFFDF7',
    borderColor: '#D4B062',
    waxSealColor: '#7C2923',
    ribbonColor: '#DFC78A',
    borderPattern: 'gold-filigree',
    headingFont: 'Cormorant Garamond',
  },
];

export interface EnvelopePrototypePreset {
  id: string;
  title: string;
  tagline: string;
  badge: string;
  sceneId: EnvelopeSceneId;
  objectCategory: InvitationObjectCategory;
  objectSubtype: InvitationObjectSubtype;
  collection: EnvelopeCollectionCategory;
  themePresetId: string;
  material: InvitationMaterialFinish;
  ribbonEnabled: boolean;
  ribbonStyle: 'satin-bow' | 'vertical-sash' | 'corner-wrap' | 'none';
  waxSeal: 'ganesha-crest' | 'shubh-vivah' | 'couple-monogram' | 'lotus-seal' | 'om-seal' | 'none';
  embellishmentStyle:
    | 'corner-florals'
    | 'mandala-medallion'
    | 'gold-foil-lines'
    | 'floral-garland'
    | 'jaali-arch'
    | 'none';
}

export const SIGNATURE_ENVELOPE_PROTOTYPES: EnvelopePrototypePreset[] = [
  {
    id: 'proto-royal-red-box',
    title: '1. Royal Red & Antique Gold Box',
    tagline: 'Hinged vermilion velvet keepsake box with brass clasps on Rajasthani palace terrace',
    badge: 'Prototype 1',
    sceneId: 'royal-palace-haveli',
    objectCategory: 'box',
    objectSubtype: 'royal-decorative',
    collection: 'royal-traditional',
    themePresetId: 'royal-red-antique-gold',
    material: 'velvet',
    ribbonEnabled: true,
    ribbonStyle: 'corner-wrap',
    waxSeal: 'ganesha-crest',
    embellishmentStyle: 'jaali-arch',
  },
  {
    id: 'proto-ivory-champagne-envelope',
    title: '2. Ivory & Champagne Wax-Sealed Envelope',
    tagline: 'Hand-pressed cotton envelope with champagne wax seal on rose & jasmine floral table',
    badge: 'Prototype 2 (Default)',
    sceneId: 'floral-table-roses',
    objectCategory: 'envelope',
    objectSubtype: 'wax-sealed',
    collection: 'ivory-luxury',
    themePresetId: 'ivory-champagne-gold',
    material: 'textured-paper',
    ribbonEnabled: true,
    ribbonStyle: 'satin-bow',
    waxSeal: 'couple-monogram',
    embellishmentStyle: 'corner-florals',
  },
  {
    id: 'proto-pastel-floral-box',
    title: '3. Pastel Floral Invitation Box',
    tagline: 'Blush rose silk keepsake box framed with botanical blooms on white Carrara marble',
    badge: 'Prototype 3',
    sceneId: 'white-marble-luxury',
    objectCategory: 'box',
    objectSubtype: 'floral-decorated',
    collection: 'floral-collection',
    themePresetId: 'pastel-pink-ivory',
    material: 'silk',
    ribbonEnabled: true,
    ribbonStyle: 'satin-bow',
    waxSeal: 'lotus-seal',
    embellishmentStyle: 'floral-garland',
  },
  {
    id: 'proto-royal-blue-book',
    title: '4. Royal Blue & Gold Invitation Book',
    tagline: 'Hardcover sapphire tome with antique gold crest opening cleanly over Banarasi silk',
    badge: 'Prototype 4',
    sceneId: 'banarasi-silk-drape',
    objectCategory: 'book',
    objectSubtype: 'royal-book',
    collection: 'royal-traditional',
    themePresetId: 'royal-blue-gold',
    material: 'velvet',
    ribbonEnabled: true,
    ribbonStyle: 'vertical-sash',
    waxSeal: 'shubh-vivah',
    embellishmentStyle: 'mandala-medallion',
  },
  {
    id: 'proto-modern-black-envelope',
    title: '5. Modern Black & Gold Envelope',
    tagline: 'Matte obsidian architectural pocket with brushed gold foil on dark studio stone',
    badge: 'Prototype 5',
    sceneId: 'modern-luxury-studio',
    objectCategory: 'envelope',
    objectSubtype: 'textured-premium',
    collection: 'modern-luxury',
    themePresetId: 'modern-black-gold',
    material: 'matte',
    ribbonEnabled: false,
    ribbonStyle: 'none',
    waxSeal: 'couple-monogram',
    embellishmentStyle: 'gold-foil-lines',
  },
  {
    id: 'proto-emerald-lacquer-box',
    title: '6. Emerald Lacquer Invitation Box',
    tagline: 'Mirror-gloss emerald lacquer keepsake box with gold jaali on carved rosewood',
    badge: 'Prototype 6',
    sceneId: 'carved-rosewood-platform',
    objectCategory: 'box',
    objectSubtype: 'lacquer-finish',
    collection: 'emerald-collection',
    themePresetId: 'emerald-antique-gold',
    material: 'lacquer',
    ribbonEnabled: true,
    ribbonStyle: 'vertical-sash',
    waxSeal: 'ganesha-crest',
    embellishmentStyle: 'jaali-arch',
  },
];

export const BONUS_FORMAT_PROTOTYPES: EnvelopePrototypePreset[] = [
  {
    id: 'proto-heritage-scroll',
    title: '7. Heritage Temple Silk Scroll',
    tagline: 'Carved wooden finial scroll unrolling saffron-crimson zari silk over temple stone',
    badge: 'Scroll Format',
    sceneId: 'temple-mandap-stone',
    objectCategory: 'scroll',
    objectSubtype: 'traditional-scroll',
    collection: 'heritage-cultural',
    themePresetId: 'heritage-banarasi-rose',
    material: 'silk',
    ribbonEnabled: true,
    ribbonStyle: 'vertical-sash',
    waxSeal: 'om-seal',
    embellishmentStyle: 'mandala-medallion',
  },
  {
    id: 'proto-ivory-multifold-gate',
    title: '8. Ivory & Gold Multi-Fold Gate',
    tagline: 'Symmetrical double-door keepsake fold parting open on luminous Carrara marble',
    badge: 'Multi-Fold Gate',
    sceneId: 'white-marble-luxury',
    objectCategory: 'folded',
    objectSubtype: 'multi-fold',
    collection: 'ivory-luxury',
    themePresetId: 'beige-bronze-embossed',
    material: 'embossed',
    ribbonEnabled: true,
    ribbonStyle: 'satin-bow',
    waxSeal: 'couple-monogram',
    embellishmentStyle: 'gold-foil-lines',
  },
  {
    id: 'proto-rosewood-keepsake-plaque',
    title: '9. Carved Rosewood Keepsake Plaque',
    tagline: 'Engraved heirloom timber frame with brass inlay lifting from carved studio plinth',
    badge: 'Keepsake Case',
    sceneId: 'wedding-mandap-drape',
    objectCategory: 'keepsake',
    objectSubtype: 'decorative-keepsake',
    collection: 'royal-traditional',
    themePresetId: 'royal-maroon-antique-gold',
    material: 'wooden',
    ribbonEnabled: false,
    ribbonStyle: 'none',
    waxSeal: 'shubh-vivah',
    embellishmentStyle: 'corner-florals',
  },
];

export function findCollectionThemeById(id?: string | null): CollectionThemePreset {
  return (
    DESIGN_COLLECTION_THEMES.find((t) => t.id === id) ||
    DESIGN_COLLECTION_THEMES.find((t) => t.id === 'ivory-champagne-gold') ||
    DESIGN_COLLECTION_THEMES[0]
  );
}
