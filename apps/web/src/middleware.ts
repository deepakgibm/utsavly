import { NextRequest, NextResponse } from 'next/server';

/**
 * Runtime reverse proxy from Next.js origin (/api/v1/* and /uploads/*) to NestJS API.
 * Evaluated per request from process.env.API_URL so one immutable Docker image works
 * identically in local dev, Docker Compose (http://api:4000), and Cloud Run (https://...).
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
  return NextResponse.next();
}

export const config = {
  matcher: ['/api/v1/:path*', '/uploads/:path*'],
};
