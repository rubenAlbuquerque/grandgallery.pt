// Pure helpers (no Astro imports) so they can be unit-tested.
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no 0/o/1/l/i: easy to read in an email and type on a phone

/** A generated password, e.g. "k7mq-x2pa-9fbn": 12 random characters (~59 bits), in groups of four. */
export function generatePassword(): string {
  const buf = randomBytes(12);
  let out = '';
  for (let i = 0; i < 12; i++) out += ALPHABET[buf[i]! % ALPHABET.length];
  return out.match(/.{4}/g)!.join('-');
}

/**
 * What the person typed, made comparable with what was generated: spaces and case are forgiven, and
 * the dashes are optional ("K7MQ x2pa 9fbn" = "k7mq-x2pa-9fbn").
 */
export const normalizePassword = (input: string) => input.trim().toLowerCase().replace(/[\s-]+/g, '');

const N = 16384, r = 8, p = 1, KEYLEN = 32;

const derive = (password: string, salt: Buffer, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scrypt(normalizePassword(password), salt, KEYLEN, opts, (err, key) => (err ? reject(err) : resolve(key))));

/** "scrypt$N$r$p$salt$hash" (base64url): the parameters travel with the hash, so they can change later. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, { N, r, p });
  return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

/** True when `password` matches `stored`. With no stored hash it still does the work, so timing reveals nothing. */
export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const parts = stored?.split('$');
  if (!parts || parts.length !== 6 || parts[0] !== 'scrypt') {
    await derive(password, randomBytes(16), { N, r, p });
    return false;
  }
  const [, n, rr, pp, salt, hash] = parts;
  const expected = Buffer.from(hash!, 'base64url');
  const key = await derive(password, Buffer.from(salt!, 'base64url'), { N: Number(n), r: Number(rr), p: Number(pp) });
  return key.length === expected.length && timingSafeEqual(key, expected);
}
