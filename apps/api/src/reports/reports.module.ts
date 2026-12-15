import { Controller, Get, Injectable, Module, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventStatus, RsvpStatus, TaskStatus } from '@prisma/client';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { HostReportsController } from './host-reports.controller';
import { HostReportsExporterService } from './host-reports-exporter.service';
import { HostReportsService } from './host-reports.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getHostDashboard(userId: string) {
    const events = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        OR: [
          { ownerId: userId },
          { members: { some: { userId, inviteStatus: 'ACCEPTED' } } },
        ],
      },
      select: { id: true, title: true, status: true, eventType: true, startDate: true },
    });

    const eventIds = events.map((e) => e.id);
    if (eventIds.length === 0) {
      return {
        totalEvents: 0,
        publishedEvents: 0,
        draftEvents: 0,
        totalInvitedHouseholds: 0,
        acceptedRsvps: 0,
        declinedRsvps: 0,
        maybeRsvps: 0,
        pendingResponses: 0,
        totalAttendingAdults: 0,
        totalAttendingChildren: 0,
        upcomingFunctions: [],
        pendingPlanningTasks: 0,
      };
    }

    const [totalHouseholds, rsvps, upcomingFunctions, pendingTasks] = await Promise.all([
      this.prisma.guestHousehold.count({
        where: { eventId: { in: eventIds }, deletedAt: null },
      }),
      this.prisma.rSVP.findMany({
        where: { eventId: { in: eventIds }, household: { deletedAt: null } },
        select: { status: true, adultsCount: true, childrenCount: true },
      }),
      this.prisma.eventFunction.findMany({
        where: {
          eventId: { in: eventIds },
          deletedAt: null,
          functionDate: { gte: new Date() },
        },
        include: { event: { select: { id: true, title: true } } },
        orderBy: [{ functionDate: 'asc' }, { sortOrder: 'asc' }],
        take: 6,
      }),
      this.prisma.planningTask.count({
        where: {
          eventId: { in: eventIds },
          deletedAt: null,
          status: { not: TaskStatus.COMPLETED },
        },
      }),
    ]);

    let accepted = 0;
    let declined = 0;
    let maybe = 0;
    let adults = 0;
    let children = 0;
    for (const r of rsvps) {
      if (r.status === RsvpStatus.ACCEPTED) {
        accepted += 1;
        adults += r.adultsCount;
        children += r.childrenCount;
      } else if (r.status === RsvpStatus.DECLINED) {
        declined += 1;
      } else if (r.status === RsvpStatus.MAYBE) {
        maybe += 1;
      }
    }

    return {
      totalEvents: events.length,
      publishedEvents: events.filter((e) => e.status === EventStatus.PUBLISHED).length,
      draftEvents: events.filter((e) => e.status === EventStatus.DRAFT).length,
      totalInvitedHouseholds: totalHouseholds,
      acceptedRsvps: accepted,
      declinedRsvps: declined,
      maybeRsvps: maybe,
      pendingResponses: Math.max(0, totalHouseholds - accepted - declined - maybe),
      totalAttendingAdults: adults,
      totalAttendingChildren: children,
      upcomingFunctions,
      pendingPlanningTasks: pendingTasks,
    };
  }
}

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get aggregated host dashboard overview across accessible events' })
  dashboard(@CurrentUser() user: AuthUser) {
    return this.reportsService.getHostDashboard(user.id);
  }
}

@Module({
  controllers: [ReportsController, HostReportsController],
  providers: [ReportsService, HostReportsService, HostReportsExporterService],
  exports: [HostReportsService],
})
export class ReportsModule {}
