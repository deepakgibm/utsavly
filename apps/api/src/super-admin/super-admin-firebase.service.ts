import { Injectable, Logger } from '@nestjs/common';
import { getApps } from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { PlatformRole } from '@prisma/client';
import { FirebaseAdminService } from '../auth/firebase-admin.service';

export interface FirebaseSyncResult {
  synced: boolean;
  firebaseUid?: string | null;
  reason?: string;
}

@Injectable()
export class SuperAdminFirebaseService {
  private readonly logger = new Logger(SuperAdminFirebaseService.name);

  constructor(private readonly firebaseAdmin: FirebaseAdminService) {}

  private getAuth(): Auth | null {
    if (!this.firebaseAdmin.isConfigured()) {
      return null;
    }
    const apps = getApps();
    const app =
      apps.find((candidate) => candidate.name === 'utsavly-firebase-admin') || apps[0];
    if (!app) return null;
    return getAuth(app);
  }

  async createUser(params: {
    email: string;
    fullName: string;
    phone?: string | null;
  }): Promise<FirebaseSyncResult> {
    const auth = this.getAuth();
    if (!auth) {
      return { synced: false, reason: 'Firebase Admin SDK not configured in this environment' };
    }
    try {
      const existing = await auth.getUserByEmail(params.email).catch(() => null);
      if (existing) {
        return { synced: true, firebaseUid: existing.uid };
      }
      const created = await auth.createUser({
        email: params.email,
        displayName: params.fullName,
        ...(params.phone ? { phoneNumber: params.phone } : {}),
        emailVerified: false,
      });
      return { synced: true, firebaseUid: created.uid };
    } catch (err: any) {
      this.logger.warn(`Firebase createUser skipped for ${params.email}: ${err?.message || err}`);
      return { synced: false, reason: err?.message || 'Firebase Admin error' };
    }
  }

  async generatePasswordSetupLink(email: string): Promise<string | null> {
    const auth = this.getAuth();
    if (!auth) return null;
    try {
      return await auth.generatePasswordResetLink(email);
    } catch (err: any) {
      this.logger.warn(`Firebase generatePasswordResetLink skipped: ${err?.message || err}`);
      return null;
    }
  }

  async syncUserEmailAndStatus(params: {
    firebaseUid?: string | null;
    email?: string;
    fullName?: string;
    disabled?: boolean;
  }): Promise<FirebaseSyncResult> {
    if (!params.firebaseUid) {
      return { synced: false, reason: 'User has no linked Firebase UID' };
    }
    const auth = this.getAuth();
    if (!auth) {
      return { synced: false, reason: 'Firebase Admin SDK not configured' };
    }
    try {
      await auth.updateUser(params.firebaseUid, {
        ...(params.email ? { email: params.email } : {}),
        ...(params.fullName ? { displayName: params.fullName } : {}),
        ...(params.disabled !== undefined ? { disabled: params.disabled } : {}),
      });
      if (params.disabled) {
        await auth.revokeRefreshTokens(params.firebaseUid);
      }
      return { synced: true, firebaseUid: params.firebaseUid };
    } catch (err: any) {
      this.logger.warn(`Firebase updateUser skipped for ${params.firebaseUid}: ${err?.message || err}`);
      return { synced: false, reason: err?.message || 'Firebase Admin error' };
    }
  }

  async syncSuperAdminClaims(firebaseUid: string, enabled: boolean): Promise<FirebaseSyncResult> {
    const auth = this.getAuth();
    if (!auth) {
      return { synced: false, reason: 'Firebase Admin SDK not configured' };
    }
    try {
      const userRecord = await auth.getUser(firebaseUid);
      const existingClaims = userRecord.customClaims || {};
      const nextClaims: Record<string, unknown> = { ...existingClaims };
      if (enabled) {
        nextClaims.superAdmin = true;
        nextClaims.role = PlatformRole.SUPER_ADMIN;
      } else {
        delete nextClaims.superAdmin;
        if (nextClaims.role === PlatformRole.SUPER_ADMIN) {
          nextClaims.role = PlatformRole.USER;
        }
      }
      await auth.setCustomUserClaims(firebaseUid, nextClaims);
      await auth.revokeRefreshTokens(firebaseUid);
      return { synced: true, firebaseUid };
    } catch (err: any) {
      this.logger.warn(`Firebase custom claim sync skipped for ${firebaseUid}: ${err?.message || err}`);
      return { synced: false, reason: err?.message || 'Firebase Admin error' };
    }
  }

  async deleteFirebaseUser(firebaseUid?: string | null): Promise<FirebaseSyncResult> {
    if (!firebaseUid) {
      return { synced: false, reason: 'User has no linked Firebase UID' };
    }
    const auth = this.getAuth();
    if (!auth) {
      return { synced: false, reason: 'Firebase Admin SDK not configured' };
    }
    try {
      await auth.deleteUser(firebaseUid);
      return { synced: true, firebaseUid };
    } catch (err: any) {
      this.logger.warn(`Firebase deleteUser failed for ${firebaseUid}: ${err?.message || err}`);
      return { synced: false, reason: err?.message || 'Firebase deleteUser failed' };
    }
  }
}
