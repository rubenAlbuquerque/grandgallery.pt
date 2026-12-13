import type { APIRoute } from 'astro';
import { confirmedCount } from '@/lib/waitlist';
import { edgeCached } from '@/lib/http';
import { site } from '@/config/site';

export const prerender = false;

/**
 * Public counter, rounded down to the nearest 10 and hidden below `minCounter`. Kept 1 h in Cloudflare's cache:
 * a 10-step counter doesn't need to be fresher, and every miss is a database read (D1 bills rows read).
 */
export const GET: APIRoute = (ctx) =>
  edgeCached(ctx, 3600, 'public, max-age=0', async () => {
    const n = await confirmedCount().catch(() => 0);
    const show = n >= site.minCounter;
    return new Response(JSON.stringify({ show, n: show ? Math.floor(n / 10) * 10 : null }), { headers: { 'content-type': 'application/json' } });
  });
