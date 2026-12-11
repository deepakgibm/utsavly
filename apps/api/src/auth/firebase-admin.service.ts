import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { App, ServiceAccount } from 'firebase-admin/app';
import type { DecodedIdToken } from 'firebase-admin/auth';

@Injectable()
export class FirebaseAdminService {
  private readonly logger = new Logger(FirebaseAdminService.name);
  private appInstance: App | null = null;

  constructor(private readonly config: ConfigService) {}

  private getProjectId(): string {
    return (
      this.config.get<string>('FIREBASE_PROJECT_ID') ||
      this.config.get<string>('GOOGLE_CLOUD_PROJECT') ||
      ''
    ).trim();
  }

  isConfigured(): boolean {
    return Boolean(
      this.getProjectId() ||
        this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON') ||
        this.config.get<string>('GOOGLE_APPLICATION_CREDENTIALS'),
    );
  }

  private async getOrInitApp(): Promise<App> {
    if (this.appInstance) return this.appInstance;

    const { applicationDefault, cert, getApps, initializeApp } = await import('firebase-admin/app');

    const existing = getApps().find((a) => a.name === 'utsavly-firebase-admin');
    if (existing) {
      this.appInstance = existing;
      return existing;
    }

    const rawJson = (this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON') || '').trim();
    const projectId = this.getProjectId();

    if (rawJson) {
      let parsed: ServiceAccount & { project_id?: string };
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        throw new ServiceUnavailableException('Invalid FIREBASE_SERVICE_ACCOUNT_JSON configuration');
      }
      this.appInstance = initializeApp(
        {
          credential: cert(parsed),
          projectId: projectId || parsed.project_id || parsed.projectId,
        },
        'utsavly-firebase-admin',
      );
      return this.appInstance;
    }

    if (!projectId && !this.config.get<string>('GOOGLE_APPLICATION_CREDENTIALS')) {
      throw new ServiceUnavailableException(
        'Firebase Authentication is not configured on the server (missing FIREBASE_PROJECT_ID)',
      );
    }

    // Use Application Default Credentials in Cloud Run (K_SERVICE) or when GOOGLE_APPLICATION_CREDENTIALS is set.
    // Locally without a service-account JSON file, initializing with projectId allows verifyIdToken() to verify
    // signatures against Google public x509 certificates without triggering gcloud end-user ADC errors.
    const useAdc = Boolean(
      this.config.get<string>('GOOGLE_APPLICATION_CREDENTIALS') ||
        this.config.get<string>('K_SERVICE') ||
        this.config.get<string>('FIREBASE_USE_ADC') === 'true',
    );

    this.appInstance = initializeApp(
      useAdc
        ? {
            credential: applicationDefault(),
            ...(projectId ? { projectId } : {}),
          }
        : { projectId },
      'utsavly-firebase-admin',
    );
    return this.appInstance;
  }

  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    if (!idToken || typeof idToken !== 'string' || idToken.trim().length < 20) {
      throw new UnauthorizedException('Invalid Firebase ID token');
    }

    const app = await this.getOrInitApp();
    const { getAuth } = await import('firebase-admin/auth');
    const checkRevoked = this.config.get<string>('FIREBASE_CHECK_REVOKED') === 'true';

    try {
      const decoded = await getAuth(app).verifyIdToken(idToken.trim(), checkRevoked);
      if (!decoded?.uid) {
        throw new UnauthorizedException('Invalid Firebase ID token payload');
      }
      return decoded;
    } catch (err: any) {
      if (err instanceof UnauthorizedException || err instanceof ServiceUnavailableException) {
        throw err;
      }
      const code = typeof err?.code === 'string' ? err.code : '';
      this.logger.warn(`Firebase ID token verification failed (${code || 'unknown'})`);
      if (code === 'auth/id-token-expired') {
        throw new UnauthorizedException('Firebase authentication session has expired. Please sign in again.');
      }
      if (code === 'auth/id-token-revoked') {
        throw new UnauthorizedException('Firebase authentication session has been revoked. Please sign in again.');
      }
      throw new UnauthorizedException('Invalid or expired Firebase authentication token');
    }
  }
}
