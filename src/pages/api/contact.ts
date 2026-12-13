import type { APIRoute } from 'astro';
import { z } from 'zod';
import { CONTACT_TO } from 'astro:env/server';
import { site } from '@/config/site';
import { json, clientIp, sameOrigin } from '@/lib/http';
import { verifyTurnstile } from '@/lib/turnstile';
import { allow } from '@/lib/rate-limit';
import { hashIp } from '@/lib/crypto';
import { sendMail } from '@/lib/email';

export const prerender = false;

const opt = (max: number) => z.string().trim().max(max).optional().or(z.literal('').transform(() => undefined));

const Body = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().max(254).pipe(z.email()),
  message: z.string().trim().min(1).max(2000),
  locale: z.enum(['en', 'pt']).default('en'),
  turnstileToken: opt(4096),
  website: z.string().max(0).optional(),
});

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: 'forbidden' }, 403);

  let parsed;
  try {
    parsed = Body.safeParse(await ctx.request.json());
  } catch {
    return json({ error: 'invalid' }, 400);
  }
  if (!parsed.success) return json({ error: 'invalid' }, 400);
  const b = parsed.data;

  const ip = clientIp(ctx);
  if (!(await allow(`contact:ip:${hashIp(ip) ?? 'unknown'}`, 5, 3600))) return json({ error: 'rate' }, 429);
  if (!(await verifyTurnstile(b.turnstileToken, ip))) return json({ error: 'captcha' }, 400);

  // CONTACT_TO is the live mailbox (e.g. a Gmail address). info@grandgallery.pt stays on the site, but mail to that domain
  // does not land anywhere until the domain inbox exists. Reply goes to whoever wrote.
  const to = CONTACT_TO || site.contactEmail;
  const subject = b.locale === 'pt' ? `Mensagem do site - ${b.name}` : `Message from the site - ${b.name}`;
  const text = `Name: ${b.name}\nEmail: ${b.email}\n\n${b.message}`;
  const html = `<p style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#1a1a1a"><strong>${esc(b.name)}</strong><br><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p><p style="font:16px/1.6 Helvetica,Arial,sans-serif;color:#1a1a1a;white-space:pre-wrap">${esc(b.message)}</p>`;

  try {
    await sendMail({ to, subject, html, text, replyTo: b.email });
  } catch (err) {
    console.error('[contact] send failed', err);
    return json({ error: 'server' }, 500);
  }
  return json({ ok: true });
};
