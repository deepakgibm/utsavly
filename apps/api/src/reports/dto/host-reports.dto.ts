import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InvitationStatus, RsvpStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const HOST_REPORT_TYPES = [
  'COMPLETE',
  'SUMMARY',
  'MASTER_GUEST_LIST',
  'RSVP',
  'FUNCTION_ATTENDANCE',
  'TRAVEL',
  'HOSPITALITY',
  'PENDING_RSVP',
  'DECLINED_RSVP',
  'BUDGET_AND_EXPENSES',
  'CUSTOM',
] as const;

export type HostReportType = (typeof HOST_REPORT_TYPES)[number];

export const EXPORT_FORMATS = ['xlsx', 'pdf', 'csv'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export class HostReportFiltersDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  functionId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  guestName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  familyName?: string;

  @IsOptional()
  @IsEnum(RsvpStatus)
  rsvpStatus?: RsvpStatus;

  @IsOptional()
  @IsEnum(InvitationStatus)
  invitationStatus?: InvitationStatus;

  @IsOptional()
  @IsDateString()
  rsvpFrom?: string;

  @IsOptional()
  @IsDateString()
  rsvpTo?: string;

  @IsOptional()
  @IsDateString()
  arrivalFrom?: string;

  @IsOptional()
  @IsDateString()
  arrivalTo?: string;

  @IsOptional()
  @IsIn(['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'OTHER'])
  transportMode?: 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAR' | 'OTHER';

  @IsOptional()
  @IsBoolean()
  pickupRequired?: boolean;

  @IsOptional()
  @IsBoolean()
  accommodationRequired?: boolean;
}

export class HostReportPreviewDto {
  @ApiProperty({ description: 'Event UUID or "all" for all authorised events' })
  @IsString()
  @MaxLength(64)
  eventId!: string;

  @ApiProperty({ enum: HOST_REPORT_TYPES })
  @IsIn(HOST_REPORT_TYPES)
  reportType!: HostReportType;

  @ApiPropertyOptional({ type: HostReportFiltersDto })
  @ValidateNested()
  @Type(() => HostReportFiltersDto)
  @IsOptional()
  filters?: HostReportFiltersDto;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  selectedColumns?: string[];

  @IsOptional()
  @IsBoolean()
  includeContactDetails?: boolean = true;

  @IsOptional()
  @IsBoolean()
  includeInviteLinks?: boolean = false;

  @IsOptional()
  @IsIn(['householdName', 'rsvpStatus', 'arrivalDate', 'arrivalTime', 'respondedAt', 'updatedAt'])
  sortBy?: 'householdName' | 'rsvpStatus' | 'arrivalDate' | 'arrivalTime' | 'respondedAt' | 'updatedAt' =
    'householdName';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'asc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  previewLimit?: number = 50;
}

export class HostReportExportDto {
  @ApiProperty({ description: 'Event UUID or "all" for all authorised events' })
  @IsString()
  @MaxLength(64)
  eventId!: string;

  @ApiProperty({ enum: HOST_REPORT_TYPES, isArray: true })
  @IsArray()
  @IsIn(HOST_REPORT_TYPES, { each: true })
  reportTypes!: HostReportType[];

  @ApiProperty({ enum: EXPORT_FORMATS })
  @IsIn(EXPORT_FORMATS)
  format!: ExportFormat;

  @ApiPropertyOptional({ enum: ['filtered', 'all'] })
  @IsIn(['filtered', 'all'])
  @IsOptional()
  scope?: 'filtered' | 'all' = 'filtered';

  @ApiPropertyOptional({ type: HostReportFiltersDto })
  @ValidateNested()
  @Type(() => HostReportFiltersDto)
  @IsOptional()
  filters?: HostReportFiltersDto;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  selectedColumns?: string[];

  @IsOptional()
  @IsBoolean()
  includeContactDetails?: boolean = true;

  @IsOptional()
  @IsBoolean()
  includeInviteLinks?: boolean = false;

  @IsOptional()
  @IsIn(['householdName', 'rsvpStatus', 'arrivalDate', 'arrivalTime', 'respondedAt', 'updatedAt'])
  sortBy?: 'householdName' | 'rsvpStatus' | 'arrivalDate' | 'arrivalTime' | 'respondedAt' | 'updatedAt' =
    'householdName';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'asc';
}
