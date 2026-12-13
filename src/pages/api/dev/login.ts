import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db/client';
import { waitlistEntries } from '@/lib/db/schema';
import { normalizeEmail } from '@/lib/email-normalize';
import { secureCookie } from '@/lib/http';
import { ADMIN_COOKIE, adminCookieOptions, adminEmail, newAdminSession } from '@/lib/admin';
import { GUEST_COOKIE, GUEST_MAX_AGE, homePath, newGuestSession } from '@/lib/waitlist';

export const prerender = false;

/**
 * LOCAL DEVELOPMENT ONLY (`pnpm dev`): sign in as anyone by email, with no password and no email sent.
 * In a build (`astro build`, Cloudflare) import.meta.env.DEV is false, so this always answers 404 there.
 *   ADMIN_EMAIL     → the admin
 *   on the list     → that guest or promoter; a pending entry is marked confirmed first (as if the link was clicked)
 * Used by the "Development mode" box on /login (src/views/Login.astro).
 */
export const POST: APIRoute = async (ctx) => {
  if (!import.meta.env.DEV) return new Response('Not found', { status: 404 });
  const form = await ctx.request.formData().catch(() => null);
  const typed = String(form?.get('email') ?? '').trim().toLowerCase();
  const back = (msg: string) => ctx.redirect(`/login?dev=${encodeURIComponent(msg)}`, 303);
  if (!typed) return back('Escreve um email.');

  if (typed === adminEmail()) {
    const session = newAdminSession();
    ctx.cookies.set(ADMIN_COOKIE, session.value, adminCookieOptions(ctx));
    return ctx.redirect(`/${session.code}/admin`, 303);
  }

  const db = await getDb();
  let entry = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.email, normalizeEmail(typed))).limit(1))[0];
  if (!entry) return back(`${typed} não está na base de dados local. Inscreve-te primeiro em /waitlist.`);
  if (entry.status === 'unsubscribed') return back(`${typed} saiu da lista.`);
  if (entry.status === 'pending') {
    entry = (
      await db
        .update(waitlistEntries)
        .set({ status: 'confirmed', confirmedAt: new Date() })
        .where(eq(waitlistEntries.id, entry.id))
        .returning()
    )[0]!;
  }
  const session = newGuestSession(entry.id);
  ctx.cookies.set(GUEST_COOKIE, session.value, { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });
  return ctx.redirect(homePath(entry, session.code), 303);
};
