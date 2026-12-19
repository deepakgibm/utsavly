export const LEAD_TYPE_VALUES = [
  'GENERAL',
  'DEMO_REQUEST',
  'CUSTOM_INVITATION',
  'PARTNER',
  'PLANNING_RESOURCE',
] as const;
export type LeadTypeValue = (typeof LEAD_TYPE_VALUES)[number];

export const LEAD_CUSTOMER_TYPE_VALUES = [
  'INDIVIDUAL',
  'FAMILY',
  'WEDDING_PLANNER',
  'EVENT_COMPANY',
  'INVITATION_DESIGNER',
  'VENDOR',
  'OTHER',
] as const;
export type LeadCustomerTypeValue = (typeof LEAD_CUSTOMER_TYPE_VALUES)[number];

export const LEAD_STATUS_VALUES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL_SENT',
  'WON',
  'LOST',
] as const;
export type LeadStatusValue = (typeof LEAD_STATUS_VALUES)[number];

export const LEAD_CONVERSION_VALUES = [
  'NOT_CONVERTED',
  'REGISTERED',
  'ACTIVE_HOST',
  'PAID_CUSTOMER',
] as const;
export type LeadConversionValue = (typeof LEAD_CONVERSION_VALUES)[number];

export const LEAD_TYPE_LABELS: Record<LeadTypeValue, string> = {
  GENERAL: 'General Enquiry',
  DEMO_REQUEST: 'Demo Request',
  CUSTOM_INVITATION: 'Custom Invitation Quote',
  PARTNER: 'Partner Enquiry',
  PLANNING_RESOURCE: 'Planning Guide / Resource',
};

export const LEAD_CUSTOMER_LABELS: Record<LeadCustomerTypeValue, string> = {
  INDIVIDUAL: 'Individual',
  FAMILY: 'Family Host',
  WEDDING_PLANNER: 'Wedding Planner',
  EVENT_COMPANY: 'Event Company',
  INVITATION_DESIGNER: 'Invitation Designer',
  VENDOR: 'Service Provider',
  OTHER: 'Other',
};

export const LEAD_STATUS_LABELS: Record<LeadStatusValue, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  PROPOSAL_SENT: 'Proposal Sent',
  WON: 'Won',
  LOST: 'Lost',
};

export const LEAD_CONVERSION_LABELS: Record<LeadConversionValue, string> = {
  NOT_CONVERTED: 'Not Converted',
  REGISTERED: 'Registered Host',
  ACTIVE_HOST: 'Active Host',
  PAID_CUSTOMER: 'Paid Customer',
};

export const CAMPAIGN_LANDING_SLUGS = [
  'digital-wedding-invitations',
  'wedding-rsvp-management',
  'wedding-guest-management',
  'indian-wedding-invitations',
  'wedding-planners',
  'event-management-companies',
] as const;
export type CampaignLandingSlug = (typeof CAMPAIGN_LANDING_SLUGS)[number];
