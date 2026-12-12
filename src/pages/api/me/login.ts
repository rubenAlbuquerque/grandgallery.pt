import type { APIRoute } from 'astro';
import { consumeToken, getEntry, GUEST_COOKIE, GUEST_MAX_AGE, homePath, isPromoter, newGuestSession, promotersAreaPath, sendNewPassword } from '@/lib/waitlist';
import { secureCookie } from '@/lib/http';
import { afterResponse } from '@/lib/sheets';
import { loginPath } from '@/lib/login';
import { asLocale } from '@/i18n';

export const prerender = false;

/**
 * Login link (from "Forgot your password?" on /login, or from the button of an email): opens a session with a
 * new temporary code and lands on the person's page under it (/<code>/cliente/… or /<code>/promotor/…).
 *   ?next=promoters  → the promoters area
 *   ?reset=1         → "Forgot your password?": a new password is emailed too, and the page says so (?newpass=1)
 */
export const GET: APIRoute = async (ctx) => {
  const t = await consumeToken(ctx.url.searchParams.get('token'), 'guest_login');
  const entry = t?.entryId ? await getEntry(t.entryId) : null;
  if (!entry || entry.status === 'unsubscribed') return ctx.redirect(loginPath('en', 'expired'), 303);
  const session = newGuestSession(entry.id);
  ctx.cookies.set(GUEST_COOKIE, session.value, { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });
  const reset = ctx.url.searchParams.get('reset') === '1' && entry.status === 'confirmed';
  if (reset) await afterResponse(ctx, '[mail] new password', () => sendNewPassword(entry));
  const toArea = ctx.url.searchParams.get('next') === 'promoters' && isPromoter(entry);
  const to = toArea ? promotersAreaPath(asLocale(entry.locale), session.code) : homePath(entry, session.code);
  return ctx.redirect(reset ? `${to}?newpass=1` : to, 303);
};
