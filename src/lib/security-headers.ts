// Pure helper (no Astro imports) so it can be unit-tested. Keep in step with public/_headers.

const BASE = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000',
};

/** Admin pages: /admin/… and /<session code>/admin/… (see src/lib/login.ts). */
export const isAdminPath = (pathname: string) => /^\/(?:[A-Za-z0-9_-]{16}\/)?admin(?:\/|$)/.test(pathname);

/** The headers every answer of the Worker gets (a header the route set itself is kept). */
export function securityHeaders(pathname: string): Record<string, string> {
  return isAdminPath(pathname) ? { ...BASE, 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' } : { ...BASE };
}
