import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EventOperationalStatus, EventStatus, EventTypeSlug } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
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

export class WizardFunctionInputDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiProperty()
  @IsDateString()
  functionDate!: string;

  @ApiProperty({ example: '18:00' })
  @IsString()
  @MaxLength(20)
  startTime!: string;

  @ApiPropertyOptional({ example: '22:00' })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  endTime?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(160)
  venueName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(500)
  googleMapsUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(160)
  dressCode?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(120)
  dressCodeTitle?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(160)
  dressCodeColors?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(600)
  dressCodeDescription?: string;

  @ApiPropertyOptional()
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  dressCodeImages?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(500)
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  audienceGroups?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(500)
  publishedNotes?: string;
}

export class CreateEventDto {
  @ApiProperty({ enum: EventTypeSlug, default: EventTypeSlug.WEDDING })
  @IsEnum(EventTypeSlug)
  eventType!: EventTypeSlug;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  templateId?: string;

  @ApiProperty({ example: 'Aarav & Meera Wedding' })
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  title!: string;

  @ApiPropertyOptional({ example: 'yashanjali', description: 'Optional custom branded invitation URL slug' })
  @IsString()
  @IsOptional()
  @MaxLength(60)
  slug?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(200)
  subtitle?: string;

  @ApiPropertyOptional({ example: 'Sharma & Patel Families' })
  @IsString()
  @IsOptional()
  @MaxLength(160)
  hostNames?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  honoreePrimaryName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  honoreeSecondaryName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(300)
  familyNames?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  mainEventDate?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({ example: '7:30 PM (Godhuli Vela)' })
  @IsString()
  @IsOptional()
  @MaxLength(60)
  mainWeddingTime?: string;

  @ApiPropertyOptional({ example: 'JLN Marg, Rambagh Circle, Jaipur' })
  @IsString()
  @IsOptional()
  @MaxLength(300)
  venueAddress?: string;

  @ApiPropertyOptional({ default: 'Asia/Kolkata' })
  @IsString()
  @IsOptional()
  @MaxLength(64)
  timezone?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(160)
  primaryVenueName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(600)
  directionsUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(80)
  directionsLabel?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(600)
  directionsNotes?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(600)
  parkingNotes?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(500)
  coverImageUrl?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  themeId?: string;

  @ApiPropertyOptional({ enum: EventOperationalStatus })
  @IsEnum(EventOperationalStatus)
  @IsOptional()
  operationalStatus?: EventOperationalStatus;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(40)
  traditionCode?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(80)
  country?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(80)
  state?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50000)
  @IsOptional()
  estimatedGuests?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(32)
  budgetTier?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  rsvpEnabled?: boolean;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  rsvpDeadline?: string;

  @ApiPropertyOptional({ default: 4 })
  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  defaultMaxGuests?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  allowAdultsChildren?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  attendeeNamesOptional?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  maybeResponseEnabled?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  collectTravelDetails?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  collectAccommodation?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  collectPickupDrop?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  collectDepartureDetails?: boolean;

  @ApiPropertyOptional({ description: 'Per-event guest invitation & RSVP configuration' })
  @IsObject()
  @IsOptional()
  guestExperienceConfig?: Record<string, unknown>;

  @ApiPropertyOptional({ type: [WizardFunctionInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WizardFunctionInputDto)
  @IsOptional()
  functions?: WizardFunctionInputDto[];

  @ApiPropertyOptional({ description: 'Explicit organization workspace ID (Phase 4 Agency Workspace)' })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ description: 'Optional organization client ID' })
  @IsUUID()
  @IsOptional()
  clientId?: string;

  @ApiPropertyOptional({ description: 'Optional assigned lead manager user ID' })
  @IsUUID()
  @IsOptional()
  leadManagerId?: string;
}

export class UpdateEventDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  @IsOptional()
  title?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(60)
  @IsOptional()
  slug?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional()
  subtitle?: string;

  @IsString()
  @MaxLength(160)
  @IsOptional()
  hostNames?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  honoreePrimaryName?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  honoreeSecondaryName?: string;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  familyNames?: string;

  @IsString()
  @MaxLength(2000)
  @IsOptional()
  description?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  mainEventDate?: string | null;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @MaxLength(64)
  @IsOptional()
  timezone?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string;

  @IsString()
  @MaxLength(160)
  @IsOptional()
  primaryVenueName?: string;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  venueAddress?: string;

  @IsString()
  @MaxLength(60)
  @IsOptional()
  mainWeddingTime?: string;

  @IsString()
  @MaxLength(600)
  @IsOptional()
  directionsUrl?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  directionsLabel?: string | null;

  @IsString()
  @MaxLength(600)
  @IsOptional()
  directionsNotes?: string | null;

  @IsString()
  @MaxLength(600)
  @IsOptional()
  parkingNotes?: string | null;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  coverImageUrl?: string;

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

  @IsBoolean()
  @IsOptional()
  allowAdultsChildren?: boolean;

  @IsBoolean()
  @IsOptional()
  attendeeNamesOptional?: boolean;

  @IsBoolean()
  @IsOptional()
  maybeResponseEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  collectTravelDetails?: boolean;

  @IsBoolean()
  @IsOptional()
  collectAccommodation?: boolean;

  @IsBoolean()
  @IsOptional()
  collectPickupDrop?: boolean;

  @IsBoolean()
  @IsOptional()
  collectDepartureDetails?: boolean;

  @IsObject()
  @IsOptional()
  guestExperienceConfig?: Record<string, unknown>;

  @IsString()
  @MaxLength(2000)
  @IsOptional()
  travelNotes?: string;

  @IsString()
  @MaxLength(30)
  @IsOptional()
  guestContactPhone?: string;

  @IsString()
  @MaxLength(120)
  @IsOptional()
  guestContactEmail?: string;

  @IsEnum(EventOperationalStatus)
  @IsOptional()
  operationalStatus?: EventOperationalStatus;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  traditionCode?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  country?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  state?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50000)
  @IsOptional()
  estimatedGuests?: number | null;

  @IsString()
  @MaxLength(32)
  @IsOptional()
  budgetTier?: string | null;
}

export class UpdateEventLifecycleDto {
  @IsEnum(EventOperationalStatus)
  @IsOptional()
  operationalStatus?: EventOperationalStatus;

  @IsString()
  @MaxLength(40)
  @IsOptional()
  traditionCode?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  country?: string | null;

  @IsString()
  @MaxLength(80)
  @IsOptional()
  state?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50000)
  @IsOptional()
  estimatedGuests?: number | null;

  @IsString()
  @MaxLength(32)
  @IsOptional()
  budgetTier?: string | null;
}
