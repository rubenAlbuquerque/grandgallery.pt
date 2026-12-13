import type { APIRoute } from 'astro';
import { clientIp } from '@/lib/http';
import { afterResponse } from '@/lib/sheets';
import { recordVisit } from '@/lib/visits';

export const prerender = false;

/** Visit of a public page (sent once per page load by src/scripts/site.ts). Answers at once; the insert runs after. */
export const POST: APIRoute = async (ctx) => {
  let body: { page?: string; source?: string } = {};
  try {
    body = JSON.parse((await ctx.request.text()).slice(0, 500));
  } catch {
    /* ignore */
  }
  const ua = ctx.request.headers.get('user-agent') ?? '';
  await afterResponse(ctx, '[visits]', () => recordVisit(clientIp(ctx), ua, String(body.page ?? ''), body.source));
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
};
