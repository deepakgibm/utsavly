import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventMemberRole } from '@prisma/client';
import { ALL_COLLABORATOR_PERMISSIONS } from '@utsavly/shared';
import { ArrayNotEmpty, IsArray, IsEmail, IsIn } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { EventAccessGuard } from '../common/guards/event-access.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

class InviteCollaboratorDto {
  @IsEmail()
  email!: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsIn(ALL_COLLABORATOR_PERMISSIONS, { each: true })
  permissions!: string[];
}

class UpdateCollaboratorPermissionsDto {
  @IsArray()
  @IsIn(ALL_COLLABORATOR_PERMISSIONS, { each: true })
  permissions!: string[];
}

@Injectable()
export class CollaboratorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  list(eventId: string) {
    return this.prisma.eventMember.findMany({
      where: { eventId },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async invite(eventId: string, user: AuthUser, isOwner: boolean, dto: InviteCollaboratorDto) {
    if (!isOwner) {
      throw new ForbiddenException('Only the event owner can invite collaborators');
    }

    const email = dto.email.trim().toLowerCase();
    if (email === user.email.toLowerCase()) {
      throw new BadRequestException('You are already the event owner');
    }

    await this.subscriptions.assertCanInviteCollaborator(eventId, user.id);

    const existing = await this.prisma.eventMember.findUnique({
      where: { eventId_invitedEmail: { eventId, invitedEmail: email } },
    });
    if (existing) {
      throw new ConflictException('This collaborator has already been invited');
    }

    const targetUser = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true },
    });

    const member = await this.prisma.eventMember.create({
      data: {
        eventId,
        userId: targetUser?.id ?? null,
        invitedEmail: email,
        role: EventMemberRole.COLLABORATOR,
        permissions: dto.permissions,
        inviteStatus: targetUser ? 'ACCEPTED' : 'PENDING',
        acceptedAt: targetUser ? new Date() : null,
      },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    const event = await this.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    await this.notifications.sendEmail({
      eventId,
      to: email,
      subject: `Collaborator Invite: ${event.title}`,
      text: `${user.fullName} invited you to collaborate on ${event.title} on Hamara Utsav.`,
      templateKey: 'collaborator_invite',
    });

    await this.audit.log({
      actorUserId: user.id,
      eventId,
      action: 'COLLABORATOR_INVITED',
      entityType: 'EventMember',
      entityId: member.id,
      metadata: { invitedEmail: email, permissions: dto.permissions },
    });

    return member;
  }

  async updatePermissions(
    eventId: string,
    memberId: string,
    actorId: string,
    isOwner: boolean,
    dto: UpdateCollaboratorPermissionsDto,
  ) {
    if (!isOwner) {
      throw new ForbiddenException('Only the event owner can update collaborator permissions');
    }

    const member = await this.prisma.eventMember.findFirst({
      where: { id: memberId, eventId },
    });
    if (!member) throw new NotFoundException('Collaborator not found');
    if (member.role === EventMemberRole.OWNER) {
      throw new BadRequestException('Owner permissions cannot be modified');
    }

    const updated = await this.prisma.eventMember.update({
      where: { id: memberId },
      data: { permissions: dto.permissions },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });

    await this.audit.log({
      actorUserId: actorId,
      eventId,
      action: 'COLLABORATOR_PERMISSIONS_UPDATED',
      entityType: 'EventMember',
      entityId: memberId,
      metadata: { permissions: dto.permissions },
    });

    return updated;
  }

  async remove(eventId: string, memberId: string, actorId: string, isOwner: boolean) {
    if (!isOwner) {
      throw new ForbiddenException('Only the event owner can remove collaborators');
    }

    const member = await this.prisma.eventMember.findFirst({
      where: { id: memberId, eventId },
    });
    if (!member) throw new NotFoundException('Collaborator not found');
    if (member.role === EventMemberRole.OWNER) {
      throw new BadRequestException('Cannot remove the event owner');
    }

    await this.prisma.eventMember.delete({ where: { id: memberId } });
    await this.audit.log({
      actorUserId: actorId,
      eventId,
      action: 'COLLABORATOR_REMOVED',
      entityType: 'EventMember',
      entityId: memberId,
    });
    return { removed: true };
  }
}

@ApiTags('Collaborators')
@Controller('events/:eventId/collaborators')
@UseGuards(JwtAuthGuard, EventAccessGuard)
@ApiBearerAuth()
export class CollaboratorsController {
  constructor(private readonly collaboratorsService: CollaboratorsService) {}

  @Get()
  @ApiOperation({ summary: 'List owner and collaborators for an event' })
  list(@Param('eventId') eventId: string) {
    return this.collaboratorsService.list(eventId);
  }

  @Post()
  @ApiOperation({ summary: 'Invite a collaborator with configurable permissions (owner only)' })
  invite(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Req() req: { eventContext: { isOwner: boolean } },
    @Body() dto: InviteCollaboratorDto,
  ) {
    return this.collaboratorsService.invite(eventId, user, req.eventContext.isOwner, dto);
  }

  @Patch(':memberId')
  @ApiOperation({ summary: 'Update collaborator permissions (owner only)' })
  update(
    @Param('eventId') eventId: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: AuthUser,
    @Req() req: { eventContext: { isOwner: boolean } },
    @Body() dto: UpdateCollaboratorPermissionsDto,
  ) {
    return this.collaboratorsService.updatePermissions(
      eventId,
      memberId,
      user.id,
      req.eventContext.isOwner,
      dto,
    );
  }

  @Delete(':memberId')
  @ApiOperation({ summary: 'Remove a collaborator (owner only)' })
  remove(
    @Param('eventId') eventId: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: AuthUser,
    @Req() req: { eventContext: { isOwner: boolean } },
  ) {
    return this.collaboratorsService.remove(eventId, memberId, user.id, req.eventContext.isOwner);
  }
}

@Module({
  controllers: [CollaboratorsController],
  providers: [CollaboratorsService],
})
export class CollaboratorsModule {}
