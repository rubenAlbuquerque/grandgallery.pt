/**
 * Who may open the promoter pages. Both are private and live under the viewer's session code
 * (/<code>/promotor/<ref code>, /<code>/promoters; see src/lib/login.ts).
 * Redirects only work from page files, so these return either a Response (the page file returns it)
 * or what the page needs to render.
 */
import type { AstroGlobal } from 'astro';
import type { Locale } from '@/i18n';
import { loginRedirect, urlViewer } from './login';
import { homePath, isPromoter, promoterPath, type Entry } from './waitlist';

/**
 * /<code>/promotor/<ref code>: only the approved promoter themself.
 * Anyone else signed in (guests, applicants not approved yet) → their own guest page.
 * Another promoter's ref code → their own promoter page. The admin has no promoter page.
 */
export async function personalPageAccess(Astro: AstroGlobal, locale: Locale): Promise<Response | { promoter: Entry; code: string }> {
  const { guest, code, admin } = await urlViewer(Astro);
  if (!guest) return admin ? Astro.redirect(`/${code}/admin/promoters`, 303) : loginRedirect(Astro, locale);
  if (!isPromoter(guest)) return Astro.redirect(homePath(guest, code), 303);
  if (guest.refCode !== (Astro.params.code ?? '').toLowerCase()) return Astro.redirect(promoterPath(guest, code) + Astro.url.search, 303);
  return { promoter: guest, code };
}

/**
 * /<code>/promoters (ranking, commissions, kit): the admin sees it here. Promoters have it as the
 * "Promoters area" tab of their own page, so they go there, opened on that tab (#area).
 */
export async function promotersAreaAccess(Astro: AstroGlobal, locale: Locale): Promise<Response | { viewer: Entry | null; code: string }> {
  const { guest, code, admin } = await urlViewer(Astro);
  if (isPromoter(guest)) return Astro.redirect(`${promoterPath(guest, code)}#area`, 303);
  if (admin) return { viewer: null, code };
  // Signed in but not an approved promoter: back to their own page. Otherwise: login.
  if (guest) return Astro.redirect(homePath(guest, code), 303);
  return loginRedirect(Astro, locale);
}
