import type { APIContext, AstroGlobal } from 'astro';
import { ADMIN_EMAIL } from 'astro:env/server';
import { isSessionCode, seal, sessionCode, unseal } from './crypto';
import { getDb } from './db/client';
import { auditLog } from './db/schema';
import { sendMail, siteUrl } from './email';
import { issueToken } from './waitlist';

export const ADMIN_COOKIE = 'gg_admin';
/** Admin session (and its temporary URL code): 12 hours, then a new login link is needed. */
export const ADMIN_MAX_AGE = 12 * 3600;

export const adminEmail = () => ADMIN_EMAIL.trim().toLowerCase();

/** A new admin session: the cookie value and the temporary code of the admin URLs (/<code>/admin). */
export function newAdminSession() {
  const code = sessionCode();
  return { code, value: seal({ a: adminEmail(), c: code }, ADMIN_MAX_AGE) };
}

/** The admin URL code from a valid, unexpired cookie issued for the current ADMIN_EMAIL, or null. */
export function adminCode(ctx: APIContext | AstroGlobal): string | null {
  const data = unseal<{ a: string; c?: string }>(ctx.cookies.get(ADMIN_COOKIE)?.value);
  return data && data.a === adminEmail() && isSessionCode(data.c) ? data.c : null;
}

/** True only for a valid admin cookie (APIs check this; admin pages also check the code in their URL). */
export const isAdmin = (ctx: APIContext | AstroGlobal): boolean => adminCode(ctx) !== null;

/** An admin page under the admin's current code, e.g. adminPath(ctx, '/admin/waitlist') → /<code>/admin/waitlist. */
export function adminPath(ctx: APIContext | AstroGlobal, p: string): string {
  const code = adminCode(ctx);
  return code ? `/${code}${p}` : '/login';
}

/** One-time admin login link (15 minutes), only ever sent to ADMIN_EMAIL. */
export async function sendAdminLoginLink() {
  const token = await issueToken('admin_login', null);
  const url = siteUrl(`/api/admin/verify?token=${token}`);
  await sendMail({
    to: adminEmail(),
    subject: 'Grand Gallery - admin login',
    text: `Login link (valid 15 minutes, single use):\n${url}\n\nIf you didn't request this, ignore it.`,
    html: `<p>Login link (valid 15 minutes, single use):</p><p><a href="${url}">Open admin</a></p><p>If you didn't request this, ignore it.</p>`,
  });
}

export async function audit(action: string, detail?: string) {
  const db = await getDb();
  await db.insert(auditLog).values({ actor: `admin:${adminEmail()}`, action, detail });
}

export const adminCookieOptions = (ctx: APIContext) => ({
  httpOnly: true,
  secure: ctx.url.protocol === 'https:',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: ADMIN_MAX_AGE,
});
