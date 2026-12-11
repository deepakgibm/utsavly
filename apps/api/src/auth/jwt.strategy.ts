import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        config.get<string>('JWT_ACCESS_SECRET') || 'utsavly-dev-access-secret-minimum-32-chars',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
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
    return user;
  }
}
