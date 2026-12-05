import { TURNSTILE_SECRET_KEY } from 'astro:env/server';
import { PUBLIC_TURNSTILE_SITE_KEY } from 'astro:env/client';

// Cloudflare's documented test secret: always passes. Pairs with the test site key the form uses when none is set.
const TEST_SECRET = '1x0000000000000000000000000000000AA';

let warned = false;

export async function verifyTurnstile(token: string | undefined, ip?: string): Promise<boolean> {
  let secret = TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (PUBLIC_TURNSTILE_SITE_KEY) {
      // Real site key without its secret: real tokens can't be checked. Configuration error, fail closed.
      console.error('[turnstile] PUBLIC_TURNSTILE_SITE_KEY is set but TURNSTILE_SECRET_KEY is missing');
      return false;
    }
    // No keys at all (dev, or a deploy before Turnstile is set up): the form uses Cloudflare's test site key,
    // so the matching test secret is used here. There is no bot protection until real keys are set.
    if (import.meta.env.PROD && !warned) {
      console.warn('[turnstile] no keys configured: using Cloudflare test keys, the form has no bot protection');
      warned = true;
    }
    secret = TEST_SECRET;
  }
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (data.success !== true) console.warn('[turnstile] rejected', data['error-codes']);
    return data.success === true;
  } catch (err) {
    console.error('[turnstile] verify failed', err);
    return false;
  }
}
