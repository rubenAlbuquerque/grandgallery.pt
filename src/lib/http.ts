import type { APIContext } from 'astro';

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export function clientIp(ctx: APIContext): string | undefined {
  // Netlify sets this header itself (clients can't spoof it). Never trust x-forwarded-for.
  const fromNetlify = ctx.request.headers.get('x-nf-client-connection-ip');
  if (fromNetlify) return fromNetlify;
  try {
    return ctx.clientAddress;
  } catch {
    return undefined;
  }
}

/** Basic CSRF defence for cookie-authenticated POSTs: the Origin must be our own. */
export function sameOrigin(ctx: APIContext): boolean {
  const origin = ctx.request.headers.get('origin');
  if (!origin) return false;
  return origin === ctx.url.origin;
}

export const secureCookie = (ctx: APIContext) => ({
  httpOnly: true,
  secure: ctx.url.protocol === 'https:',
  sameSite: 'lax' as const,
  path: '/',
});
