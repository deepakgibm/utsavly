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
import { CollaboratorPermission, isValidHttpUrl } from '@utsavly/shared';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

class VenueDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(300)
  addressLine!: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  state?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  postalCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  country?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  googleMapsUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  landmark?: string;

  @IsString()
  @IsOptional()
  @MaxLength(400)
  parkingNotes?: string;
}

@Injectable()
export class VenuesService {
  constructor(private readonly prisma: PrismaService) {}

  list(eventId: string) {
    return this.prisma.venue.findMany({
      where: { eventId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(eventId: string, dto: VenueDto) {
    if (dto.googleMapsUrl?.trim() && !isValidHttpUrl(dto.googleMapsUrl)) {
      throw new BadRequestException(
        'Please provide a valid Google Maps URL starting with http:// or https://.',
      );
    }
    return this.prisma.venue.create({
      data: {
        eventId,
        name: dto.name.trim(),
        addressLine: dto.addressLine.trim(),
        city: dto.city?.trim() || null,
        state: dto.state?.trim() || null,
        postalCode: dto.postalCode?.trim() || null,
        country: dto.country?.trim() || 'India',
        googleMapsUrl: dto.googleMapsUrl?.trim() || null,
        landmark: dto.landmark?.trim() || null,
        parkingNotes: dto.parkingNotes?.trim() || null,
      },
    });
  }

  async update(eventId: string, venueId: string, dto: Partial<VenueDto>) {
    if (dto.googleMapsUrl !== undefined && dto.googleMapsUrl?.trim()) {
      if (!isValidHttpUrl(dto.googleMapsUrl)) {
        throw new BadRequestException(
          'Please provide a valid Google Maps URL starting with http:// or https://.',
        );
      }
    }
    const existing = await this.prisma.venue.findFirst({
      where: { id: venueId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Venue not found');
    return this.prisma.venue.update({
      where: { id: venueId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.addressLine !== undefined ? { addressLine: dto.addressLine.trim() } : {}),
        ...(dto.city !== undefined ? { city: dto.city?.trim() || null } : {}),
        ...(dto.state !== undefined ? { state: dto.state?.trim() || null } : {}),
        ...(dto.postalCode !== undefined ? { postalCode: dto.postalCode?.trim() || null } : {}),
        ...(dto.country !== undefined ? { country: dto.country?.trim() || null } : {}),
        ...(dto.googleMapsUrl !== undefined ? { googleMapsUrl: dto.googleMapsUrl?.trim() || null } : {}),
        ...(dto.landmark !== undefined ? { landmark: dto.landmark?.trim() || null } : {}),
        ...(dto.parkingNotes !== undefined ? { parkingNotes: dto.parkingNotes?.trim() || null } : {}),
      },
    });
  }

  async remove(eventId: string, venueId: string) {
    const existing = await this.prisma.venue.findFirst({
      where: { id: venueId, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Venue not found');
    await this.prisma.venue.update({
      where: { id: venueId },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }
}

@ApiTags('Venues')
@Controller('events/:eventId/venues')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @Get()
  @ApiOperation({ summary: 'List event venues' })
  list(@Param('eventId') eventId: string) {
    return this.venuesService.list(eventId);
  }

  @Post()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Create a venue' })
  create(@Param('eventId') eventId: string, @Body() dto: VenueDto) {
    return this.venuesService.create(eventId, dto);
  }

  @Patch(':venueId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Update a venue' })
  update(
    @Param('eventId') eventId: string,
    @Param('venueId') venueId: string,
    @Body() dto: Partial<VenueDto>,
  ) {
    return this.venuesService.update(eventId, venueId, dto);
  }

  @Delete(':venueId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_FUNCTIONS)
  @ApiOperation({ summary: 'Remove a venue' })
  remove(@Param('eventId') eventId: string, @Param('venueId') venueId: string) {
    return this.venuesService.remove(eventId, venueId);
  }
}

@Module({
  controllers: [VenuesController],
  providers: [VenuesService],
})
export class VenuesModule {}
