import type { APIContext } from 'astro';

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export function clientIp(ctx: APIContext): string | undefined {
  // Cloudflare sets this header itself (a client's own value is overwritten). Never trust x-forwarded-for.
  const fromCloudflare = ctx.request.headers.get('cf-connecting-ip');
  if (fromCloudflare) return fromCloudflare;
  try {
    return ctx.clientAddress;
  } catch {
    return undefined;
  }
}

type EdgeCache = { match(req: Request): Promise<Response | undefined>; put(req: Request, res: Response): Promise<void> };
type WaitUntilLocals = { cfContext?: { waitUntil(p: Promise<unknown>): void } };

/**
 * A GET answer kept `seconds` in Cloudflare's cache of the data centre that served it (Cache API), so most
 * requests never reach the code behind it (a database read, a call to Gravatar…). A Worker's own
 * Cache-Control does not do this by itself. `browser` is the Cache-Control the visitor's browser gets.
 * Without a Cache API (local dev, *.workers.dev addresses) the answer is simply produced every time.
 */
export async function edgeCached(ctx: APIContext, seconds: number, browser: string, produce: () => Promise<Response>): Promise<Response> {
  const cache = (globalThis as { caches?: { default?: EdgeCache } }).caches?.default;
  const key = new Request(ctx.url.toString(), { method: 'GET' });
  const withBrowserHeader = (r: Response) => {
    const out = new Response(r.body, r);
    out.headers.set('cache-control', browser);
    return out;
  };
  const hit = await cache?.match(key).catch(() => undefined);
  if (hit) return withBrowserHeader(hit);
  const res = await produce();
  if (cache && (res.status === 200 || res.status === 404)) {
    const stored = new Response(res.clone().body, res);
    stored.headers.set('cache-control', `public, max-age=${seconds}`);
    const put = cache.put(key, stored).catch(() => undefined);
    const cf = (ctx.locals as WaitUntilLocals).cfContext;
    if (cf) cf.waitUntil(put);
    else await put;
  }
  return withBrowserHeader(res);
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
