import { TURNSTILE_SECRET_KEY } from 'astro:env/server';

// Cloudflare's documented test secret: always passes. Used only in dev when no key is set.
const TEST_SECRET = '1x0000000000000000000000000000000AA';

export async function verifyTurnstile(token: string | undefined, ip?: string): Promise<boolean> {
  const secret = TURNSTILE_SECRET_KEY || (import.meta.env.PROD ? '' : TEST_SECRET);
  if (!secret) {
    console.error('[turnstile] TURNSTILE_SECRET_KEY missing in production');
    return false;
  }
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    console.error('[turnstile] verify failed', err);
    return false;
  }
}
