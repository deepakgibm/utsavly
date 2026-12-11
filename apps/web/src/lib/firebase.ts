'use client';

import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  messagingSenderId?: string;
  storageBucket?: string;
}

let cachedConfigPromise: Promise<FirebaseWebConfig | null> | null = null;
let cachedAuthPromise: Promise<Auth | null> | null = null;

function readBuildTimeFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '').trim();
  const authDomain = (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '').trim();
  const projectId = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '').trim();
  const appId = (process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '').trim();
  const messagingSenderId = (process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '').trim();
  const storageBucket = (process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '').trim();

  if (apiKey && authDomain && projectId && appId) {
    return {
      apiKey,
      authDomain,
      projectId,
      appId,
      ...(messagingSenderId ? { messagingSenderId } : {}),
      ...(storageBucket ? { storageBucket } : {}),
    };
  }
  return null;
}

async function resolveFirebaseConfig(): Promise<FirebaseWebConfig | null> {
  const buildTime = readBuildTimeFirebaseConfig();
  if (buildTime) return buildTime;

  if (!cachedConfigPromise) {
    cachedConfigPromise = fetch('/api/auth/firebase-config', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { configured?: boolean; config?: FirebaseWebConfig | null };
        return data.configured && data.config ? data.config : null;
      })
      .catch(() => null);
  }
  return cachedConfigPromise;
}

export async function getFirebaseAuthClient(): Promise<Auth | null> {
  if (typeof window === 'undefined') return null;
  if (cachedAuthPromise) return cachedAuthPromise;

  cachedAuthPromise = (async () => {
    const config = await resolveFirebaseConfig();
    if (!config) return null;

    const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(config);
    const auth = getAuth(app);
    auth.useDeviceLanguage();
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {
      // Fallback gracefully if IndexedDB persistence is restricted in private mode
    }
    return auth;
  })();

  const resolved = await cachedAuthPromise;
  if (!resolved) {
    cachedAuthPromise = null;
  }
  return resolved;
}

export function mapFirebaseAuthError(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: unknown }).code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/cancelled-popup-request':
      return 'Another Google sign-in attempt is already in progress.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase Console.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled in Firebase Authentication yet.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google Sign-In. Please try again.';
    case 'auth/user-disabled':
      return 'This Google account has been disabled.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with a different sign-in method for this email.';
    default:
      if (error instanceof Error && error.message) return error.message;
      return 'Unable to sign in with Google right now. Please try again.';
  }
}

function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export async function signInWithGoogleFirebase(): Promise<
  { idToken: string; redirected: false } | { redirected: true }
> {
  const auth = await getFirebaseAuthClient();
  if (!auth) {
    throw new Error(
      'Google Sign-In is not configured yet. Add your Firebase Web App credentials in environment variables.',
    );
  }

  const provider = createGoogleProvider();
  try {
    const credential = await signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken();
    return { idToken, redirected: false };
  } catch (err: unknown) {
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return { redirected: true };
    }
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function consumeGoogleRedirectIdToken(): Promise<string | null> {
  const auth = await getFirebaseAuthClient();
  if (!auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (!result?.user) return null;
    return await result.user.getIdToken();
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signOutFirebase(): Promise<void> {
  try {
    if (getApps().length === 0) return;
    const auth = getAuth(getApp());
    await signOut(auth);
  } catch {
    // Ignore Firebase sign-out errors so local session cleanup always completes
  }
}
