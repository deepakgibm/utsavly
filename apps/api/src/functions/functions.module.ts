import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventVendorStatus, Prisma, RequirementStatus } from '@prisma/client';
import {
  CollaboratorPermission,
  DEFAULT_WEDDING_FUNCTIONS,
  getSuggestedRequirementsForFunction,
  isValidHttpUrl,
} from '@utsavly/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import * as crypto from 'crypto';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

class CreateFunctionDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @IsDateString()
  functionDate!: string;

  @IsString()
  @MaxLength(20)
  startTime!: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  endTime?: string;

  @IsUUID()
  @IsOptional()
  venueId?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  venueName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  address?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  googleMapsUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  dressCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  dressCodeTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  dressCodeColors?: string;

  @IsString()
  @IsOptional()
  @MaxLength(600)
  dressCodeDescription?: string;

  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @IsOptional()
  dressCodeImages?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  imageUrl?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  audienceGroups?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  publishedNotes?: string;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;
}

class UpdateFunctionDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @IsDateString()
  @IsOptional()
  functionDate?: string;

  @IsString()
  @MaxLength(20)
  @IsOptional()
  startTime?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  endTime?: string;

  @IsUUID()
  @IsOptional()
  venueId?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  venueName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  address?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  googleMapsUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  dressCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  dressCodeTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  dressCodeColors?: string;

  @IsString()
  @IsOptional()
  @MaxLength(600)
  dressCodeDescription?: string;

  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @IsOptional()
  dressCodeImages?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  imageUrl?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  audienceGroups?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  publishedNotes?: string;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;
}

class CreateRequirementDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @IsEnum(RequirementStatus)
  @IsOptional()
  status?: RequirementStatus;

  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  estimatedCost?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(3)
  currency?: string;

  @IsUUID()
  @IsOptional()
  eventVendorId?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}

class UpdateRequirementDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsOptional()
  category?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string | null;

  @IsEnum(RequirementStatus)
  @IsOptional()
  status?: RequirementStatus;

  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  estimatedCost?: number | null;

  @IsUUID()
  @IsOptional()
  eventVendorId?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string | null;
}

@Injectable()
export class FunctionsService {
  constructor(private readonly prisma: PrismaService) {}

  list(eventId: string) {
    return this.prisma.eventFunction.findMany({
      where: { eventId, deletedAt: null },
      include: { venue: true },
      orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  async create(eventId: string, dto: CreateFunctionDto) {
    if (dto.googleMapsUrl?.trim() && !isValidHttpUrl(dto.googleMapsUrl)) {
      throw new BadRequestException(
        'Please provide a valid Google Maps URL starting with http:// or https://.',
      );
    }
    const maxSort = await this.prisma.eventFunction.aggregate({
      where: { eventId, deletedAt: null },
      _max: { sortOrder: true },
    });

    return this.prisma.eventFunction.create({
      data: {
        eventId,
        venueId: dto.venueId || null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        functionDate: new Date(dto.functionDate),
        startTime: dto.startTime,
        endTime: dto.endTime || null,
        venueName: dto.venueName?.trim() || null,
        address: dto.address?.trim() || null,
        googleMapsUrl: dto.googleMapsUrl?.trim() || null,
        dressCode: dto.dressCode?.trim() || null,
        dressCodeTitle: dto.dressCodeTitle?.trim() || dto.dressCode?.trim() || null,
        dressCodeColors: dto.dressCodeColors?.trim() || null,
        dressCodeDescription: dto.dressCodeDescription?.trim() || null,
        dressCodeImages: Array.isArray(dto.dressCodeImages)
          ? dto.dressCodeImages.map((u) => u.trim()).filter(Boolean).slice(0, 6)
          : [],
        imageUrl: dto.imageUrl?.trim() || null,
        audienceGroups: dto.audienceGroups || [],
        publishedNotes: dto.publishedNotes?.trim() || null,
        isPublished: dto.isPublished ?? true,
        sortOrder: dto.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
      },
    });
  }

  async addWeddingPresets(eventId: string) {
    const event = await this.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    const existingCount = await this.prisma.eventFunction.count({
      where: { eventId, deletedAt: null },
    });
    const created: unknown[] = [];
    for (let i = 0; i < DEFAULT_WEDDING_FUNCTIONS.length; i++) {
      const fn = DEFAULT_WEDDING_FUNCTIONS[i];
      const date = new Date(event.startDate.getTime() + fn.offsetDays * 24 * 60 * 60 * 1000);
      created.push(
        await this.prisma.eventFunction.create({
          data: {
            eventId,
            title: fn.title,
            description: fn.description,
            functionDate: date,
            startTime: fn.startTime,
            endTime: fn.endTime,
            venueName: event.primaryVenueName || null,
            dressCode: fn.dressCode,
            sortOrder: existingCount + i + 1,
          },
        }),
      );
    }
    return created;
  }

  async update(eventId: string, functionId: string, dto: UpdateFunctionDto) {
    if (dto.googleMapsUrl !== undefined && dto.googleMapsUrl?.trim()) {
      if (!isValidHttpUrl(dto.googleMapsUrl)) {
        throw new BadRequestException(
          'Please provide a valid Google Maps URL starting with http:// or https://.',
        );
      }
    }
    const existing = await this.prisma.eventFunction.findFirst({
      where: { id: functionId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Function not found');

    return this.prisma.eventFunction.update({
      where: { id: functionId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.functionDate !== undefined ? { functionDate: new Date(dto.functionDate) } : {}),
        ...(dto.startTime !== undefined ? { startTime: dto.startTime } : {}),
        ...(dto.endTime !== undefined ? { endTime: dto.endTime || null } : {}),
        ...(dto.venueId !== undefined ? { venueId: dto.venueId } : {}),
        ...(dto.venueName !== undefined ? { venueName: dto.venueName?.trim() || null } : {}),
        ...(dto.address !== undefined ? { address: dto.address?.trim() || null } : {}),
        ...(dto.googleMapsUrl !== undefined
          ? { googleMapsUrl: dto.googleMapsUrl?.trim() || null }
          : {}),
        ...(dto.dressCode !== undefined ? { dressCode: dto.dressCode?.trim() || null } : {}),
        ...(dto.dressCodeTitle !== undefined
          ? { dressCodeTitle: dto.dressCodeTitle?.trim() || null }
          : {}),
        ...(dto.dressCodeColors !== undefined
          ? { dressCodeColors: dto.dressCodeColors?.trim() || null }
          : {}),
        ...(dto.dressCodeDescription !== undefined
          ? { dressCodeDescription: dto.dressCodeDescription?.trim() || null }
          : {}),
        ...(dto.dressCodeImages !== undefined
          ? {
              dressCodeImages: Array.isArray(dto.dressCodeImages)
                ? dto.dressCodeImages.map((u) => u.trim()).filter(Boolean).slice(0, 6)
                : [],
            }
          : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl?.trim() || null } : {}),
        ...(dto.audienceGroups !== undefined ? { audienceGroups: dto.audienceGroups } : {}),
        ...(dto.publishedNotes !== undefined
          ? { publishedNotes: dto.publishedNotes?.trim() || null }
          : {}),
        ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
  }

  async remove(eventId: string, functionId: string) {
    const existing = await this.prisma.eventFunction.findFirst({
      where: { id: functionId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Function not found');

    await this.prisma.eventFunction.update({
      where: { id: functionId },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }

  private async assertFunctionAndVendor(
    eventId: string,
    functionId: string,
    vendorId?: string | null,
  ) {
    const fn = await this.prisma.eventFunction.findFirst({
      where: { id: functionId, eventId, deletedAt: null },
    });
    if (!fn) throw new NotFoundException('Function not found');
    if (vendorId) {
      const v = await this.prisma.eventVendor.findFirst({
        where: { id: vendorId, eventId, deletedAt: null },
        select: { id: true },
      });
      if (!v) throw new BadRequestException('Selected vendor does not belong to this event');
    }
    return fn;
  }

  async listRequirements(eventId: string, functionId: string) {
    await this.assertFunctionAndVendor(eventId, functionId);
    const items = await this.prisma.functionRequirement.findMany({
      where: { eventId, eventFunctionId: functionId },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return items.map((r) => ({
      ...r,
      estimatedCost: r.estimatedCost ? Number(r.estimatedCost) : null,
    }));
  }

  async createRequirement(eventId: string, functionId: string, dto: CreateRequirementDto) {
    await this.assertFunctionAndVendor(eventId, functionId, dto.eventVendorId);
    const count = await this.prisma.functionRequirement.count({
      where: { eventId, eventFunctionId: functionId },
    });
    const created = await this.prisma.functionRequirement.create({
      data: {
        id: crypto.randomUUID(),
        eventId,
        eventFunctionId: functionId,
        eventVendorId: dto.eventVendorId || null,
        category: dto.category.trim(),
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        status: dto.status ?? RequirementStatus.NOT_STARTED,
        isRequired: dto.isRequired ?? true,
        estimatedCost:
          dto.estimatedCost !== undefined && dto.estimatedCost !== null
            ? new Prisma.Decimal(dto.estimatedCost.toFixed(2))
            : null,
        currency: (dto.currency || 'INR').toUpperCase(),
        notes: dto.notes?.trim() || null,
        sortOrder: count + 1,
      },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
      },
    });
    return {
      ...created,
      estimatedCost: created.estimatedCost ? Number(created.estimatedCost) : null,
    };
  }

  async seedSuggestedRequirements(eventId: string, functionId: string) {
    const fn = await this.assertFunctionAndVendor(eventId, functionId);
    const existing = await this.prisma.functionRequirement.findMany({
      where: { eventId, eventFunctionId: functionId },
      select: { title: true },
    });
    const existingTitles = new Set(existing.map((e) => e.title.trim().toLowerCase()));
    const suggestions = getSuggestedRequirementsForFunction(fn.title).filter(
      (s) => !existingTitles.has(s.title.trim().toLowerCase()),
    );
    let order = existing.length;
    if (suggestions.length > 0) {
      await this.prisma.functionRequirement.createMany({
        data: suggestions.map((s) => ({
          id: crypto.randomUUID(),
          eventId,
          eventFunctionId: functionId,
          category: s.category,
          title: s.title,
          status: RequirementStatus.NOT_STARTED,
          isRequired: s.isRequired,
          currency: 'INR',
          sortOrder: ++order,
        })),
      });
    }
    return this.listRequirements(eventId, functionId);
  }

  async updateRequirement(
    eventId: string,
    functionId: string,
    reqId: string,
    dto: UpdateRequirementDto,
  ) {
    await this.assertFunctionAndVendor(eventId, functionId, dto.eventVendorId);
    const existing = await this.prisma.functionRequirement.findFirst({
      where: { id: reqId, eventId, eventFunctionId: functionId },
    });
    if (!existing) throw new NotFoundException('Requirement not found');

    const updated = await this.prisma.functionRequirement.update({
      where: { id: reqId },
      data: {
        ...(dto.category !== undefined ? { category: dto.category.trim() } : {}),
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.isRequired !== undefined ? { isRequired: dto.isRequired } : {}),
        ...(dto.estimatedCost !== undefined
          ? {
              estimatedCost:
                dto.estimatedCost !== null
                  ? new Prisma.Decimal(dto.estimatedCost.toFixed(2))
                  : null,
            }
          : {}),
        ...(dto.eventVendorId !== undefined ? { eventVendorId: dto.eventVendorId } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
      },
      include: {
        eventVendor: { select: { id: true, vendorName: true, category: true, status: true } },
      },
    });
    return {
      ...updated,
      estimatedCost: updated.estimatedCost ? Number(updated.estimatedCost) : null,
    };
  }

  async deleteRequirement(eventId: string, functionId: string, reqId: string) {
    const existing = await this.prisma.functionRequirement.findFirst({
      where: { id: reqId, eventId, eventFunctionId: functionId },
    });
    if (!existing) throw new NotFoundException('Requirement not found');
    await this.prisma.functionRequirement.delete({ where: { id: reqId } });
    return { deleted: true };
  }
}

@ApiTags('Functions')
@Controller('events/:eventId/functions')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class FunctionsController {
  constructor(private readonly functionsService: FunctionsService) {}

  @Get()
  @ApiOperation({ summary: 'List all functions for an event chronologically' })
  list(@Param('eventId') eventId: string) {
    return this.functionsService.list(eventId);
  }

  @Post()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Create a function or ceremony' })
  create(@Param('eventId') eventId: string, @Body() dto: CreateFunctionDto) {
    return this.functionsService.create(eventId, dto);
  }

  @Post('presets/wedding')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Add default wedding function presets (Haldi, Mehendi, Sangeet, Wedding, Reception)' })
  addPresets(@Param('eventId') eventId: string) {
    return this.functionsService.addWeddingPresets(eventId);
  }

  @Patch(':functionId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Update a function' })
  update(
    @Param('eventId') eventId: string,
    @Param('functionId') functionId: string,
    @Body() dto: UpdateFunctionDto,
  ) {
    return this.functionsService.update(eventId, functionId, dto);
  }

  @Delete(':functionId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Delete a function' })
  remove(@Param('eventId') eventId: string, @Param('functionId') functionId: string) {
    return this.functionsService.remove(eventId, functionId);
  }

  @Get(':functionId/requirements')
  @ApiOperation({ summary: 'List private operational requirements for a function' })
  listRequirements(@Param('eventId') eventId: string, @Param('functionId') functionId: string) {
    return this.functionsService.listRequirements(eventId, functionId);
  }

  @Post(':functionId/requirements')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Add an operational requirement to a function' })
  createRequirement(
    @Param('eventId') eventId: string,
    @Param('functionId') functionId: string,
    @Body() dto: CreateRequirementDto,
  ) {
    return this.functionsService.createRequirement(eventId, functionId, dto);
  }

  @Post(':functionId/requirements/seed')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Seed suggested operational requirements based on function type' })
  seedRequirements(@Param('eventId') eventId: string, @Param('functionId') functionId: string) {
    return this.functionsService.seedSuggestedRequirements(eventId, functionId);
  }

  @Patch(':functionId/requirements/:reqId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Update a private function requirement' })
  updateRequirement(
    @Param('eventId') eventId: string,
    @Param('functionId') functionId: string,
    @Param('reqId') reqId: string,
    @Body() dto: UpdateRequirementDto,
  ) {
    return this.functionsService.updateRequirement(eventId, functionId, reqId, dto);
  }

  @Delete(':functionId/requirements/:reqId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Delete a private function requirement' })
  deleteRequirement(
    @Param('eventId') eventId: string,
    @Param('functionId') functionId: string,
    @Param('reqId') reqId: string,
  ) {
    return this.functionsService.deleteRequirement(eventId, functionId, reqId);
  }
}

@Module({
  controllers: [FunctionsController],
  providers: [FunctionsService],
  exports: [FunctionsService],
})
export class FunctionsModule {}
