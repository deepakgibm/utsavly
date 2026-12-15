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
import {
  CollaboratorPermission,
  DEFAULT_WEDDING_FUNCTIONS,
  isValidHttpUrl,
} from '@utsavly/shared';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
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
}

@Module({
  controllers: [FunctionsController],
  providers: [FunctionsService],
  exports: [FunctionsService],
})
export class FunctionsModule {}
