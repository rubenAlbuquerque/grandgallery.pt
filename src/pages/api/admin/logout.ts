import type { APIRoute } from 'astro';
import { ADMIN_COOKIE } from '@/lib/admin';
import { sameOrigin } from '@/lib/http';

export const prerender = false;

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return new Response('forbidden', { status: 403 });
  ctx.cookies.delete(ADMIN_COOKIE, { path: '/' });
  return ctx.redirect('/admin/login', 303);
};
