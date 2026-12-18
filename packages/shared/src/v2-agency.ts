import { CollaboratorPermission } from './index';

export enum OrganizationRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  COORDINATOR = 'COORDINATOR',
  FINANCE = 'FINANCE',
}

export enum OrganizationStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  ARCHIVED = 'ARCHIVED',
}

export enum OrganizationMembershipStatus {
  INVITED = 'INVITED',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  REVOKED = 'REVOKED',
}

export enum AgencyClientStatus {
  PROSPECT = 'PROSPECT',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED',
}

export const CLIENT_PORTAL_SECTIONS = [
  'OVERVIEW',
  'FUNCTIONS',
  'MILESTONES',
  'BUDGET_SUMMARY',
  'RSVP_SUMMARY',
  'VENDORS_PUBLIC',
] as const;

export type ClientPortalSection = (typeof CLIENT_PORTAL_SECTIONS)[number];

export interface OrganizationCapabilities {
  canManageOrganization: boolean;
  canManageMembers: boolean;
  canManageClients: boolean;
  canManageTemplates: boolean;
  canCreateEvents: boolean;
  canAssignEventTeam: boolean;
  canViewAllOrgEvents: boolean;
  canViewFinanceRollup: boolean;
  canManageClientPortal: boolean;
}

const ALL_PERMS: CollaboratorPermission[] = Object.values(CollaboratorPermission);

/**
 * Organization-level capabilities per role.
 * Note: Event-level access for MANAGER / COORDINATOR / FINANCE additionally
 * requires explicit EventMember assignment on the target event.
 */
export function getOrganizationRoleCapabilities(role: OrganizationRole | string): OrganizationCapabilities {
  switch (role) {
    case OrganizationRole.OWNER:
    case OrganizationRole.ADMIN:
      return {
        canManageOrganization: true,
        canManageMembers: true,
        canManageClients: true,
        canManageTemplates: true,
        canCreateEvents: true,
        canAssignEventTeam: true,
        canViewAllOrgEvents: true,
        canViewFinanceRollup: true,
        canManageClientPortal: true,
      };
    case OrganizationRole.MANAGER:
      return {
        canManageOrganization: false,
        canManageMembers: false,
        canManageClients: true,
        canManageTemplates: true,
        canCreateEvents: true,
        canAssignEventTeam: true,
        canViewAllOrgEvents: false,
        canViewFinanceRollup: false,
        canManageClientPortal: true,
      };
    case OrganizationRole.FINANCE:
      return {
        canManageOrganization: false,
        canManageMembers: false,
        canManageClients: false,
        canManageTemplates: false,
        canCreateEvents: false,
        canAssignEventTeam: false,
        canViewAllOrgEvents: false,
        canViewFinanceRollup: true,
        canManageClientPortal: false,
      };
    case OrganizationRole.COORDINATOR:
    default:
      return {
        canManageOrganization: false,
        canManageMembers: false,
        canManageClients: false,
        canManageTemplates: false,
        canCreateEvents: false,
        canAssignEventTeam: false,
        canViewAllOrgEvents: false,
        canViewFinanceRollup: false,
        canManageClientPortal: false,
      };
  }
}

export function getDefaultEventPermissionsForOrgRole(
  role: OrganizationRole | string,
): CollaboratorPermission[] {
  switch (role) {
    case OrganizationRole.OWNER:
    case OrganizationRole.ADMIN:
      return [...ALL_PERMS];
    case OrganizationRole.MANAGER:
      return [
        CollaboratorPermission.MANAGE_GUESTS,
        CollaboratorPermission.MANAGE_FUNCTIONS,
        CollaboratorPermission.MANAGE_TASKS,
        CollaboratorPermission.MANAGE_WISHLIST,
        CollaboratorPermission.VIEW_RSVP_REPORTS,
        CollaboratorPermission.MANAGE_INVITATION,
        CollaboratorPermission.MANAGE_ANNOUNCEMENTS,
        CollaboratorPermission.MANAGE_SETTINGS,
      ];
    case OrganizationRole.FINANCE:
      return [
        CollaboratorPermission.MANAGE_FINANCE,
        CollaboratorPermission.VIEW_RSVP_REPORTS,
      ];
    case OrganizationRole.COORDINATOR:
    default:
      return [
        CollaboratorPermission.MANAGE_FUNCTIONS,
        CollaboratorPermission.MANAGE_TASKS,
        CollaboratorPermission.MANAGE_GUESTS,
        CollaboratorPermission.VIEW_RSVP_REPORTS,
      ];
  }
}

export function sanitizeAgencySlug(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export interface AgencyTemplatePayload {
  functions: Array<{
    title: string;
    description?: string;
    dressCode?: string;
    offsetDays?: number;
    startTime?: string;
    endTime?: string;
  }>;
  checklist: Array<{
    category: string;
    title: string;
    description?: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    offsetDaysBeforeEvent?: number;
  }>;
  budgetLines: Array<{
    category: string;
    itemName: string;
    estimatedInr: number;
    notes?: string;
  }>;
  vendorSlots: Array<{
    category: string;
    vendorName: string;
    quotedInr?: number;
    notes?: string;
  }>;
}
