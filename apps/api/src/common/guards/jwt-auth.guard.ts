import { ExecutionContext, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { FirebaseAdminService } from '../../auth/firebase-admin.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    @Optional() private readonly firebaseAdmin?: FirebaseAdminService,
    @Optional() private readonly prisma?: PrismaService,
  ) {
    super();
  }

  private extractBearerToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    return token || null;
  }

  private isRs256Token(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    try {
      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
      return header?.alg === 'RS256';
    } catch {
      return false;
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const ok = await (super.canActivate(context) as Promise<boolean>);
      if (ok) return true;
    } catch (err) {
      const req = context.switchToHttp().getRequest<Request & { user?: unknown }>();
      const token = this.extractBearerToken(req);
      if (token && this.isRs256Token(token) && this.firebaseAdmin?.isConfigured() && this.prisma) {
        const decoded = await this.firebaseAdmin.verifyIdToken(token);
        const user = await this.prisma.user.findFirst({
          where: { firebaseUid: decoded.uid, deletedAt: null },
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            profileImage: true,
            authProvider: true,
            accountStatus: true,
            role: true,
            planTier: true,
            isSuspended: true,
            emailVerifiedAt: true,
            phoneVerifiedAt: true,
          },
        });
        if (!user || user.isSuspended || user.accountStatus !== 'ACTIVE') {
          throw new UnauthorizedException('Account is inactive or suspended');
        }
        req.user = user;
        (req as unknown as { firebaseClaims?: unknown }).firebaseClaims = decoded;
        return true;
      }
      throw err instanceof UnauthorizedException
        ? err
        : new UnauthorizedException('Invalid or expired authentication token');
    }
    return false;
  }
}
