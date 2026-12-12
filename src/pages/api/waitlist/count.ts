import type { APIRoute } from 'astro';
import { confirmedCount } from '@/lib/waitlist';
import { site } from '@/config/site';

export const prerender = false;

/**
 * Public counter, rounded down to the nearest 10 and hidden below `minCounter`. Cached 1 h at the edge: every miss wakes
 * the database (Netlify bills its compute while awake, at least a few minutes per wake), and a 10-step counter
 * doesn't need to be fresher.
 */
export const GET: APIRoute = async () => {
  const n = await confirmedCount().catch(() => 0);
  const show = n >= site.minCounter;
  return new Response(JSON.stringify({ show, n: show ? Math.floor(n / 10) * 10 : null }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=0', 'netlify-cdn-cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
  });
};
