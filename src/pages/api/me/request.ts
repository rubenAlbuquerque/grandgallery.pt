import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, clientIp, sameOrigin } from '@/lib/http';
import { allow } from '@/lib/rate-limit';
import { hashIp } from '@/lib/crypto';
import { normalizeEmail } from '@/lib/email-normalize';
import { requestGuestLink } from '@/lib/waitlist';

export const prerender = false;

const Body = z.object({ email: z.string().trim().max(254).pipe(z.email()), locale: z.enum(['en', 'pt']).default('en') });

/** "Send me my link" — same answer whether or not the email exists. */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: 'forbidden' }, 403);
  const parsed = Body.safeParse(await ctx.request.json().catch(() => null));
  if (!parsed.success) return json({ error: 'invalid' }, 400);
  const email = normalizeEmail(parsed.data.email);
  if (!(await allow(`me:ip:${hashIp(clientIp(ctx)) ?? 'unknown'}`, 10, 3600))) return json({ error: 'rate' }, 429);
  if (!(await allow(`me:email:${email}`, 3, 3600))) return json({ ok: true });
  await requestGuestLink(email, parsed.data.locale).catch((e) => console.error('[me] request link', e));
  return json({ ok: true });
};
