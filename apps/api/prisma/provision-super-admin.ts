try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv/config');
} catch {
  // optional in containerized runs
}

import { PrismaClient, PlatformRole } from '@prisma/client';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const prisma = new PrismaClient();

function parseArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  if (found) return found.slice(prefix.length).trim();
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1].trim();
  }
  return undefined;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function hashTokenWithPepper(rawToken: string, pepper: string): string {
  return crypto.createHmac('sha256', pepper).update(rawToken).digest('hex');
}

async function syncFirebaseClaims(email: string, existingUid?: string | null, grant = true) {
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    return { synced: false, reason: 'FIREBASE_PROJECT_ID not set', firebaseUid: existingUid || null };
  }

  try {
    const app =
      getApps().find((a) => a.name === 'super-admin-provisioner') ||
      initializeApp({ projectId }, 'super-admin-provisioner');
    const auth = getAuth(app);

    let uid = existingUid || null;
    if (!uid) {
      const record = await auth.getUserByEmail(email).catch(() => null);
      uid = record?.uid || null;
    }
    if (!uid) {
      return {
        synced: false,
        reason: 'No Firebase Auth user found for this email yet; DB role granted.',
        firebaseUid: null,
      };
    }

    const record = await auth.getUser(uid);
    const claims = { ...(record.customClaims || {}) } as Record<string, unknown>;
    if (grant) {
      claims.superAdmin = true;
      claims.role = PlatformRole.SUPER_ADMIN;
    } else {
      delete claims.superAdmin;
      if (claims.role === PlatformRole.SUPER_ADMIN) {
        claims.role = PlatformRole.USER;
      }
    }
    await auth.setCustomUserClaims(uid, claims);
    await auth.revokeRefreshTokens(uid);
    return { synced: true, firebaseUid: uid };
  } catch (err: any) {
    return {
      synced: false,
      reason: err?.message || 'Unable to reach Firebase Admin Auth',
      firebaseUid: existingUid || null,
    };
  }
}

async function main() {
  const rawEmail = parseArg('email') || process.env.SUPER_ADMIN_EMAIL;
  if (!rawEmail) {
    console.error(
      'Usage: npm run provision:super-admin --workspace=@utsavly/api -- --email=owner@hamarautsav.com [--name="Platform Owner"] [--revoke]',
    );
    process.exit(1);
  }

  const email = rawEmail.toLowerCase().trim();
  const fullName = parseArg('name') || process.env.SUPER_ADMIN_NAME || 'Hamara Utsav Owner';
  const firebaseUidArg = parseArg('firebase-uid') || process.env.SUPER_ADMIN_FIREBASE_UID;
  const revoke = hasFlag('revoke');
  const providedPassword = process.env.SUPER_ADMIN_INITIAL_PASSWORD;
  const providedPasswordHash = process.env.SUPER_ADMIN_PASSWORD_HASH;
  const pepper = process.env.INVITE_TOKEN_PEPPER || 'utsavly-dev-invite-token-pepper-32chars';

  const existing = await prisma.user.findUnique({ where: { email } });

  if (revoke) {
    if (!existing) {
      console.error(`No account found for ${email}`);
      process.exit(1);
    }
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: PlatformRole.USER },
    });
    const claimRes = await syncFirebaseClaims(email, existing.firebaseUid || firebaseUidArg, false);
    await prisma.auditLog.create({
      data: {
        actorUserId: existing.id,
        action: 'SUPER_ADMIN_REVOKED',
        entityType: 'User',
        entityId: existing.id,
        metadata: { email, firebaseSynced: claimRes.synced },
      },
    });
    console.log(`Revoked SUPER_ADMIN role for ${email}. Firebase claims synced: ${claimRes.synced}`);
    return;
  }

  let explicitHash: string | null = null;
  if (providedPasswordHash && providedPasswordHash.startsWith('$argon2')) {
    explicitHash = providedPasswordHash;
  } else if (providedPassword && providedPassword.length >= 8) {
    explicitHash = await argon2.hash(providedPassword);
  }

  let setupLink: string | null = null;
  let userId: string;
  let firebaseUid = existing?.firebaseUid || firebaseUidArg || null;

  if (existing) {
    const nextAuthProvider =
      explicitHash && existing.firebaseUid
        ? 'LOCAL_AND_GOOGLE'
        : existing.authProvider;
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: PlatformRole.SUPER_ADMIN,
        isSuspended: false,
        accountStatus: 'ACTIVE',
        deletedAt: null,
        suspensionReason: null,
        authProvider: nextAuthProvider,
        ...(explicitHash ? { passwordHash: explicitHash, verificationToken: null } : {}),
        ...(firebaseUidArg && !existing.firebaseUid ? { firebaseUid: firebaseUidArg } : {}),
      },
    });
    userId = updated.id;
    firebaseUid = updated.firebaseUid;
  } else {
    let passwordHash: string | null = explicitHash;
    let verificationToken: string | null = null;

    if (!passwordHash) {
      const rawSetupToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
      verificationToken = `pwdreset:${expiresAt}:${hashTokenWithPepper(rawSetupToken, pepper)}`;
      const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
      setupLink = `${appUrl}/login?resetToken=${rawSetupToken}`;
    }

    const created = await prisma.user.create({
      data: {
        email,
        fullName,
        role: PlatformRole.SUPER_ADMIN,
        passwordHash,
        verificationToken,
        authProvider: firebaseUid ? 'GOOGLE' : 'LOCAL',
        accountStatus: 'ACTIVE',
        emailVerifiedAt: new Date(),
        ...(firebaseUid ? { firebaseUid } : {}),
      },
    });
    userId = created.id;
  }

  const claimRes = await syncFirebaseClaims(email, firebaseUid, true);
  if (claimRes.firebaseUid && !firebaseUid) {
    await prisma.user.update({
      where: { id: userId },
      data: { firebaseUid: claimRes.firebaseUid },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorUserId: userId,
      action: 'SUPER_ADMIN_PROVISIONED',
      entityType: 'User',
      entityId: userId,
      metadata: { email, firebaseSynced: claimRes.synced },
    },
  });

  console.log(`Super Admin provisioned for ${email} (userId=${userId}).`);
  console.log(`Firebase custom claims synced: ${claimRes.synced}${claimRes.reason ? ` (${claimRes.reason})` : ''}`);
  if (setupLink) {
    console.log(`One-time 24h password setup link (keep confidential): ${setupLink}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
