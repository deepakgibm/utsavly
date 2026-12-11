const DEFAULT_PUBLIC_ORIGIN = 'https://hamarautsav.com';

/**
 * Resolves the configured public application origin without hardcoding legacy domains.
 * Reads runtime APP_URL or NEXT_PUBLIC_APP_URL before falling back to hamarautsav.com.
 */
export function getConfiguredAppOrigin(): string {
  const configured = (
    process.env.APP_URL ||
    process.env['NEXT_PUBLIC_APP_URL'] ||
    process.env.NEXT_PUBLIC_APP_URL ||
    ''
  ).trim();
  if (configured) return configured.replace(/\/$/, '');
  return DEFAULT_PUBLIC_ORIGIN;
}

/**
 * Returns the configured public host (scheme stripped) for display hints and calendar UIDs.
 */
export function getConfiguredAppHost(): string {
  return getConfiguredAppOrigin()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '');
}

/**
 * Resolves the server-side metadata/sitemap origin, keeping localhost only for non-production dev.
 */
export function getServerMetadataOrigin(): string {
  const configured = (
    process.env.APP_URL ||
    process.env['NEXT_PUBLIC_APP_URL'] ||
    process.env.NEXT_PUBLIC_APP_URL ||
    ''
  ).trim();
  if (configured) return configured.replace(/\/$/, '');
  return process.env.NODE_ENV === 'production'
    ? DEFAULT_PUBLIC_ORIGIN
    : 'http://localhost:3000';
}
