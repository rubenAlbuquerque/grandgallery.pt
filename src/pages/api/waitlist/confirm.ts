import type { APIRoute } from 'astro';
import { confirm, GUEST_COOKIE, GUEST_MAX_AGE, homePath, newGuestSession } from '@/lib/waitlist';
import { secureCookie } from '@/lib/http';
import { inBackground, syncEntries } from '@/lib/sheets';
import { loginPath } from '@/lib/login';
import { asLocale } from '@/i18n';

export const prerender = false;

/**
 * Link in the confirmation email. Opens a session with a new temporary code and lands on the guest page
 * /<code>/cliente/<client code> — or, for approved promoters, /<code>/promotor/<ref code> — with:
 *   ?welcome=1  first confirmation
 *   ?updated=1  new details sent with an email already on the list replaced the old ones
 * Already confirmed and nothing to do (e.g. a second click): the login page with "already confirmed" —
 * no session, because an old, used link must not work as a login.
 */
export const GET: APIRoute = async (ctx) => {
  const result = await confirm(ctx.url.searchParams.get('token'));
  if (!result) return ctx.redirect(loginPath('en', 'expired'), 303);
  const { entry, already, updated } = result;
  if (already) return ctx.redirect(loginPath(asLocale(entry.locale), 'already'), 303);
  await inBackground(ctx, 'confirm', () => syncEntries([entry.id]));
  const session = newGuestSession(entry.id);
  ctx.cookies.set(GUEST_COOKIE, session.value, { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });
  return ctx.redirect(`${homePath(entry, session.code)}?${updated ? 'updated' : 'welcome'}=1`, 303);
};
