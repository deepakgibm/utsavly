import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AbuseReportStatus, EventStatus, PlatformRole } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/auth.decorators';
import { PaginationQueryDto, buildPaginationMeta } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { isValidUuid } from '../common/utils/crypto.util';
import { RAM_MANDIR_THEME_META, STANDARD_THEME_SLUG } from '@utsavly/shared';
import { PrismaService } from '../prisma/prisma.service';

class SuspendUserDto {
  @IsBoolean()
  isSuspended!: boolean;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  suspensionReason?: string;
}

class ModerateEventDto {
  @IsEnum(EventStatus)
  status!: EventStatus;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  moderationReason?: string;
}

class ResolveReportDto {
  @IsEnum(AbuseReportStatus)
  status!: AbuseReportStatus;

  @IsString()
  @IsOptional()
  @MaxLength(400)
  resolution?: string;
}

class ToggleActiveDto {
  @IsBoolean()
  isActive!: boolean;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getPlatformStats() {
    const [totalUsers, totalEvents, publishedEvents, totalHouseholds, openReports, activeThemes, activeTemplates] =
      await Promise.all([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.event.count({ where: { deletedAt: null } }),
        this.prisma.event.count({ where: { deletedAt: null, status: EventStatus.PUBLISHED } }),
        this.prisma.guestHousehold.count({ where: { deletedAt: null } }),
        this.prisma.abuseReport.count({ where: { status: AbuseReportStatus.OPEN } }),
        this.prisma.invitationTheme.count({ where: { isActive: true } }),
        this.prisma.eventTemplate.count({ where: { isActive: true } }),
      ]);

    return {
      totalUsers,
      totalEvents,
      publishedEvents,
      totalHouseholds,
      openReports,
      activeThemes,
      activeTemplates,
    };
  }

  async listUsers(query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where = {
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: 'insensitive' as const } },
              { fullName: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          planTier: true,
          isSuspended: true,
          suspensionReason: true,
          lastLoginAt: true,
          createdAt: true,
          _count: { select: { ownedEvents: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items, meta: buildPaginationMeta(total, page, limit) };
  }

  async setUserSuspension(userId: string, adminId: string, dto: SuspendUserDto) {
    if (!isValidUuid(userId)) throw new BadRequestException('Invalid userId');
    const target = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!target) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: dto.isSuspended,
        accountStatus: dto.isSuspended ? 'SUSPENDED' : 'ACTIVE',
        suspensionReason: dto.isSuspended ? dto.suspensionReason || 'Suspended by administrator' : null,
      },
      select: { id: true, email: true, isSuspended: true, suspensionReason: true },
    });

    await this.audit.log({
      actorUserId: adminId,
      action: dto.isSuspended ? 'ADMIN_USER_SUSPENDED' : 'ADMIN_USER_UNSUSPENDED',
      entityType: 'User',
      entityId: userId,
      metadata: { reason: dto.suspensionReason },
    });

    return updated;
  }

  async listEvents(query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where = {
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { city: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        include: {
          owner: { select: { id: true, fullName: true, email: true } },
          _count: { select: { households: true, functions: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items, meta: buildPaginationMeta(total, page, limit) };
  }

  async moderateEvent(eventId: string, adminId: string, dto: ModerateEventDto) {
    if (!isValidUuid(eventId)) throw new BadRequestException('Invalid eventId');
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');

    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        status: dto.status,
        moderationReason: dto.moderationReason || null,
      },
    });

    await this.audit.log({
      actorUserId: adminId,
      eventId,
      action: 'ADMIN_EVENT_MODERATED',
      entityType: 'Event',
      entityId: eventId,
      metadata: { status: dto.status, reason: dto.moderationReason },
    });

    return updated;
  }

  listTemplates() {
    return this.prisma.eventTemplate.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async toggleTemplate(templateId: string, adminId: string, dto: ToggleActiveDto) {
    if (!isValidUuid(templateId)) throw new BadRequestException('Invalid templateId');
    const existing = await this.prisma.eventTemplate.findUnique({ where: { id: templateId } });
    if (!existing) throw new NotFoundException('Template not found');
    const updated = await this.prisma.eventTemplate.update({
      where: { id: templateId },
      data: { isActive: dto.isActive },
    });
    await this.audit.log({
      actorUserId: adminId,
      action: 'ADMIN_TEMPLATE_TOGGLED',
      entityType: 'EventTemplate',
      entityId: templateId,
      metadata: { isActive: dto.isActive },
    });
    return updated;
  }

  listThemes() {
    return this.prisma.invitationTheme.findMany({
      where: { slug: { in: [RAM_MANDIR_THEME_META.slug, STANDARD_THEME_SLUG] } },
      orderBy: { name: 'asc' },
    });
  }

  async toggleTheme(themeId: string, adminId: string, dto: ToggleActiveDto) {
    if (!isValidUuid(themeId)) throw new BadRequestException('Invalid themeId');
    const existing = await this.prisma.invitationTheme.findUnique({ where: { id: themeId } });
    if (!existing) throw new NotFoundException('Theme not found');
    const allowedSlugs = new Set<string>([RAM_MANDIR_THEME_META.slug, STANDARD_THEME_SLUG]);
    if (!allowedSlugs.has(existing.slug) && dto.isActive) {
      throw new BadRequestException('Legacy alternative themes cannot be re-enabled.');
    }
    if (!dto.isActive) {
      const otherActiveCount = await this.prisma.invitationTheme.count({
        where: { isActive: true, id: { not: themeId } },
      });
      if (otherActiveCount === 0) {
        throw new BadRequestException('At least one active invitation theme is required.');
      }
    }
    const updated = await this.prisma.invitationTheme.update({
      where: { id: themeId },
      data: { isActive: dto.isActive },
    });
    await this.audit.log({
      actorUserId: adminId,
      action: 'ADMIN_THEME_TOGGLED',
      entityType: 'InvitationTheme',
      entityId: themeId,
      metadata: { isActive: dto.isActive },
    });
    return updated;
  }

  listAbuseReports() {
    return this.prisma.abuseReport.findMany({
      include: {
        event: { select: { id: true, title: true } },
        reporter: { select: { id: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveAbuseReport(reportId: string, adminId: string, dto: ResolveReportDto) {
    if (!isValidUuid(reportId)) throw new BadRequestException('Invalid reportId');
    const existing = await this.prisma.abuseReport.findUnique({ where: { id: reportId } });
    if (!existing) throw new NotFoundException('Abuse report not found');
    const updated = await this.prisma.abuseReport.update({
      where: { id: reportId },
      data: {
        status: dto.status,
        resolution: dto.resolution || null,
        resolvedAt: new Date(),
      },
    });
    await this.audit.log({
      actorUserId: adminId,
      action: 'ADMIN_ABUSE_REPORT_UPDATED',
      entityType: 'AbuseReport',
      entityId: reportId,
      metadata: { status: dto.status },
    });
    return updated;
  }

  listAuditLogs(limit = 100) {
    return this.prisma.auditLog.findMany({
      include: {
        actor: { select: { id: true, email: true, fullName: true } },
        event: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 200),
    });
  }
}

@ApiTags('Platform Administration')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PlatformRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get platform-wide administration metrics' })
  stats() {
    return this.adminService.getPlatformStats();
  }

  @Get('users')
  @ApiOperation({ summary: 'List registered users' })
  users(@Query() query: PaginationQueryDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:userId/suspend')
  @ApiOperation({ summary: 'Suspend or reinstate a user account (audited)' })
  suspend(
    @Param('userId') userId: string,
    @CurrentUser() admin: AuthUser,
    @Body() dto: SuspendUserDto,
  ) {
    return this.adminService.setUserSuspension(userId, admin.id, dto);
  }

  @Get('events')
  @ApiOperation({ summary: 'List all platform events for moderation' })
  events(@Query() query: PaginationQueryDto) {
    return this.adminService.listEvents(query);
  }

  @Patch('events/:eventId/moderate')
  @ApiOperation({ summary: 'Moderate an event status (audited)' })
  moderate(
    @Param('eventId') eventId: string,
    @CurrentUser() admin: AuthUser,
    @Body() dto: ModerateEventDto,
  ) {
    return this.adminService.moderateEvent(eventId, admin.id, dto);
  }

  @Get('templates')
  @ApiOperation({ summary: 'List all event templates' })
  templates() {
    return this.adminService.listTemplates();
  }

  @Patch('templates/:templateId')
  @ApiOperation({ summary: 'Activate or deactivate an event template' })
  toggleTemplate(
    @Param('templateId') templateId: string,
    @CurrentUser() admin: AuthUser,
    @Body() dto: ToggleActiveDto,
  ) {
    return this.adminService.toggleTemplate(templateId, admin.id, dto);
  }

  @Get('themes')
  @ApiOperation({ summary: 'List all invitation themes' })
  themes() {
    return this.adminService.listThemes();
  }

  @Patch('themes/:themeId')
  @ApiOperation({ summary: 'Activate or deactivate an invitation theme' })
  toggleTheme(
    @Param('themeId') themeId: string,
    @CurrentUser() admin: AuthUser,
    @Body() dto: ToggleActiveDto,
  ) {
    return this.adminService.toggleTheme(themeId, admin.id, dto);
  }

  @Get('abuse-reports')
  @ApiOperation({ summary: 'List abuse reports' })
  reports() {
    return this.adminService.listAbuseReports();
  }

  @Patch('abuse-reports/:reportId')
  @ApiOperation({ summary: 'Update or resolve an abuse report' })
  resolveReport(
    @Param('reportId') reportId: string,
    @CurrentUser() admin: AuthUser,
    @Body() dto: ResolveReportDto,
  ) {
    return this.adminService.resolveAbuseReport(reportId, admin.id, dto);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'View platform audit logs' })
  auditLogs(@Query('limit') limit?: string) {
    return this.adminService.listAuditLogs(limit ? Number(limit) : 100);
  }
}

@Module({
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
