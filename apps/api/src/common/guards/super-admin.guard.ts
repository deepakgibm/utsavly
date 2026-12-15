import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PlatformRole } from '@prisma/client';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Super Admin authentication required');
    }

    if (user.isSuspended || (user.accountStatus && user.accountStatus !== 'ACTIVE')) {
      throw new ForbiddenException('This administrator account is suspended or inactive');
    }

    if (user.role !== PlatformRole.SUPER_ADMIN) {
      throw new ForbiddenException('Restricted to authorised Hamara Utsav Super Administrators');
    }

    // When authenticated directly via a Firebase RS256 ID token, enforce custom claim if configured
    if (request.firebaseClaims && process.env.SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM === 'true') {
      const hasClaim =
        request.firebaseClaims.superAdmin === true ||
        request.firebaseClaims.role === PlatformRole.SUPER_ADMIN;
      if (!hasClaim) {
        throw new ForbiddenException('Missing verified Firebase Super Admin custom claim');
      }
    }

    return true;
  }
}
