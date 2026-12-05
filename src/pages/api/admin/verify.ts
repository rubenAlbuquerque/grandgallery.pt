import type { APIRoute } from 'astro';
import { ADMIN_COOKIE, adminCookieOptions, newAdminSession, audit } from '@/lib/admin';
import { consumeToken } from '@/lib/waitlist';

export const prerender = false;

/** Admin login link: opens a 12-hour admin session with a new temporary code and opens /<code>/admin. */
export const GET: APIRoute = async (ctx) => {
  const t = await consumeToken(ctx.url.searchParams.get('token'), 'admin_login');
  if (!t) return ctx.redirect('/login?expired=1', 303);
  const session = newAdminSession();
  // SameSite=Strict cookies aren't sent on the cross-site navigation from the mail client,
  // so we set it here and bounce through a same-site redirect.
  ctx.cookies.set(ADMIN_COOKIE, session.value, adminCookieOptions(ctx));
  await audit('login');
  return new Response(`<!doctype html><meta http-equiv="refresh" content="0;url=/${session.code}/admin">`, {
    headers: { 'content-type': 'text/html', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  });
};
