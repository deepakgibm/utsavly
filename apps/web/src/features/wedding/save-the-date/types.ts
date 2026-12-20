import type {
  SaveTheDateCustomizationConfig,
  SaveTheDateStatus,
  SaveTheDateTemplateSlug,
} from '@utsavly/shared';

export interface SaveTheDateTemplateItem {
  id: string;
  slug: SaveTheDateTemplateSlug;
  templateName: string;
  templateCategory: string;
  designStyle?: string;
  primaryColour?: string;
  description: string | null;
  thumbnailUrl: string | null;
  previewImageUrl?: string | null;
  assetReferences?: string[];
  tags: string[];
  accentSwatch: string;
  backgroundSwatch: string;
  sortOrder: number;
  popularityScore?: number;
  isFeatured?: boolean;
  isPopular?: boolean;
  isTrending?: boolean;
  addedAt?: string;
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

export interface SaveTheDateFormData {
  eventId?: string | null;
  groomName: string;
  brideName: string;
  introMessage: string;
  weddingDate: string;
  weddingTime: string;
  showTime: boolean;
  venueName: string;
  venueAddress: string;
  city: string;
  state: string;
  pinCode: string;
  message: string;
  familyNames: string;
  contactDetails: string;
  backgroundMusicUrl: string;
}

export interface SaveTheDateRecord {
  id: string;
  userId: string;
  eventId: string | null;
  slug: string | null;
  groomName: string | null;
  brideName: string | null;
  introMessage: string | null;
  weddingDate: string | null;
  weddingTime: string | null;
  showTime: boolean;
  venueName: string | null;
  venueAddress: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  message: string | null;
  familyNames: string | null;
  contactDetails: string | null;
  backgroundMusicUrl: string | null;
  selectedTemplateId: string | null;
  selectedTemplateSlug: SaveTheDateTemplateSlug;
  selectedTemplate?: {
    id: string;
    slug: SaveTheDateTemplateSlug;
    templateName: string;
    templateCategory: string;
  } | null;
  customizationConfig: SaveTheDateCustomizationConfig;
  status: SaveTheDateStatus;
  publishedUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSaveTheDatePayload {
  id: string;
  slug: string | null;
  groomName: string | null;
  brideName: string | null;
  introMessage: string | null;
  weddingDate: string | null;
  weddingTime: string | null;
  showTime: boolean;
  venueName: string | null;
  venueAddress: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  message: string | null;
  familyNames: string | null;
  contactDetails: string | null;
  backgroundMusicUrl: string | null;
  selectedTemplateSlug: string;
  selectedTemplateName: string;
  customizationConfig: SaveTheDateCustomizationConfig;
  publishedUrl: string | null;
  publishedAt: string | null;
}

export const EMPTY_SAVE_THE_DATE_FORM: SaveTheDateFormData = {
  eventId: null,
  groomName: '',
  brideName: '',
  introMessage: 'Together with their families',
  weddingDate: '',
  weddingTime: '',
  showTime: true,
  venueName: '',
  venueAddress: '',
  city: '',
  state: '',
  pinCode: '',
  message: 'Please save the date as we begin our forever together.',
  familyNames: '',
  contactDetails: '',
  backgroundMusicUrl: '',
};
