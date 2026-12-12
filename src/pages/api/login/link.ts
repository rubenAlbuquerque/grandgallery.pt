import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, clientIp, sameOrigin } from '@/lib/http';
import { allow } from '@/lib/rate-limit';
import { hashIp } from '@/lib/crypto';
import { normalizeEmail } from '@/lib/email-normalize';
import { adminEmail, sendAdminLoginLink } from '@/lib/admin';
import { requestGuestLink } from '@/lib/waitlist';
import { afterResponse } from '@/lib/sheets';

export const prerender = false;

const Body = z.object({ email: z.string().trim().max(254).pipe(z.email()), locale: z.enum(['en', 'pt']).default('en') });

/**
 * "Forgot your password?" on the login page (/login), and the admin sign-in: sends a sign-in link to the email.
 *   ADMIN_EMAIL     → admin link (15 min) → /admin
 *   on the list     → guest link (30 min) → their page + a new password by email; still unconfirmed → the confirmation email again
 *   anything else   → nothing
 * The answer is the same in every case and the email is sent after the response, so neither the
 * answer nor its timing tells whether an email is on the list or is the admin's.
 */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: 'forbidden' }, 403);
  const parsed = Body.safeParse(await ctx.request.json().catch(() => null));
  if (!parsed.success) return json({ error: 'invalid' }, 400);
  const typed = parsed.data.email.toLowerCase();
  const email = normalizeEmail(typed);

  if (!(await allow(`login:ip:${hashIp(clientIp(ctx)) ?? 'unknown'}`, 10, 3600))) return json({ error: 'rate' }, 429);
  if (!(await allow(`login:email:${email}`, 3, 3600))) return json({ ok: true });

  if (typed === adminEmail()) {
    // Extra cap across all IPs: the admin inbox can't be flooded from many addresses.
    if (await allow('admin:global', 10, 900)) await afterResponse(ctx, '[login] admin link', sendAdminLoginLink);
  } else {
    await afterResponse(ctx, '[login] guest link', () => requestGuestLink(email, parsed.data.locale));
  }
  return json({ ok: true });
};
