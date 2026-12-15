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
import { FirebaseAdminService } from './firebase-admin.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly firebaseAdmin: FirebaseAdminService,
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
        profileImage: true,
        authProvider: true,
        accountStatus: true,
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
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.isSuspended || user.accountStatus !== 'ACTIVE') {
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
      user: this.serializeUser(user),
      ...tokens,
    };
  }

  async loginWithFirebaseGoogle(idToken: string, ipAddress?: string, userAgent?: string) {
    const decoded = await this.firebaseAdmin.verifyIdToken(idToken);
    if (!decoded.email || decoded.email_verified !== true) {
      throw new UnauthorizedException('A verified Google email address is required');
    }

    const email = decoded.email.trim().toLowerCase();
    const firebaseUid = decoded.uid;
    const displayName =
      typeof decoded.name === 'string' && decoded.name.trim().length >= 2
        ? decoded.name.trim().slice(0, 100)
        : email.split('@')[0];
    const pictureUrl =
      typeof decoded.picture === 'string' && decoded.picture.startsWith('https://')
        ? decoded.picture
        : null;

    const findOrSyncUser = async () =>
      this.prisma.$transaction(async (tx) => {
        const byUid = await tx.user.findUnique({ where: { firebaseUid } });
        if (byUid) {
          if (byUid.deletedAt || byUid.isSuspended || byUid.accountStatus !== 'ACTIVE') {
            throw new ForbiddenException(
              byUid.suspensionReason || 'This account has been suspended by an administrator',
            );
          }
          const updated = await tx.user.update({
            where: { id: byUid.id },
            data: {
              lastLoginAt: new Date(),
              emailVerifiedAt: byUid.emailVerifiedAt ?? new Date(),
              ...(pictureUrl ? { profileImage: pictureUrl } : {}),
              ...(!byUid.fullName?.trim() ? { fullName: displayName } : {}),
            },
          });
          return { user: updated, isNewUser: false };
        }

        const byEmail = await tx.user.findUnique({ where: { email } });
        if (byEmail) {
          if (byEmail.deletedAt || byEmail.isSuspended || byEmail.accountStatus !== 'ACTIVE') {
            throw new ForbiddenException(
              byEmail.suspensionReason || 'This account has been suspended by an administrator',
            );
          }
          if (byEmail.firebaseUid && byEmail.firebaseUid !== firebaseUid) {
            throw new ConflictException(
              'This email is already linked to a different Google account.',
            );
          }
          const nextAuthProvider = byEmail.passwordHash ? 'LOCAL_AND_GOOGLE' : 'GOOGLE';
          const updated = await tx.user.update({
            where: { id: byEmail.id },
            data: {
              firebaseUid,
              authProvider: nextAuthProvider,
              lastLoginAt: new Date(),
              emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date(),
              ...(pictureUrl && !byEmail.profileImage ? { profileImage: pictureUrl } : {}),
              ...(!byEmail.fullName?.trim() ? { fullName: displayName } : {}),
            },
          });
          return { user: updated, isNewUser: false };
        }

        const created = await tx.user.create({
          data: {
            email,
            firebaseUid,
            fullName: displayName,
            profileImage: pictureUrl,
            authProvider: 'GOOGLE',
            accountStatus: 'ACTIVE',
            passwordHash: null,
            emailVerifiedAt: new Date(),
            lastLoginAt: new Date(),
          },
        });

        await tx.eventMember.updateMany({
          where: { invitedEmail: email, userId: null },
          data: { userId: created.id },
        });

        return { user: created, isNewUser: true };
      });

    let result: { user: any; isNewUser: boolean };
    try {
      result = await findOrSyncUser();
    } catch (err: any) {
      if (err?.code === 'P2002') {
        // Concurrent first-time Google sign-in race: retry lookup cleanly without creating duplicates
        result = await findOrSyncUser();
      } else {
        throw err;
      }
    }

    await this.audit.log({
      actorUserId: result.user.id,
      action: result.isNewUser ? 'AUTH_GOOGLE_REGISTER' : 'AUTH_GOOGLE_LOGIN',
      entityType: 'User',
      entityId: result.user.id,
      ipAddress,
    });

    const tokens = await this.issueTokens(
      result.user.id,
      result.user.email,
      result.user.role,
      ipAddress,
      userAgent,
    );

    return {
      user: this.serializeUser(result.user),
      isNewUser: result.isNewUser,
      ...tokens,
    };
  }

  private serializeUser(user: {
    id: string;
    email: string;
    fullName: string;
    phone?: string | null;
    profileImage?: string | null;
    authProvider?: string;
    accountStatus?: string;
    role: string;
    planTier: string;
    emailVerifiedAt?: Date | null;
    phoneVerifiedAt?: Date | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone ?? null,
      profileImage: user.profileImage ?? null,
      authProvider: user.authProvider ?? 'LOCAL',
      accountStatus: user.accountStatus ?? 'ACTIVE',
      role: user.role,
      planTier: user.planTier,
      emailVerifiedAt: user.emailVerifiedAt ?? null,
      phoneVerifiedAt: user.phoneVerifiedAt ?? null,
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
    if (stored.user.isSuspended || stored.user.deletedAt || stored.user.accountStatus !== 'ACTIVE') {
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
      user: this.serializeUser(stored.user),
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
      subject: 'Reset your Hamara Utsav password',
      text: `Use this link within 30 minutes to reset your Hamara Utsav password: ${appUrl}/login?resetToken=${rawToken}`,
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

  async loginSuperAdmin(
    dto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash || user.deletedAt) {
      throw new ForbiddenException('Access denied. Authorised Super Admin credentials required.');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new ForbiddenException('Access denied. Authorised Super Admin credentials required.');
    }

    if (user.isSuspended || user.accountStatus !== 'ACTIVE') {
      throw new ForbiddenException(user.suspensionReason || 'Administrator account is suspended or inactive');
    }

    if (user.role !== 'SUPER_ADMIN') {
      await this.audit.log({
        actorUserId: user.id,
        action: 'SUPER_ADMIN_LOGIN_DENIED',
        entityType: 'User',
        entityId: user.id,
        metadata: { reason: 'INSUFFICIENT_ROLE', role: user.role },
        ipAddress,
      });
      throw new ForbiddenException('Access denied. Your account is not authorised for the Super Admin Portal.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'SUPER_ADMIN_LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    const tokens = await this.issueTokens(user.id, user.email, user.role, ipAddress, userAgent);
    return {
      user: this.serializeUser(user),
      ...tokens,
    };
  }

  async loginSuperAdminWithFirebase(
    idToken: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (!this.firebaseAdmin.isConfigured()) {
      throw new BadRequestException('Google Sign-In is not configured on the server.');
    }
    const decoded = await this.firebaseAdmin.verifyIdToken(idToken);
    const email = decoded.email?.trim().toLowerCase();
    const firebaseUid = decoded.uid;
    if (!email || !firebaseUid) {
      throw new UnauthorizedException('Unable to read verified email from Google token');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ firebaseUid }, { email }],
      },
    });

    if (!user) {
      throw new ForbiddenException('Access denied. No authorised Super Admin account matches this Google identity.');
    }
    if (user.isSuspended || user.accountStatus !== 'ACTIVE') {
      throw new ForbiddenException(user.suspensionReason || 'Administrator account is suspended or inactive');
    }
    if (user.role !== 'SUPER_ADMIN') {
      await this.audit.log({
        actorUserId: user.id,
        action: 'SUPER_ADMIN_LOGIN_DENIED',
        entityType: 'User',
        entityId: user.id,
        metadata: { reason: 'INSUFFICIENT_ROLE_FIREBASE', role: user.role },
        ipAddress,
      });
      throw new ForbiddenException('Access denied. Your account is not authorised for the Super Admin Portal.');
    }

    const requireClaim = process.env.SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM === 'true';
    const hasClaim =
      (decoded as Record<string, unknown>).superAdmin === true ||
      (decoded as Record<string, unknown>).role === 'SUPER_ADMIN';
    if (requireClaim && !hasClaim) {
      throw new ForbiddenException('Missing verified Super Admin Firebase claim.');
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        ...(!user.firebaseUid ? { firebaseUid } : {}),
      },
    });

    await this.audit.log({
      actorUserId: updated.id,
      action: 'SUPER_ADMIN_FIREBASE_LOGIN_SUCCESS',
      entityType: 'User',
      entityId: updated.id,
      ipAddress,
    });

    const tokens = await this.issueTokens(updated.id, updated.email, updated.role, ipAddress, userAgent);
    return {
      user: this.serializeUser(updated),
      ...tokens,
    };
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
