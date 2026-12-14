/**
 * /<session code>/cliente/<client code>: private. Only the guest themself or the admin, each under their own
 * session code (see src/lib/login.ts). Redirects only work from page files, so these return either a Response
 * (the page file returns it) or what the page needs to render.
 */
import type { AstroGlobal } from 'astro';
import type { Locale } from '@/i18n';
import { adminCode } from './admin';
import { loginRedirect, toCodedPage, urlViewer } from './login';
import { currentGuest, getEntryByClientCode, homePath, isPromoter, promoterPath, type Entry } from './waitlist';

export async function clientPageAccess(Astro: AstroGlobal, locale: Locale): Promise<Response | { entry: Entry; own: boolean }> {
  const { guest, code, admin } = await urlViewer(Astro);
  if (!guest && !admin) return loginRedirect(Astro, locale); // the URL's code is nobody's session here

  const entry = await getEntryByClientCode((Astro.params.code ?? '').toLowerCase());
  if (entry && entry.status !== 'unsubscribed') {
    const own = guest?.id === entry.id;
    // Approved promoters use their promoter page. Local DEV: ?as=client keeps the guest page open for UI checks.
    const asClient = import.meta.env.DEV && Astro.url.searchParams.get('as') === 'client';
    if (own && isPromoter(entry) && !asClient) return Astro.redirect(promoterPath(entry, code) + Astro.url.search, 303);
    if (own || admin) return { entry, own };
  }
  // Not the viewer's page, or no such page: the guest goes to their own page, the admin to the list.
  if (guest) return Astro.redirect(homePath(guest, code), 303);
  return Astro.redirect(`/${code}/admin/waitlist`, 303);
}

/** Old address /cliente/<client code> (and the QR code): the coded page of the guest (their own page) or the admin. */
export async function clientPageRedirect(Astro: AstroGlobal, locale: Locale): Promise<Response> {
  const clientCode = (Astro.params.code ?? '').toLowerCase();
  const guest = await currentGuest(Astro.cookies);
  // Someone else's QR: the admin at the door, if signed in as admin in this browser.
  const preferAdmin = !!adminCode(Astro) && guest?.clientCode !== clientCode;
  return toCodedPage(Astro, locale, `/cliente/${clientCode}`, { preferAdmin });
}
