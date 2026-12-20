import type {
  CoupleNameOrder,
  InvitationHostSide,
  OrderedCoupleNamesResult,
  SaveTheDateCustomizationConfig,
  SaveTheDateRsvpConfig,
  SaveTheDateRsvpStatus,
  SaveTheDateStatus,
  SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import { DEFAULT_SAVE_THE_DATE_RSVP_CONFIG } from '@utsavly/shared';

export interface SaveTheDateTemplateItem {
  id: string;
  slug: SaveTheDateTemplateSlug;
  templateName: string;
  templateCategory: string;
  designStyle?: string;
  primaryColour?: string;
  isPremium?: boolean;
  isFeatured?: boolean;
  isPopular?: boolean;
  isTrending?: boolean;
  description: string | null;
  thumbnailUrl: string | null;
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

export interface SaveTheDateFormData {
  eventId?: string | null;
  groomName: string;
  brideName: string;
  hostSide: InvitationHostSide;
  coupleNameOrder: CoupleNameOrder;
  variantLabel: string;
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
  rsvpEnabled: boolean;
  rsvpConfig: SaveTheDateRsvpConfig;
  showFormalInviteLink: boolean;
}

export interface SaveTheDateRecord {
  id: string;
  userId: string;
  eventId: string | null;
  slug: string | null;
  groomName: string | null;
  brideName: string | null;
  hostSide: InvitationHostSide;
  coupleNameOrder: CoupleNameOrder;
  orderedCoupleNames?: OrderedCoupleNamesResult;
  variantLabel?: string | null;
  introMessage: string | null;
  weddingDate: string | null;
  weddingTime: string | null;
  showTime: boolean;
  timezone?: string;
  venueName: string | null;
  venueAddress: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  message: string | null;
  familyNames: string | null;
  contactDetails: string | null;
  backgroundMusicUrl: string | null;
  rsvpEnabled: boolean;
  rsvpConfig: SaveTheDateRsvpConfig;
  showFormalInviteLink: boolean;
  viewCount?: number;
  shareCount?: number;
  autosavedAt?: string | null;
  selectedTemplateId: string | null;
  selectedTemplateSlug: SaveTheDateTemplateSlug;
  selectedTemplate?: {
    id: string;
    slug: SaveTheDateTemplateSlug;
    templateName: string;
    templateCategory: string;
    isPremium?: boolean;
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
  hostSide?: InvitationHostSide;
  coupleNameOrder?: CoupleNameOrder;
  orderedCoupleNames?: OrderedCoupleNamesResult;
  variantLabel?: string | null;
  introMessage: string | null;
  weddingDate: string | null;
  weddingTime: string | null;
  showTime: boolean;
  timezone?: string;
  venueName: string | null;
  venueAddress: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  message: string | null;
  familyNames: string | null;
  contactDetails: string | null;
  backgroundMusicUrl: string | null;
  rsvpEnabled?: boolean;
  rsvpConfig?: SaveTheDateRsvpConfig;
  showFormalInviteLink?: boolean;
  formalInvitation?: { available: boolean; url: string; title: string } | null;
  household?: {
    id: string;
    householdName: string;
    guestGroup: string;
    familySide?: string | null;
    inviteSlug?: string | null;
  } | null;
  earlyRsvp?: {
    id: string;
    responseStatus: SaveTheDateRsvpStatus;
    adultsCount: number;
    childrenCount: number;
    expectedArrivalDate?: string | null;
    guestMessage?: string | null;
    customAnswers?: Array<{ questionId: string; answer: string }>;
    rsvpStage: 'SAVE_THE_DATE';
    respondedAt: string;
  } | null;
  selectedTemplateSlug: string;
  selectedTemplateName: string;
  customizationConfig: SaveTheDateCustomizationConfig;
  publishedUrl: string | null;
  publishedAt: string | null;
}

export interface SaveTheDateAnalyticsPayload {
  cardId: string;
  title: string;
  variantLabel?: string | null;
  hostSide: InvitationHostSide;
  metrics: {
    viewCount: number;
    shareCount: number;
    invitedHouseholds: number;
    totalEarlyResponses: number;
    planningCount: number;
    tentativeCount: number;
    unableCount: number;
    awaitingCount: number;
    expectedAdults: number;
    expectedChildren: number;
    totalExpectedAttendance: number;
    responseRate: number;
    pendingReviewCount: number;
    finalStage: {
      confirmedHouseholds: number;
      confirmedAttendees: number;
    };
  };
  responses: Array<{
    id: string;
    householdId: string | null;
    householdName: string | null;
    familySide: string | null;
    guestGroup: string | null;
    respondentName: string | null;
    respondentPhone: string | null;
    respondentEmail: string | null;
    responseStatus: SaveTheDateRsvpStatus;
    adultsCount: number;
    childrenCount: number;
    expectedArrivalDate: string | null;
    guestMessage: string | null;
    customAnswers: Array<{ questionId: string; answer: string }>;
    rsvpStage: 'SAVE_THE_DATE';
    matchedStatus: 'LINKED' | 'PENDING_REVIEW' | 'MERGED' | 'DISMISSED';
    respondedAt: string;
  }>;
  households: Array<{
    id: string;
    householdName: string;
    familySide: string | null;
    guestGroup: string;
    finalStatus: string;
  }>;
}

export interface SaveTheDateShareHouseholdRow {
  id: string;
  householdName: string;
  primaryContactName: string | null;
  phone: string | null;
  email: string | null;
  familySide: string | null;
  guestGroup: string;
  maxAttendees: number;
  membersCount: number;
  members: Array<{ id: string; fullName: string; isChild: boolean }>;
  shareUrl: string | null;
  whatsappMessage: string | null;
  whatsappUrl: string | null;
  earlyRsvp: {
    id: string;
    responseStatus: SaveTheDateRsvpStatus;
    adultsCount: number;
    childrenCount: number;
    guestMessage: string | null;
    respondedAt: string;
  } | null;
}

export interface SaveTheDateShareHouseholdsPayload {
  cardId: string;
  eventId: string | null;
  isPublished: boolean;
  slug: string | null;
  households: SaveTheDateShareHouseholdRow[];
}

export const EMPTY_SAVE_THE_DATE_FORM: SaveTheDateFormData = {
  eventId: null,
  groomName: '',
  brideName: '',
  hostSide: 'BOTH_FAMILIES',
  coupleNameOrder: 'BRIDE_FIRST',
  variantLabel: '',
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
  rsvpEnabled: false,
  rsvpConfig: { ...DEFAULT_SAVE_THE_DATE_RSVP_CONFIG },
  showFormalInviteLink: false,
};
