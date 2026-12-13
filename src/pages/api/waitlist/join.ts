import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, clientIp, sameOrigin } from '@/lib/http';
import { verifyTurnstile } from '@/lib/turnstile';
import { allow } from '@/lib/rate-limit';
import { hashIp } from '@/lib/crypto';
import { normalizeEmail, isDisposable } from '@/lib/email-normalize';
import { normalizeInstagram } from '@/lib/instagram';
import { afterResponse, syncEntries } from '@/lib/sheets';
import { join, type JoinResult } from '@/lib/waitlist';
import { chapters } from '@/config/site';

export const prerender = false;

const opt = (max: number) => z.string().trim().max(max).optional().or(z.literal('').transform(() => undefined));

const Body = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().max(254).pipe(z.email()),
  // The form requires a phone from everyone. The API still accepts it missing for non-promoters
  // so a page opened before that change can sign up; the format is always checked.
  phone: opt(30).refine((v) => !v || /^[+\d][\d\s()-]{6,}$/.test(v), 'phone'),
  // Promoter applications: "@handle", "handle" or the profile link. Stored as the bare username.
  instagram: opt(120).refine((v) => !v || !!normalizeInstagram(v), 'instagram'),
  // Chapter the guest came for (from ?chapter= on the landing). Attribution only.
  favoriteChapter: z.enum(chapters.map((c) => c.slug) as [string, ...string[]]).optional().catch(undefined),
  wantsPromoter: z.boolean().default(false),
  consent: z.literal(true),
  ageConfirm: z.literal(true),
  marketing: z.boolean().default(false),
  locale: z.enum(['en', 'pt']).default('en'),
  ref: opt(16),
  utm: z.object({ source: opt(100), medium: opt(100), campaign: opt(100), content: opt(100) }).default({}),
  referrer: opt(500),
  turnstileToken: opt(4096),
  website: z.string().max(0).optional(), // honeypot: must stay empty
}).refine((b) => !b.wantsPromoter || !!b.phone, { path: ['phone'], message: 'phone required for promoters' });

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: 'forbidden' }, 403);

  let parsed;
  try {
    parsed = Body.safeParse(await ctx.request.json());
  } catch {
    return json({ error: 'invalid' }, 400);
  }
  if (!parsed.success) return json({ error: 'invalid', fields: parsed.error.issues.map((i) => i.path.join('.')) }, 400);
  const b = parsed.data;

  const ip = clientIp(ctx);
  const ipHash = hashIp(ip);
  const emailNormalized = normalizeEmail(b.email);

  if (!(await allow(`join:ip:${ipHash ?? 'unknown'}`, 8, 3600))) return json({ error: 'rate' }, 429);
  if (!(await allow(`join:email:${emailNormalized}`, 3, 3600))) return json({ error: 'rate' }, 429);
  if (!(await verifyTurnstile(b.turnstileToken, ip))) return json({ error: 'captcha' }, 400);

  // Disposable inboxes get the same answer as everyone else, but nothing is stored or sent.
  if (isDisposable(emailNormalized)) return json({ ok: true });

  let joined: JoinResult;
  try {
    joined = await join({
      name: b.name,
      email: b.email,
      emailNormalized,
      phone: b.phone,
      // Only kept for promoter applications. The form requires it for promoters; the API accepts its absence
      // so a page opened before this field existed can still sign up (admin sees "-" and can ask).
      instagram: b.wantsPromoter ? (normalizeInstagram(b.instagram) ?? undefined) : undefined,
      favoriteChapter: b.favoriteChapter,
      locale: b.locale,
      ref: b.ref,
      utm: b.utm,
      referrer: b.referrer,
      ipHash,
      marketingOptIn: b.marketing,
      wantsPromoter: b.wantsPromoter,
    });
  } catch (err) {
    console.error('[waitlist] join failed', err);
    return json({ error: 'server' }, 500);
  }
  // 1) Send the confirmation email first: it is what the person is waiting for. 2) Then copy to Google Sheets.
  // Both run after the response (Cloudflare waitUntil) and never fail the signup. The email goes first so a slow
  // Google never eats into its time within the function's 10 s; a Sheets failure or timeout is fixed by the
  // hourly full rewrite. An email failure is logged (the person can submit again).
  await afterResponse(ctx, '[waitlist] join follow-up', async () => {
    await joined.sendEmail().catch((err) => console.error('[mail] join', err));
    await syncEntries([joined.id], 3000).catch((err) => console.error('[sheets] join', err));
  });
  return json({ ok: true });
};
