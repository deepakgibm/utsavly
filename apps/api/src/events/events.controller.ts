import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CollaboratorPermission } from '@utsavly/shared';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireEventPermissions } from '../common/decorators/auth.decorators';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateEventDto, UpdateEventDto, UpdateEventLifecycleDto } from './dto/events.dto';
import { EventsService } from './events.service';

@ApiTags('Events')
@Controller('events')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'List all events owned by or shared with current user' })
  list(@CurrentUser() user: AuthUser, @Query('organizationId') organizationId?: string) {
    return this.eventsService.listUserEvents(user.id, organizationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new event via the multi-step wizard payload' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateEventDto) {
    return this.eventsService.createEvent(user, dto);
  }

  @Get('slug-availability')
  @ApiOperation({ summary: 'Check if a custom event URL slug is valid and available' })
  checkSlug(
    @Query('slug') slug: string,
    @Query('excludeEventId') excludeEventId?: string,
  ) {
    return this.eventsService.checkSlugAvailability(slug, excludeEventId);
  }

  @Get(':eventId')
  @UseGuards(EventAccessGuard)
  @ApiOperation({ summary: 'Get event details (tenant-isolated)' })
  getOne(@Param('eventId') eventId: string) {
    return this.eventsService.getEventDetails(eventId);
  }

  @Get(':eventId/overview')
  @UseGuards(EventAccessGuard)
  @ApiOperation({ summary: 'Get real-time overview statistics for an event' })
  overview(@Param('eventId') eventId: string) {
    return this.eventsService.getEventOverview(eventId);
  }

  @Patch(':eventId')
  @UseGuards(EventAccessGuard)
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Update event details and RSVP settings' })
  update(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateEventDto,
  ) {
    return this.eventsService.updateEvent(eventId, user.id, dto);
  }

  @Patch(':eventId/lifecycle')
  @UseGuards(EventAccessGuard)
  @RequireEventPermissions(CollaboratorPermission.MANAGE_SETTINGS)
  @ApiOperation({ summary: 'Update event operational lifecycle status and tradition metadata' })
  updateLifecycle(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateEventLifecycleDto,
  ) {
    return this.eventsService.updateLifecycle(eventId, user.id, dto);
  }

  @Delete(':eventId')
  @UseGuards(EventAccessGuard)
  @ApiOperation({ summary: 'Archive/soft-delete an event (owner only)' })
  remove(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Req() req: { eventContext: { isOwner: boolean } },
  ) {
    return this.eventsService.softDeleteEvent(eventId, user.id, req.eventContext.isOwner);
  }
}
