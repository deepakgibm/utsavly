import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  EventStatus,
  EventTypeSlug,
  InvitationStatus,
  PlanTier,
  PlatformRole,
  RsvpStatus,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

export class DashboardQueryDto {
  @IsIn(['today', '7d', '30d', '90d', 'all', 'custom'])
  @IsOptional()
  preset?: 'today' | '7d' | '30d' | '90d' | 'all' | 'custom' = '30d';

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug;
}

export class SuperAdminUsersQueryDto extends PaginationQueryDto {
  @IsIn(['ALL', 'ACTIVE', 'SUSPENDED', 'DELETED'])
  @IsOptional()
  status?: 'ALL' | 'ACTIVE' | 'SUSPENDED' | 'DELETED' = 'ALL';

  @IsIn(['ALL', 'LOCAL', 'GOOGLE', 'LOCAL_AND_GOOGLE'])
  @IsOptional()
  provider?: string = 'ALL';

  @IsIn(['ALL', 'USER', 'ADMIN', 'SUPER_ADMIN'])
  @IsOptional()
  role?: string = 'ALL';

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsIn(['createdAt', 'lastLoginAt', 'fullName', 'email'])
  @IsOptional()
  sortBy?: 'createdAt' | 'lastLoginAt' | 'fullName' | 'email' = 'createdAt';

  @IsIn(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class SuperAdminCreateUserDto {
  @ApiProperty({ example: 'priya@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Priya Sharma' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(25)
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ enum: ['LOCAL', 'GOOGLE'] })
  @IsIn(['LOCAL', 'GOOGLE'])
  @IsOptional()
  authMode?: 'LOCAL' | 'GOOGLE' = 'LOCAL';

  @ApiPropertyOptional({ enum: PlanTier })
  @IsEnum(PlanTier)
  @IsOptional()
  planTier?: PlanTier = PlanTier.FREE;

  @ApiPropertyOptional({ enum: [PlatformRole.USER, PlatformRole.ADMIN] })
  @IsIn([PlatformRole.USER, PlatformRole.ADMIN])
  @IsOptional()
  role?: PlatformRole = PlatformRole.USER;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  sendSetupEmail?: boolean = true;
}

export class SuperAdminUpdateUserDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @IsOptional()
  fullName?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MaxLength(25)
  @IsOptional()
  phone?: string | null;

  @IsEnum(PlanTier)
  @IsOptional()
  planTier?: PlanTier;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  subscriptionPlanCode?: string;

  @IsIn([PlatformRole.USER, PlatformRole.ADMIN])
  @IsOptional()
  role?: PlatformRole;

  @IsIn(['ACTIVE', 'SUSPENDED'])
  @IsOptional()
  accountStatus?: 'ACTIVE' | 'SUSPENDED';
}

export class SuspendUserDto {
  @IsBoolean()
  suspend!: boolean;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  reason?: string;

  @IsBoolean()
  @IsOptional()
  unpublishEvents?: boolean = false;
}

export class DeleteUserDto {
  @IsBoolean()
  @IsOptional()
  archiveOwnedEvents?: boolean = false;

  @IsBoolean()
  @IsOptional()
  deleteFirebaseAccount?: boolean = false;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  reason?: string;
}

export class SuperAdminEventsQueryDto extends PaginationQueryDto {
  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug;

  @IsEnum(EventStatus)
  @IsOptional()
  status?: EventStatus;

  @IsUUID()
  @IsOptional()
  ownerId?: string;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  includeDeleted?: boolean = false;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsIn(['createdAt', 'startDate', 'mainEventDate', 'title'])
  @IsOptional()
  sortBy?: 'createdAt' | 'startDate' | 'mainEventDate' | 'title' = 'createdAt';

  @IsIn(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class SuperAdminCreateEventDto {
  @IsUUID()
  ownerId!: string;

  @IsEnum(EventTypeSlug)
  eventType!: EventTypeSlug;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  subtitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  slug?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  honoreePrimaryName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  honoreeSecondaryName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(180)
  hostNames?: string;

  @IsDateString()
  @IsOptional()
  mainEventDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  mainWeddingTime?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  primaryVenueName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  venueAddress?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  directionsUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @IsEnum(EventStatus)
  @IsOptional()
  status?: EventStatus = EventStatus.DRAFT;

  @IsBoolean()
  @IsOptional()
  rsvpEnabled?: boolean = true;

  @IsBoolean()
  @IsOptional()
  bypassPlanLimit?: boolean = true;
}

export class SuperAdminUpdateEventDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  subtitle?: string | null;

  @IsEnum(EventTypeSlug)
  @IsOptional()
  eventType?: EventTypeSlug;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  slug?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  honoreePrimaryName?: string | null;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  honoreeSecondaryName?: string | null;

  @IsString()
  @MaxLength(180)
  @IsOptional()
  hostNames?: string | null;

  @IsDateString()
  @IsOptional()
  mainEventDate?: string | null;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  mainWeddingTime?: string | null;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string | null;

  @IsString()
  @MaxLength(160)
  @IsOptional()
  primaryVenueName?: string | null;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  venueAddress?: string | null;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string | null;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  directionsUrl?: string | null;

  @IsString()
  @MaxLength(120)
  @IsOptional()
  directionsLabel?: string | null;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  directionsNotes?: string | null;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  parkingNotes?: string | null;

  @IsString()
  @MaxLength(2000)
  @IsOptional()
  description?: string | null;

  @IsEnum(EventStatus)
  @IsOptional()
  status?: EventStatus;

  @IsBoolean()
  @IsOptional()
  rsvpEnabled?: boolean;

  @IsDateString()
  @IsOptional()
  rsvpDeadline?: string | null;

  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  defaultMaxGuests?: number;

  @IsObject()
  @IsOptional()
  guestExperienceConfig?: Record<string, unknown>;

  @IsUUID()
  @IsOptional()
  transferOwnerId?: string;
}

export class SuperAdminEventStatusDto {
  @IsEnum(EventStatus)
  status!: EventStatus;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  reason?: string;
}

export class SuperAdminEventFunctionDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  description?: string;

  @IsDateString()
  functionDate!: string;

  @IsString()
  @MaxLength(20)
  startTime!: string;

  @IsString()
  @MaxLength(20)
  @IsOptional()
  endTime?: string;

  @IsString()
  @MaxLength(160)
  @IsOptional()
  venueName?: string;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  address?: string;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  googleMapsUrl?: string;

  @IsString()
  @MaxLength(160)
  @IsOptional()
  dressCode?: string;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}

export class SuperAdminUpdateDesignDto {
  @IsUUID()
  @IsOptional()
  themeId?: string;

  @IsString()
  @MaxLength(220)
  @IsOptional()
  headline?: string;

  @IsString()
  @MaxLength(240)
  @IsOptional()
  subheadline?: string;

  @IsString()
  @MaxLength(3000)
  @IsOptional()
  storyText?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional()
  coupleHashtag?: string;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @IsObject()
  @IsOptional()
  customConfig?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  envelopeConfig?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  hinduCardConfig?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  heroConfig?: Record<string, unknown>;
}

export class SuperAdminInvitationsQueryDto extends PaginationQueryDto {
  @IsUUID()
  @IsOptional()
  eventId?: string;

  @IsEnum(InvitationStatus)
  @IsOptional()
  invitationStatus?: InvitationStatus;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  revokedOnly?: boolean;
}

export class SuperAdminGuestMemberDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;

  @IsBoolean()
  @IsOptional()
  isChild?: boolean = false;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  relationship?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional()
  dietaryNotes?: string;
}

export class SuperAdminCreateGuestDto {
  @IsUUID()
  eventId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(140)
  householdName!: string;

  @IsString()
  @MaxLength(120)
  @IsOptional()
  primaryContactName?: string;

  @IsString()
  @MaxLength(30)
  @IsOptional()
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  familySide?: string;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  guestGroup?: string;

  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  maxAttendees?: number = 4;

  @IsString()
  @MaxLength(60)
  @IsOptional()
  inviteSlug?: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  internalNotes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SuperAdminGuestMemberDto)
  @IsOptional()
  members?: SuperAdminGuestMemberDto[];
}

export class SuperAdminUpdateGuestDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  householdName?: string;

  @IsString()
  @MaxLength(120)
  @IsOptional()
  primaryContactName?: string | null;

  @IsString()
  @MaxLength(30)
  @IsOptional()
  phone?: string | null;

  @IsEmail()
  @IsOptional()
  email?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  familySide?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  guestGroup?: string | null;

  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  maxAttendees?: number;

  @IsString()
  @MaxLength(60)
  @IsOptional()
  inviteSlug?: string | null;

  @IsEnum(InvitationStatus)
  @IsOptional()
  invitationStatus?: InvitationStatus;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  internalNotes?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SuperAdminGuestMemberDto)
  @IsOptional()
  members?: SuperAdminGuestMemberDto[];
}

export class SuperAdminRsvpsQueryDto extends PaginationQueryDto {
  @IsUUID()
  @IsOptional()
  eventId?: string;

  @IsEnum(RsvpStatus)
  @IsOptional()
  status?: RsvpStatus;

  @IsIn(['respondedAt', 'updatedAt', 'adultsCount'])
  @IsOptional()
  sortBy?: 'respondedAt' | 'updatedAt' | 'adultsCount' = 'updatedAt';

  @IsIn(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class SuperAdminUpdateRsvpDto {
  @IsEnum(RsvpStatus)
  status!: RsvpStatus;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  adultsCount?: number;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  childrenCount?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  attendeeNames?: string[];

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  guestMessage?: string | null;

  @IsDateString()
  @IsOptional()
  arrivalDate?: string | null;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  arrivalTime?: string | null;

  @IsString()
  @MaxLength(400)
  @IsOptional()
  travelNote?: string | null;

  @IsArray()
  @IsOptional()
  travelGroups?: unknown[];

  @IsDateString()
  @IsOptional()
  departureDate?: string | null;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  departureTime?: string | null;

  @IsString()
  @MaxLength(60)
  @IsOptional()
  departureMode?: string | null;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  departureAssistance?: string | null;

  @IsBoolean()
  @IsOptional()
  needsAccommodation?: boolean;

  @IsDateString()
  @IsOptional()
  checkInDate?: string | null;

  @IsDateString()
  @IsOptional()
  checkOutDate?: string | null;

  @IsBoolean()
  @IsOptional()
  needsPickup?: boolean;

  @IsBoolean()
  @IsOptional()
  needsDrop?: boolean;

  @IsString()
  @MaxLength(200)
  @IsOptional()
  pickupLocation?: string | null;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  hospitalityNotes?: string | null;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  specialArrangements?: string | null;
}

export class SuperAdminTravelQueryDto extends PaginationQueryDto {
  @IsUUID()
  @IsOptional()
  eventId?: string;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  needsAccommodation?: boolean;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  needsPickup?: boolean;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  needsDrop?: boolean;

  @IsDateString()
  @IsOptional()
  arrivalDate?: string;
}

export class SuperAdminAuditQueryDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  action?: string;

  @IsString()
  @IsOptional()
  entityType?: string;

  @IsUUID()
  @IsOptional()
  actorUserId?: string;

  @IsUUID()
  @IsOptional()
  eventId?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;
}

export class UpdatePlatformSettingsDto {
  @IsObject()
  settings!: Record<string, unknown>;
}

export class UpdatePlanConfigDto {
  @IsString()
  @MaxLength(80)
  @IsOptional()
  displayName?: string;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  description?: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  @IsOptional()
  maxActiveEvents?: number;

  @IsInt()
  @Min(1)
  @Max(100000)
  @IsOptional()
  maxHouseholdsPerEvent?: number;

  @IsInt()
  @Min(0)
  @Max(500)
  @IsOptional()
  maxCollaborators?: number;

  @IsInt()
  @Min(1)
  @Max(100000)
  @IsOptional()
  maxMediaStorageMb?: number;

  @IsBoolean()
  @IsOptional()
  allowPremiumThemes?: boolean;

  @IsBoolean()
  @IsOptional()
  allowCustomSlug?: boolean;

  @IsBoolean()
  @IsOptional()
  allowAdvancedReports?: boolean;
}

export class UpdateAbuseReportStatusDto {
  @IsIn(['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'])
  status!: string;
}
