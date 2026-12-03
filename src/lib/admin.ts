import type { APIContext, AstroGlobal } from 'astro';
import { ADMIN_EMAIL } from 'astro:env/server';
import { seal, unseal } from './crypto';
import { getDb } from './db/client';
import { auditLog } from './db/schema';

export const ADMIN_COOKIE = 'gg_admin';
export const ADMIN_MAX_AGE = 7 * 24 * 3600;

export const adminEmail = () => ADMIN_EMAIL.trim().toLowerCase();
export const adminCookieValue = () => seal({ a: adminEmail() }, ADMIN_MAX_AGE);

/** True only for a valid, unexpired cookie issued for the current ADMIN_EMAIL. */
export function isAdmin(ctx: APIContext | AstroGlobal): boolean {
  const data = unseal<{ a: string }>(ctx.cookies.get(ADMIN_COOKIE)?.value);
  return !!data && data.a === adminEmail();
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
