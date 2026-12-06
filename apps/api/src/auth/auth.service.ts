import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuditService } from '../audit/audit.service';
import { generateSecureToken, hashTokenWithPepper } from '../common/utils/crypto.util';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private get accessSecret(): string {
    return (
      this.config.get<string>('JWT_ACCESS_SECRET') ||
      'utsavly-dev-access-secret-minimum-32-chars'
    );
  }

  private get refreshSecret(): string {
    return (
      this.config.get<string>('JWT_REFRESH_SECRET') ||
      'utsavly-dev-refresh-secret-minimum-32-chars'
    );
  }

  private get tokenPepper(): string {
    return (
      this.config.get<string>('INVITE_TOKEN_PEPPER') ||
      'utsavly-dev-invite-token-pepper-32chars'
    );
  }

  async register(dto: RegisterDto, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password);
    const verificationToken = generateSecureToken(24);

    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
        passwordHash,
        verificationToken: hashTokenWithPepper(verificationToken, this.tokenPepper),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        planTier: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        createdAt: true,
      },
    });

    // Accept any pending collaborator invitations sent to this email
    await this.prisma.eventMember.updateMany({
      where: { invitedEmail: email, userId: null },
      data: { userId: user.id },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'AUTH_REGISTER',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    const tokens = await this.issueTokens(user.id, user.email, user.role, ipAddress);
    return {
      user,
      ...tokens,
    };
  }

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.isSuspended) {
      throw new ForbiddenException(
        user.suspensionReason || 'This account has been suspended by an administrator',
      );
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    const tokens = await this.issueTokens(user.id, user.email, user.role, ipAddress, userAgent);
    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        planTier: user.planTier,
        emailVerifiedAt: user.emailVerifiedAt,
        phoneVerifiedAt: user.phoneVerifiedAt,
      },
      ...tokens,
    };
  }

  async refresh(rawRefreshToken: string, ipAddress?: string, userAgent?: string) {
    const tokenHash = hashTokenWithPepper(rawRefreshToken, this.tokenPepper);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (stored.user.isSuspended || stored.user.deletedAt) {
      throw new ForbiddenException('Account is inactive');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokens(
      stored.user.id,
      stored.user.email,
      stored.user.role,
      ipAddress,
      userAgent,
    );
    return {
      user: {
        id: stored.user.id,
        email: stored.user.email,
        fullName: stored.user.fullName,
        phone: stored.user.phone,
        role: stored.user.role,
        planTier: stored.user.planTier,
      },
      ...tokens,
    };
  }

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return { loggedOut: true };
    const tokenHash = hashTokenWithPepper(rawRefreshToken, this.tokenPepper);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async verifyEmail(rawToken: string) {
    const hashed = hashTokenWithPepper(rawToken, this.tokenPepper);
    const user = await this.prisma.user.findFirst({
      where: { verificationToken: hashed, deletedAt: null },
    });
    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date(), verificationToken: null },
    });
    return { verified: true };
  }

  async requestPasswordReset(emailInput: string, ipAddress?: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null, isSuspended: false },
    });

    // Always return identical response to avoid email enumeration
    if (!user) {
      return {
        requested: true,
        message: 'If an account exists for that email, reset instructions have been queued.',
      };
    }

    const rawToken = generateSecureToken(24);
    const hashed = hashTokenWithPepper(rawToken, this.tokenPepper);
    const expiresAt = Date.now() + 30 * 60 * 1000;
    await this.prisma.user.update({
      where: { id: user.id },
      data: { verificationToken: `pwdreset:${expiresAt}:${hashed}` },
    });

    const appUrl = (this.config.get<string>('APP_URL') || 'http://localhost:3000').replace(/\/$/, '');
    await this.notifications.sendEmail({
      to: user.email,
      subject: 'Reset your Utsavly password',
      text: `Use this link within 30 minutes to reset your Utsavly password: ${appUrl}/login?resetToken=${rawToken}`,
      templateKey: 'password_reset',
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    return {
      requested: true,
      message: 'If an account exists for that email, reset instructions have been queued.',
    };
  }

  async resetPassword(rawToken: string, newPassword: string, ipAddress?: string) {
    const hashed = hashTokenWithPepper(rawToken, this.tokenPepper);
    const candidates = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        verificationToken: { endsWith: `:${hashed}` },
      },
    });

    const matched = candidates.find((u) => {
      if (!u.verificationToken?.startsWith('pwdreset:')) return false;
      const parts = u.verificationToken.split(':');
      if (parts.length !== 3) return false;
      const expiresAt = Number(parts[1]);
      return !Number.isNaN(expiresAt) && expiresAt > Date.now();
    });

    if (!matched) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: matched.id },
        data: { passwordHash, verificationToken: null },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: matched.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.audit.log({
      actorUserId: matched.id,
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: matched.id,
      ipAddress,
    });

    return { reset: true };
  }

  private async issueTokens(
    userId: string,
    email: string,
    role: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const payload = { sub: userId, email, role };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.accessSecret,
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL') || '15m',
    });

    const rawRefreshToken = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashTokenWithPepper(rawRefreshToken, this.tokenPepper),
        expiresAt,
        ipAddress,
        userAgent,
      },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 900,
    };
  }
}
