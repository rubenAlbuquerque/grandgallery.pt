import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { ADMIN_COOKIE, adminCookieOptions, newAdminSession } from '@/lib/admin';
import { getDb } from '@/lib/db/client';
import { waitlistEntries } from '@/lib/db/schema';
import { normalizeEmail } from '@/lib/email-normalize';
import { secureCookie } from '@/lib/http';
import {
  clientPath,
  GUEST_COOKIE,
  GUEST_MAX_AGE,
  isPromoter,
  newGuestSession,
  promoterPath,
} from '@/lib/waitlist';

export const prerender = false;

const PERSONA = 'gg_dev_persona';

/**
 * LOCAL DEVELOPMENT ONLY: switch between admin / client / promoter sessions.
 * Production builds always 404 (`import.meta.env.DEV` is false).
 * Remembers the last guest email in `gg_dev_persona` so Admin → Client/Promoter works.
 */
export const GET: APIRoute = async (ctx) => {
  if (!import.meta.env.DEV) return new Response('Not found', { status: 404 });

  const as = ctx.url.searchParams.get('as');
  const typed = String(ctx.url.searchParams.get('email') ?? '').trim().toLowerCase();
  const persona = ctx.cookies.get(PERSONA)?.value?.trim().toLowerCase() ?? '';
  const email = typed || persona;
  const back = (msg: string) => ctx.redirect(`/login?dev=${encodeURIComponent(msg)}`, 303);

  const savePersona = (value: string) => {
    ctx.cookies.set(PERSONA, value, {
      path: '/',
      sameSite: 'lax',
      httpOnly: true,
      maxAge: 30 * 24 * 3600,
      secure: ctx.url.protocol === 'https:',
    });
  };

  if (as === 'admin') {
    if (email) savePersona(email);
    const session = newAdminSession();
    ctx.cookies.set(ADMIN_COOKIE, session.value, adminCookieOptions(ctx));
    return ctx.redirect(`/${session.code}/admin`, 303);
  }

  if (as !== 'client' && as !== 'promoter') return back('Escolhe client, promoter ou admin.');
  if (!email) return back('Sem email de persona. Entra primeiro como cliente/promotor.');

  const db = await getDb();
  let entry = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.email, normalizeEmail(email))).limit(1))[0];
  if (!entry) return back(`${email} não está na base local.`);
  if (entry.status === 'unsubscribed') return back(`${email} saiu da lista.`);
  if (entry.status === 'pending') {
    entry = (
      await db
        .update(waitlistEntries)
        .set({ status: 'confirmed', confirmedAt: new Date() })
        .where(eq(waitlistEntries.id, entry.id))
        .returning()
    )[0]!;
  }

  if (as === 'promoter' && !isPromoter(entry)) return back(`${email} não é promoter aprovado.`);

  savePersona(entry.emailRaw);
  const session = newGuestSession(entry.id);
  ctx.cookies.set(GUEST_COOKIE, session.value, { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });

  if (as === 'client') return ctx.redirect(`${clientPath(entry, session.code)}?as=client`, 303);
  return ctx.redirect(promoterPath(entry, session.code), 303);
};
