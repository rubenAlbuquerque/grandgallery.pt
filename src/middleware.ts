import { defineMiddleware } from 'astro:middleware';
import { securityHeaders } from './lib/security-headers';

/**
 * Security headers on the answers of the Worker (pages rendered on demand, API). Prerendered pages and
 * files get the same ones from public/_headers. Admin pages (/<code>/admin…) are also never indexed or cached.
 */
export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered) return next();
  const res = await next();
  try {
    for (const [k, v] of Object.entries(securityHeaders(ctx.url.pathname))) if (!res.headers.has(k)) res.headers.set(k, v);
    return res;
  } catch {
    // Immutable headers (e.g. a fetched response passed on as is): copy it.
    const copy = new Response(res.body, res);
    for (const [k, v] of Object.entries(securityHeaders(ctx.url.pathname))) if (!copy.headers.has(k)) copy.headers.set(k, v);
    return copy;
  }
});
