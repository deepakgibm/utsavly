import { SetMetadata } from '@nestjs/common';
import { PlatformRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: PlatformRole[]) => SetMetadata(ROLES_KEY, roles);

export const EVENT_PERMISSIONS_KEY = 'event_permissions';
export const RequireEventPermissions = (...permissions: string[]) =>
  SetMetadata(EVENT_PERMISSIONS_KEY, permissions);
