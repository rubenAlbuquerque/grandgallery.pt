/**
 * Login and access to the private pages.
 *
 * One sign-in page for everyone: /login (EN) and /pt/login (PT). The email decides the account:
 * ADMIN_EMAIL gets an admin link, anyone on the list gets a link to their own page.
 *
 * Every login draws a new temporary session code, kept in the signed session cookie. The private pages
 * only exist under that code:
 *   /<code>/admin, /<code>/admin/waitlist, /<code>/admin/promoters   admin (12 h)
 *   /<code>/cliente/<client code>                                     the guest themself, or the admin (7 days)
 *   /<code>/promotor/<ref code>                                       the approved promoter themself (7 days)
 *   /<code>/promoters                                                 approved promoters and the admin
 * (PT: /pt/<code>/…). A page opens only when the code in its URL is the one in the visitor's cookie, so a
 * copied URL, a screenshot or an old URL in the browser history opens nothing.
 * The old addresses without a code (/admin, /cliente/…, …) redirect to the coded page of whoever is signed in,
 * and to /login otherwise.
 */
import type { AstroGlobal } from 'astro';
import { path, type Locale } from '@/i18n';
import { isSessionCode } from './crypto';
import { adminCode } from './admin';
import { currentGuest, GUEST_COOKIE, homePath, readGuestCookie, type Entry } from './waitlist';

/** Messages the login page can show: the link expired, or the email was already confirmed. */
export type LoginNotice = 'expired' | 'already';

export const loginPath = (locale: Locale, notice?: LoginNotice) => path(locale, '/login') + (notice ? `?${notice}=1` : '');

/** Login page for a visitor without a valid session for this URL, keeping the "already confirmed" notice. */
export const loginRedirect = (Astro: AstroGlobal, locale: Locale) =>
  Astro.redirect(loginPath(locale, Astro.url.searchParams.has('already') ? 'already' : undefined), 303);

/** The signed-in guest with their URL code, or null. */
async function guestSession(Astro: AstroGlobal): Promise<{ entry: Entry; code: string } | null> {
  const s = readGuestCookie(Astro.cookies.get(GUEST_COOKIE)?.value);
  const entry = s ? await currentGuest(Astro.cookies) : null;
  return s && entry ? { entry, code: s.code } : null;
}

/** Where a signed-in visitor belongs (admin → /<code>/admin, guest → their own page), or null when signed out. */
export async function signedInHome(Astro: AstroGlobal): Promise<string | null> {
  const admin = adminCode(Astro);
  if (admin) return `/${admin}/admin`;
  const g = await guestSession(Astro);
  return g ? homePath(g.entry, g.code) : null;
}

/**
 * Who is looking at a coded private page (/<code>/…): the guest and/or the admin whose session code is the
 * one in the URL. Both null means the URL's code is nobody's here (expired, copied, or another browser).
 */
export async function urlViewer(Astro: AstroGlobal): Promise<{ guest: Entry | null; code: string; admin: boolean }> {
  const code = Astro.params.s ?? '';
  if (!isSessionCode(code)) return { guest: null, code, admin: false };
  const g = await guestSession(Astro);
  return { guest: g && g.code === code ? g.entry : null, code, admin: adminCode(Astro) === code };
}

/** Admin pages (/<code>/admin/…): the admin with this URL's code. Anyone else → /login. */
export async function adminPageAccess(Astro: AstroGlobal): Promise<Response | null> {
  const v = await urlViewer(Astro);
  return v.admin ? null : Astro.redirect('/login', 303);
}

/**
 * Old addresses without a code (links in emails sent before, bookmarks, the QR code): send the visitor to the
 * same page under their session code — the guest's (preferred when it is their own guest page) or the admin's —
 * or to /login when signed out. `rest` is the page path without locale prefix, e.g. '/cliente/a3f9…'.
 */
export async function toCodedPage(Astro: AstroGlobal, locale: Locale, rest: string, opts: { preferAdmin?: boolean } = {}): Promise<Response> {
  const admin = adminCode(Astro);
  const g = await guestSession(Astro);
  const code = opts.preferAdmin ? (admin ?? g?.code) : (g?.code ?? admin);
  if (!code) return loginRedirect(Astro, locale);
  return Astro.redirect(path(locale, `/${code}${rest}`) + Astro.url.search, 303);
}
