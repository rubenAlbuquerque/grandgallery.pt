import type { APIRoute } from 'astro';
import { GUEST_COOKIE } from '@/lib/waitlist';
import { sameOrigin } from '@/lib/http';

export const prerender = false;

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return new Response('forbidden', { status: 403 });
  ctx.cookies.delete(GUEST_COOKIE, { path: '/' });
  const locale = (await ctx.request.formData().catch(() => null))?.get('locale') === 'pt' ? '/pt/' : '/';
  return ctx.redirect(locale, 303);
};
