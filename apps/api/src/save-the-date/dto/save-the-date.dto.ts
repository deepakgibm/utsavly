import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Matches,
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
