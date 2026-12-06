import {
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
import { CollaboratorPermission } from '@utsavly/shared';
import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

class AnnouncementDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(2000)
  message!: string;

  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @IsBoolean()
  @IsOptional()
  notifyGuestsByEmail?: boolean;
}

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  list(eventId: string) {
    return this.prisma.announcement.findMany({
      where: { eventId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(eventId: string, dto: AnnouncementDto) {
    const isPublished = dto.isPublished ?? true;
    const created = await this.prisma.announcement.create({
      data: {
        eventId,
        title: dto.title.trim(),
        message: dto.message.trim(),
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
    });

    if (isPublished && dto.notifyGuestsByEmail) {
      const households = await this.prisma.guestHousehold.findMany({
        where: {
          eventId,
          deletedAt: null,
          email: { not: null },
          emailConsent: true,
        },
        select: { id: true, email: true },
      });
      for (const h of households) {
        if (!h.email) continue;
        await this.notifications.sendEmail({
          eventId,
          householdId: h.id,
          to: h.email,
          subject: `Event Update: ${created.title}`,
          text: created.message,
          templateKey: 'event_announcement',
        });
      }
    }

    return created;
  }

  async update(eventId: string, id: string, dto: Partial<AnnouncementDto>) {
    const existing = await this.prisma.announcement.findFirst({
      where: { id, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Announcement not found');

    return this.prisma.announcement.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.message !== undefined ? { message: dto.message.trim() } : {}),
        ...(dto.isPublished !== undefined
          ? {
              isPublished: dto.isPublished,
              publishedAt: dto.isPublished ? existing.publishedAt ?? new Date() : null,
            }
          : {}),
      },
    });
  }

  async remove(eventId: string, id: string) {
    const existing = await this.prisma.announcement.findFirst({
      where: { id, eventId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Announcement not found');
    await this.prisma.announcement.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }
}

@ApiTags('Announcements')
@Controller('events/:eventId/announcements')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Get()
  @ApiOperation({ summary: 'List event announcements' })
  list(@Param('eventId') eventId: string) {
    return this.announcementsService.list(eventId);
  }

  @Post()
  @RequireEventPermissions(CollaboratorPermission.MANAGE_ANNOUNCEMENTS)
  @ApiOperation({ summary: 'Create an event announcement' })
  create(@Param('eventId') eventId: string, @Body() dto: AnnouncementDto) {
    return this.announcementsService.create(eventId, dto);
  }

  @Patch(':announcementId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_ANNOUNCEMENTS)
  @ApiOperation({ summary: 'Update an announcement' })
  update(
    @Param('eventId') eventId: string,
    @Param('announcementId') announcementId: string,
    @Body() dto: Partial<AnnouncementDto>,
  ) {
    return this.announcementsService.update(eventId, announcementId, dto);
  }

  @Delete(':announcementId')
  @RequireEventPermissions(CollaboratorPermission.MANAGE_ANNOUNCEMENTS)
  @ApiOperation({ summary: 'Delete an announcement' })
  remove(@Param('eventId') eventId: string, @Param('announcementId') announcementId: string) {
    return this.announcementsService.remove(eventId, announcementId);
  }
}

@Module({
  controllers: [AnnouncementsController],
  providers: [AnnouncementsService],
})
export class AnnouncementsModule {}
