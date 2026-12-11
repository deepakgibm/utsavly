import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Exposes non-secret public Firebase Web SDK config at runtime so prebuilt Docker / Cloud Run
 * containers work without baking NEXT_PUBLIC_FIREBASE_* values into static JS chunks.
 */
export async function GET() {
  const apiKey = (
    process.env.FIREBASE_WEB_API_KEY ||
    process.env['NEXT_PUBLIC_FIREBASE_API_KEY'] ||
    ''
  ).trim();
  const authDomain = (
    process.env.FIREBASE_WEB_AUTH_DOMAIN ||
    process.env['NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN'] ||
    ''
  ).trim();
  const projectId = (
    process.env.FIREBASE_WEB_PROJECT_ID ||
    process.env['NEXT_PUBLIC_FIREBASE_PROJECT_ID'] ||
    process.env.FIREBASE_PROJECT_ID ||
    ''
  ).trim();
  const appId = (
    process.env.FIREBASE_WEB_APP_ID ||
    process.env['NEXT_PUBLIC_FIREBASE_APP_ID'] ||
    ''
  ).trim();
  const messagingSenderId = (
    process.env.FIREBASE_WEB_MESSAGING_SENDER_ID ||
    process.env['NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'] ||
    ''
  ).trim();
  const storageBucket = (
    process.env.FIREBASE_WEB_STORAGE_BUCKET ||
    process.env['NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET'] ||
    ''
  ).trim();

  const configured = Boolean(apiKey && authDomain && projectId && appId);

  return NextResponse.json(
    configured
      ? {
          configured: true,
          config: {
            apiKey,
            authDomain,
            projectId,
            appId,
            ...(messagingSenderId ? { messagingSenderId } : {}),
            ...(storageBucket ? { storageBucket } : {}),
          },
        }
      : { configured: false, config: null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
