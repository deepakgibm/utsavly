import { NextRequest, NextResponse } from 'next/server';

/**
 * Runtime reverse proxy from Next.js origin (/api/v1/* and /uploads/*) to NestJS API,
 * plus canonical www-to-apex HTTPS redirect when APP_URL / NEXT_PUBLIC_APP_URL is configured.
 * Evaluated per request from runtime env vars so one immutable Docker image works identically
 * in local dev, Docker Compose (http://api:4000), and Cloud Run (https://...).
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (
    pathname === '/api/v1' ||
    pathname.startsWith('/api/v1/') ||
    pathname.startsWith('/uploads/')
  ) {
    const internalApiUrl = (
      process.env.API_URL ||
      process.env.INTERNAL_API_URL ||
      'http://127.0.0.1:4000'
    ).replace(/\/$/, '');
    const targetUrl = new URL(`${pathname}${search}`, internalApiUrl);
    return NextResponse.rewrite(targetUrl);
  }

  const incomingHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(':')[0]
    .toLowerCase();

  const configuredOrigin = (
    process.env.APP_URL ||
    process.env['NEXT_PUBLIC_APP_URL'] ||
    ''
  ).trim();
  if (
    configuredOrigin.startsWith('https://') &&
    (request.method === 'GET' || request.method === 'HEAD') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/_next/')
  ) {
    try {
      const canonical = new URL(configuredOrigin);
      if (incomingHost && incomingHost === `www.${canonical.hostname.toLowerCase()}`) {
        return NextResponse.redirect(new URL(`${pathname}${search}`, canonical.origin), 308);
      }
    } catch {
      // ignore invalid configuredOrigin
    }
  }

  const response = NextResponse.next();
  // Prevent CDNs (e.g. Firebase Hosting / Fastly) from caching HTML/RSC shells across deployments
  // with stale _next/static chunk hashes (which causes ChunkLoadError after a Cloud Run release).
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  response.headers.set('CDN-Cache-Control', 'no-store');
  if (incomingHost.endsWith('.run.app')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}

export const config = {
  matcher: ['/api/v1/:path*', '/uploads/:path*', '/((?!_next/static|_next/image|icons/|images/|manifest\\.webmanifest|sw\\.js|offline\\.html).*)'],
};
