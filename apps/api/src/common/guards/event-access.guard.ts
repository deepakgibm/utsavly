import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EventMemberRole, OrganizationMembershipStatus, OrganizationRole, OrganizationStatus } from '@prisma/client';
import { ALL_COLLABORATOR_PERMISSIONS } from '@utsavly/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { EVENT_PERMISSIONS_KEY } from '../decorators/auth.decorators';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class EventAccessGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    const eventId = request.params?.eventId || request.params?.id;
    if (!eventId || !UUID_REGEX.test(eventId)) {
      throw new BadRequestException('Valid event ID is required');
    }

    const event = await this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const isOwner = event.ownerId === user.id;
    let grantedPermissions: string[] = [];

    if (event.organizationId) {
      // Phase 4: Organization events require ACTIVE organization membership PLUS event-level permissions
      const orgMember = await this.prisma.organizationMember.findFirst({
        where: {
          organizationId: event.organizationId,
          userId: user.id,
          status: OrganizationMembershipStatus.ACTIVE,
          organization: { deletedAt: null, status: OrganizationStatus.ACTIVE },
        },
      });
      if (!orgMember) {
        throw new ForbiddenException(
          'Active organization membership is required to access this organization event',
        );
      }

      if (
        orgMember.role === OrganizationRole.OWNER ||
        orgMember.role === OrganizationRole.ADMIN
      ) {
        grantedPermissions = [...ALL_COLLABORATOR_PERMISSIONS];
      } else {
        const membership = await this.prisma.eventMember.findFirst({
          where: {
            eventId: event.id,
            userId: user.id,
            inviteStatus: 'ACCEPTED',
          },
        });
        if (!membership) {
          throw new ForbiddenException(
            'Event-level assignment is required in addition to organization membership',
          );
        }
        grantedPermissions =
          membership.role === EventMemberRole.OWNER
            ? [...ALL_COLLABORATOR_PERMISSIONS]
            : membership.permissions;
      }
    } else if (isOwner) {
      grantedPermissions = [...ALL_COLLABORATOR_PERMISSIONS];
    } else {
      const membership = await this.prisma.eventMember.findFirst({
        where: {
          eventId: event.id,
          userId: user.id,
          inviteStatus: 'ACCEPTED',
        },
      });
      if (!membership) {
        throw new ForbiddenException('You do not have access to this event');
      }
      if (membership.role === EventMemberRole.OWNER) {
        grantedPermissions = [...ALL_COLLABORATOR_PERMISSIONS];
      } else {
        grantedPermissions = membership.permissions;
      }
    }

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      EVENT_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredPermissions && requiredPermissions.length > 0) {
      const missing = requiredPermissions.filter((perm) => !grantedPermissions.includes(perm));
      if (missing.length > 0) {
        throw new ForbiddenException(
          `Missing required event permissions: ${missing.join(', ')}`,
        );
      }
    }

    request.eventContext = {
      event,
      isOwner: isOwner || grantedPermissions.length === ALL_COLLABORATOR_PERMISSIONS.length,
      permissions: grantedPermissions,
    };

    return true;
  }
}
