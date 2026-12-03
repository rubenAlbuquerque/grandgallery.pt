import type { APIRoute } from 'astro';
import { ADMIN_COOKIE, adminCookieOptions, adminCookieValue, audit } from '@/lib/admin';
import { consumeToken } from '@/lib/waitlist';

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
  const t = await consumeToken(ctx.url.searchParams.get('token'), 'admin_login');
  if (!t) return ctx.redirect('/admin/login?expired=1', 303);
  // SameSite=Strict cookies aren't sent on the cross-site navigation from the mail client,
  // so we set it here and bounce through a same-site redirect.
  ctx.cookies.set(ADMIN_COOKIE, adminCookieValue(), adminCookieOptions(ctx));
  await audit('login');
  return new Response(`<!doctype html><meta http-equiv="refresh" content="0;url=/admin">`, { headers: { 'content-type': 'text/html' } });
};
