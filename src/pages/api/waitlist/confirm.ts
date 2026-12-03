import type { APIRoute } from 'astro';
import { confirm, GUEST_COOKIE, GUEST_MAX_AGE, guestCookieValue } from '@/lib/waitlist';
import { secureCookie } from '@/lib/http';
import { inBackground, syncEntries } from '@/lib/sheets';
import { path, asLocale } from '@/i18n';

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
  const entry = await confirm(ctx.url.searchParams.get('token'));
  if (!entry) return ctx.redirect(path('en', '/me?expired=1'), 303);
  await inBackground(ctx, 'confirm', () => syncEntries([entry.id]));
  ctx.cookies.set(GUEST_COOKIE, guestCookieValue(entry.id), { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });
  return ctx.redirect(path(asLocale(entry.locale), '/me?welcome=1'), 303);
};
