import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { PASSWORD_PEPPER, SESSION_SECRET } from 'astro:env/server';

const DEV_SECRET = 'dev-only-secret-change-me';

function secret(): string {
  if (SESSION_SECRET) return SESSION_SECRET;
  if (import.meta.env.PROD) throw new Error('SESSION_SECRET is not set');
  return DEV_SECRET;
}

/**
 * Key of the password hashes (src/lib/password.ts). Its own secret, not SESSION_SECRET: rotating the session
 * secret must not invalidate every password. Changing it invalidates every password (people then use
 * "Forgot your password?").
 */
export function passwordPepper(): string {
  if (PASSWORD_PEPPER) return PASSWORD_PEPPER;
  if (import.meta.env.PROD) throw new Error('PASSWORD_PEPPER is not set');
  return 'dev-only-pepper-change-me';
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** IPs are never stored in clear: keyed hash so they can't be reversed with a rainbow table. */
export function hashIp(ip: string | undefined): string | null {
  if (!ip) return null;
  return createHmac('sha256', secret()).update(`ip:${ip}`).digest('hex').slice(0, 32);
}

/** Site visitor of one day (src/lib/visits.ts): changes every day, so nobody can be followed across days. */
export function visitorHash(day: string, ip: string, userAgent: string): string {
  return createHmac('sha256', secret()).update(`visit:${day}:${ip}:${userAgent}`).digest('hex').slice(0, 32);
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/**
 * Temporary session code: the first segment of every private page URL (/<code>/admin, /<code>/cliente/…).
 * A new one is drawn at every login and kept in the signed session cookie; a page only opens when the
 * code in its URL is the one in the visitor's cookie, so a copied URL is useless in another browser.
 */
export const sessionCode = () => randomToken(12); // 16 url-safe characters
export const isSessionCode = (s: string | undefined): s is string => !!s && /^[A-Za-z0-9_-]{16}$/.test(s);

const REF_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no 0/o/1/l/i
export function refCode(length = 7): string {
  const buf = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) out += REF_ALPHABET[buf[i]! % REF_ALPHABET.length];
  return out;
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

/** Signed cookie value: base64url(json).signature */
export function seal(data: Record<string, unknown>, maxAgeSeconds: number): string {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Math.floor(Date.now() / 1000) + maxAgeSeconds })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function unseal<T extends Record<string, unknown>>(value: string | undefined): T | null {
  if (!value) return null;
  const [body, sig] = value.split('.');
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString()) as T & { exp: number };
    if (typeof data.exp !== 'number' || data.exp < Date.now() / 1000) return null;
    return data;
  } catch {
    return null;
  }
}
