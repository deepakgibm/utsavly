import {
  COUPLE_NAME_ORDERS,
  INVITATION_HOST_SIDES,
  SAVE_THE_DATE_RSVP_STATUSES,
} from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateSaveTheDateDto {
  @IsOptional()
  @IsUUID()
  eventId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  groomName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  brideName?: string;

  @IsOptional()
  @IsIn([...INVITATION_HOST_SIDES])
  hostSide?: string;

  @IsOptional()
  @IsIn([...COUPLE_NAME_ORDERS])
  coupleNameOrder?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  variantLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  introMessage?: string;

  @IsOptional()
  @IsDateString()
  weddingDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  weddingTime?: string;

  @IsOptional()
  @IsBoolean()
  showTime?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  venueName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  venueAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  pinCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  message?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  familyNames?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  contactDetails?: string;

  @IsOptional()
  @IsString()
  @MaxLength(600)
  backgroundMusicUrl?: string;

  @IsOptional()
  @IsUUID()
  selectedTemplateId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  selectedTemplateSlug?: string;

  @IsOptional()
  @IsObject()
  customizationConfig?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  rsvpEnabled?: boolean;

  @IsOptional()
  @IsObject()
  rsvpConfig?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  showFormalInviteLink?: boolean;
}

export class UpdateSaveTheDateDto extends CreateSaveTheDateDto {
  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

  @IsOptional()
  @IsString()
  @MaxLength(64)
  @Matches(/^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])?$/, {
    message: 'Slug must contain only lowercase letters, numbers, and hyphens (3-64 chars)',
  })
  slug?: string;

  @IsOptional()
  @IsBoolean()
  isAutosave?: boolean;
}

export class DuplicateSaveTheDateDto {
  @IsOptional()
  @IsIn([...INVITATION_HOST_SIDES])
  hostSide?: string;

  @IsOptional()
  @IsIn([...COUPLE_NAME_ORDERS])
  coupleNameOrder?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  variantLabel?: string;
}

export class SaveTheDateCustomAnswerDto {
  @IsString()
  @MaxLength(48)
  questionId!: string;

  @IsString()
  @MaxLength(400)
  answer!: string;
}

export class SubmitSaveTheDateRsvpDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  token?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  guestSlug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  respondentName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  respondentPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  respondentEmail?: string;

  @IsIn([...SAVE_THE_DATE_RSVP_STATUSES])
  responseStatus!: (typeof SAVE_THE_DATE_RSVP_STATUSES)[number];

  @IsOptional()
  @IsInt()
  @Min(0)
  adultsCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  childrenCount?: number;

  @IsOptional()
  @IsDateString()
  expectedArrivalDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  guestMessage?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveTheDateCustomAnswerDto)
  customAnswers?: SaveTheDateCustomAnswerDto[];
}

export class MatchSaveTheDateRsvpDto {
  @IsOptional()
  @IsUUID()
  householdId?: string;

  @IsIn(['MERGED', 'DISMISSED'])
  action!: 'MERGED' | 'DISMISSED';
}

export class TrackSaveTheDateMetricDto {
  @IsIn(['view', 'share'])
  kind!: 'view' | 'share';
}

export class PublishSaveTheDateDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  @Matches(/^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])?$/, {
    message: 'Slug must contain only lowercase letters, numbers, and hyphens (3-64 chars)',
  })
  slug?: string;
}

export class SaveTheDateTemplateQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  style?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  color?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  collection?: string;

  @IsOptional()
  @IsIn(['featured', 'popular', 'recent', 'name'])
  sort?: 'featured' | 'popular' | 'recent' | 'name';

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  offset?: string;
}
