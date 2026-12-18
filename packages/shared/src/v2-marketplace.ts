export enum ProviderVerificationStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export enum ProviderListingTier {
  FREE = 'FREE',
  FEATURED = 'FEATURED',
  PRO = 'PRO',
}

export enum MarketplaceEnquiryStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  QUOTED = 'QUOTED',
  SELECTED = 'SELECTED',
  WITHDRAWN = 'WITHDRAWN',
}

export const PROVIDER_SERVICE_CATEGORIES = [
  'Catering',
  'Decoration & Floral',
  'Photography & Cinema',
  'Venue & Mandap',
  'Entertainment & DJ',
  'Mehendi & Bridal Makeup',
  'Transportation & Logistics',
  'Hospitality & Concierge',
  'Invitations & Gifts',
  'Audio, Lighting & Stage',
] as const;

export const MARKETPLACE_LISTING_PLANS = [
  {
    tier: ProviderListingTier.FREE,
    displayName: 'Free Business Listing',
    statusLabel: 'Active (Free Tier)',
    monthlyProposalDisplay: '₹0 / forever',
    features: [
      'Verified business profile page & inquiry inbox',
      'Up to 3 service packages & service cities',
      'Consent-based organizer lead details',
    ],
  },
  {
    tier: ProviderListingTier.FEATURED,
    displayName: 'Featured Placement (Proposed)',
    statusLabel: 'Pending Pricing Approval',
    monthlyProposalDisplay: 'Proposed Commercial Plan',
    features: [
      'Clearly labelled "Sponsored" placement in search',
      'Expanded portfolio gallery & unlimited cities',
      'Independent of Admin KYC verification badge',
    ],
  },
  {
    tier: ProviderListingTier.PRO,
    displayName: 'Pro Studio Suite (Proposed)',
    statusLabel: 'Pending Pricing Approval',
    monthlyProposalDisplay: 'Proposed Commercial Plan',
    features: [
      'Multi-quote comparison templates & priority lead alerts',
      'Agency workspace integration',
      'Independent of Admin KYC verification badge',
    ],
  },
] as const;

/**
 * Ensures trust/KYC verification status is strictly decoupled from paid/sponsored promotion.
 */
export function formatProviderBadgeState(input: {
  verificationStatus: ProviderVerificationStatus | string;
  isSponsored?: boolean;
}) {
  return {
    isVerified: input.verificationStatus === ProviderVerificationStatus.VERIFIED,
    isSponsored: Boolean(input.isSponsored),
    sponsoredLabel: input.isSponsored ? 'Sponsored' : null,
  };
}

export function sanitizeProviderSlug(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
