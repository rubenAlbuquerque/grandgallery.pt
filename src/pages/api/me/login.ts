import type { APIRoute } from 'astro';
import { consumeToken, getEntry, GUEST_COOKIE, GUEST_MAX_AGE, guestCookieValue } from '@/lib/waitlist';
import { secureCookie } from '@/lib/http';
import { path, asLocale } from '@/i18n';

export const prerender = false;

/** Magic-link landing for guests: sets the session cookie and opens /me. */
export const GET: APIRoute = async (ctx) => {
  const t = await consumeToken(ctx.url.searchParams.get('token'), 'guest_login');
  const entry = t?.entryId ? await getEntry(t.entryId) : null;
  if (!entry) return ctx.redirect(path('en', '/me?expired=1'), 303);
  ctx.cookies.set(GUEST_COOKIE, guestCookieValue(entry.id), { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });
  return ctx.redirect(path(asLocale(entry.locale), '/me'), 303);
};
