import { ConflictException, ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { FirebaseAdminService } from './firebase-admin.service';

describe('AuthService & Firebase Google Sign-In', () => {
  const makeContext = (
    userRecords: { byUid?: any; byEmail?: any; created?: any } = {},
    decodedTokenOverrides: Record<string, any> | Error = {},
  ) => {
    const tx = {
      user: {
        findUnique: jest.fn(({ where }: { where: { firebaseUid?: string; email?: string } }) => {
          if (where.firebaseUid) return Promise.resolve(userRecords.byUid ?? null);
          if (where.email) return Promise.resolve(userRecords.byEmail ?? null);
          return Promise.resolve(null);
        }),
        create: jest.fn(({ data }: any) =>
          Promise.resolve(
            userRecords.created ?? {
              id: 'user-new-1',
              role: 'USER',
              planTier: 'FREE',
              phone: null,
              phoneVerifiedAt: null,
              ...data,
            },
          ),
        ),
        update: jest.fn(({ where, data }: any) => {
          const base =
            (userRecords.byUid && userRecords.byUid.id === where.id
              ? userRecords.byUid
              : userRecords.byEmail) || {};
          return Promise.resolve({ ...base, ...data });
        }),
      },
      eventMember: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };

    const prisma: any = {
      $transaction: jest.fn((fn: (client: typeof tx) => Promise<any>) => fn(tx)),
      user: {
        findFirst: jest.fn().mockResolvedValue(userRecords.byEmail ?? userRecords.byUid ?? null),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
      },
    };

    const jwtService: any = {
      signAsync: jest.fn().mockResolvedValue('utsavly-jwt-access-token'),
    };
    const config: any = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_ACCESS_SECRET') return 'test-access-secret-minimum-32-chars-ok';
        if (key === 'INVITE_TOKEN_PEPPER') return 'test-pepper-secret-minimum-32-chars-ok';
        if (key === 'FIREBASE_PROJECT_ID') return 'project-9b8231db-664d-4a43-a7b';
        return undefined;
      }),
    };
    const audit: any = { log: jest.fn().mockResolvedValue(undefined) };
    const notifications: any = { sendEmail: jest.fn().mockResolvedValue(undefined) };

    const firebaseAdmin: any = {
      isConfigured: jest.fn().mockReturnValue(true),
      verifyIdToken: jest.fn().mockImplementation(() => {
        if (decodedTokenOverrides instanceof Error) {
          return Promise.reject(decodedTokenOverrides);
        }
        return Promise.resolve({
          uid: 'fb-uid-123',
          email: 'Priya.Sharma@gmail.com',
          email_verified: true,
          name: 'Priya Sharma',
          picture: 'https://lh3.googleusercontent.com/a/photo',
          ...decodedTokenOverrides,
        });
      }),
    };

    const service = new AuthService(
      prisma,
      jwtService,
      config,
      audit,
      notifications,
      firebaseAdmin,
    );

    return { service, tx, prisma, audit, firebaseAdmin };
  };

  it('creates a new Google user with firebaseUid, profileImage, and normalized email', async () => {
    const { service, tx, audit } = makeContext({});
    const res = await service.loginWithFirebaseGoogle('valid-firebase-id-token-123456', '127.0.0.1');

    expect(res.isNewUser).toBe(true);
    expect(res.accessToken).toBe('utsavly-jwt-access-token');
    expect(res.refreshToken).toBeTruthy();
    expect(res.user).toMatchObject({
      email: 'priya.sharma@gmail.com',
      fullName: 'Priya Sharma',
      profileImage: 'https://lh3.googleusercontent.com/a/photo',
      authProvider: 'GOOGLE',
      accountStatus: 'ACTIVE',
    });
    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          firebaseUid: 'fb-uid-123',
          passwordHash: null,
          authProvider: 'GOOGLE',
        }),
      }),
    );
    expect(tx.eventMember.updateMany).toHaveBeenCalledWith({
      where: { invitedEmail: 'priya.sharma@gmail.com', userId: null },
      data: { userId: 'user-new-1' },
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'AUTH_GOOGLE_REGISTER' }),
    );
  });

  it('recognizes returning Google user without creating duplicate records', async () => {
    const existing = {
      id: 'user-existing-1',
      email: 'priya.sharma@gmail.com',
      firebaseUid: 'fb-uid-123',
      fullName: 'Priya Custom Name',
      profileImage: 'https://lh3.googleusercontent.com/a/old-photo',
      authProvider: 'GOOGLE',
      accountStatus: 'ACTIVE',
      isSuspended: false,
      deletedAt: null,
      role: 'USER',
      planTier: 'PREMIUM',
      emailVerifiedAt: new Date('2026-01-01T00:00:00Z'),
    };
    const { service, tx, audit } = makeContext({ byUid: existing });

    const res = await service.loginWithFirebaseGoogle('valid-firebase-id-token-123456');

    expect(res.isNewUser).toBe(false);
    expect(res.user.id).toBe('user-existing-1');
    expect(res.user.fullName).toBe('Priya Custom Name');
    expect(res.user.planTier).toBe('PREMIUM');
    expect(res.user.profileImage).toBe('https://lh3.googleusercontent.com/a/photo');
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'AUTH_GOOGLE_LOGIN', entityId: 'user-existing-1' }),
    );
  });

  it('links an existing local email/password account without overwriting app-specific fields', async () => {
    const existingLocal = {
      id: 'user-local-1',
      email: 'priya.sharma@gmail.com',
      firebaseUid: null,
      passwordHash: 'argon2-hash',
      fullName: 'Priya Host Account',
      profileImage: null,
      authProvider: 'LOCAL',
      accountStatus: 'ACTIVE',
      isSuspended: false,
      deletedAt: null,
      role: 'ADMIN',
      planTier: 'PROFESSIONAL',
      emailVerifiedAt: null,
    };
    const { service, tx } = makeContext({ byEmail: existingLocal });

    const res = await service.loginWithFirebaseGoogle('valid-firebase-id-token-123456');

    expect(res.isNewUser).toBe(false);
    expect(res.user.id).toBe('user-local-1');
    expect(res.user.role).toBe('ADMIN');
    expect(res.user.planTier).toBe('PROFESSIONAL');
    expect(res.user.fullName).toBe('Priya Host Account');
    expect(res.user.authProvider).toBe('LOCAL_AND_GOOGLE');
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-local-1' },
        data: expect.objectContaining({
          firebaseUid: 'fb-uid-123',
          authProvider: 'LOCAL_AND_GOOGLE',
        }),
      }),
    );
  });

  it('rejects unverified Google email addresses', async () => {
    const { service } = makeContext({}, { email_verified: false });
    await expect(service.loginWithFirebaseGoogle('valid-firebase-id-token-123456')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects suspended users during Google Sign-In', async () => {
    const { service } = makeContext({
      byUid: {
        id: 'user-susp',
        email: 'priya.sharma@gmail.com',
        firebaseUid: 'fb-uid-123',
        isSuspended: true,
        accountStatus: 'SUSPENDED',
        deletedAt: null,
      },
    });
    await expect(service.loginWithFirebaseGoogle('valid-firebase-id-token-123456')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('prevents linking when email is already bound to a different Firebase UID', async () => {
    const { service } = makeContext({
      byEmail: {
        id: 'user-other',
        email: 'priya.sharma@gmail.com',
        firebaseUid: 'different-uid-999',
        isSuspended: false,
        accountStatus: 'ACTIVE',
        deletedAt: null,
      },
    });
    await expect(service.loginWithFirebaseGoogle('valid-firebase-id-token-123456')).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects password login cleanly for Google-only users without a passwordHash', async () => {
    const { service } = makeContext({
      byEmail: {
        id: 'user-google-only',
        email: 'priya.sharma@gmail.com',
        passwordHash: null,
        isSuspended: false,
        accountStatus: 'ACTIVE',
      },
    });
    await expect(
      service.login({ email: 'priya.sharma@gmail.com', password: 'SomePassword123!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects invalid or expired Firebase ID tokens', async () => {
    const { service } = makeContext(
      {},
      new UnauthorizedException('Firebase authentication session has expired. Please sign in again.'),
    );
    await expect(service.loginWithFirebaseGoogle('expired-token-1234567890')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('JwtAuthGuard accepts verified RS256 Firebase tokens for active DB users and rejects expired ones', async () => {
    const rs256Header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const fakeRs256Token = `${rs256Header}.payload.sig`;

    const firebaseAdmin: Partial<FirebaseAdminService> = {
      isConfigured: () => true,
      verifyIdToken: jest.fn().mockResolvedValue({ uid: 'fb-uid-123' } as any),
    };
    const prisma: any = {
      user: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'user-1',
          email: 'priya@gmail.com',
          fullName: 'Priya',
          role: 'USER',
          planTier: 'FREE',
          isSuspended: false,
          accountStatus: 'ACTIVE',
        }),
      },
    };

    const guard = new JwtAuthGuard(firebaseAdmin as FirebaseAdminService, prisma);
    jest
      .spyOn(Object.getPrototypeOf(JwtAuthGuard.prototype), 'canActivate')
      .mockRejectedValueOnce(new UnauthorizedException('Invalid JWT'));

    const req: any = { headers: { authorization: `Bearer ${fakeRs256Token}` } };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.user).toMatchObject({ id: 'user-1', email: 'priya@gmail.com' });

    // Expired/invalid Firebase token rejects with 401
    (firebaseAdmin.verifyIdToken as jest.Mock).mockRejectedValueOnce(
      new UnauthorizedException('Firebase authentication session has expired.'),
    );
    jest
      .spyOn(Object.getPrototypeOf(JwtAuthGuard.prototype), 'canActivate')
      .mockRejectedValueOnce(new UnauthorizedException('Invalid JWT'));

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });
});
