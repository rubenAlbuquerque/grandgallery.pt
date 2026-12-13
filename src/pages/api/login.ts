import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, clientIp, sameOrigin, secureCookie } from '@/lib/http';
import { allow } from '@/lib/rate-limit';
import { hashIp } from '@/lib/crypto';
import { normalizeEmail } from '@/lib/email-normalize';
import { ADMIN_COOKIE, adminCookieOptions, adminEmail, audit, checkAdminPassword, newAdminSession } from '@/lib/admin';
import { GUEST_COOKIE, GUEST_MAX_AGE, homePath, newGuestSession, passwordLogin } from '@/lib/waitlist';

export const prerender = false;

const Body = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(200),
});

/**
 * Email + password login (/login), for guests and promoters. The password is the one in the
 * "Email confirmed" email (or a newer one from "Forgot your password?", /api/login/link).
 * Right → a session with a new temporary code, and the page to go to: the promoter page for approved
 * promoters, the guest page for everyone else. Wrong → 'invalid', whatever the reason.
 * The admin (ADMIN_EMAIL) signs in here with the ADMIN_PASSWORD secret when it is set, or with the emailed link.
 */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: 'forbidden' }, 403);
  const parsed = Body.safeParse(await ctx.request.json().catch(() => null));
  if (!parsed.success) return json({ error: 'invalid' }, 400);
  const email = normalizeEmail(parsed.data.email);

  // Password guessing: at most 20 tries an hour from one network, 10 an hour on one account.
  if (!(await allow(`pwlogin:ip:${hashIp(clientIp(ctx)) ?? 'unknown'}`, 20, 3600))) return json({ error: 'rate' }, 429);
  if (!(await allow(`pwlogin:email:${email}`, 10, 3600))) return json({ error: 'rate' }, 429);

  if (parsed.data.email.trim().toLowerCase() === adminEmail()) {
    // Extra cap across all IPs for the admin account.
    if (!(await allow('pwlogin:admin:global', 10, 3600))) return json({ error: 'rate' }, 429);
    if (!checkAdminPassword(parsed.data.password)) return json({ error: 'invalid' }, 401);
    const session = newAdminSession();
    ctx.cookies.set(ADMIN_COOKIE, session.value, adminCookieOptions(ctx));
    await audit('login', 'password');
    return json({ ok: true, redirect: `/${session.code}/admin` });
  }

  const entry = await passwordLogin(email, parsed.data.password);
  if (!entry) return json({ error: 'invalid' }, 401);

  const session = newGuestSession(entry.id);
  ctx.cookies.set(GUEST_COOKIE, session.value, { ...secureCookie(ctx), maxAge: GUEST_MAX_AGE });
  return json({ ok: true, redirect: homePath(entry, session.code) });
};
