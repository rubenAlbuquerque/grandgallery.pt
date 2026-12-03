import type { APIRoute } from 'astro';
import { adminEmail } from '@/lib/admin';
import { allow } from '@/lib/rate-limit';
import { hashIp } from '@/lib/crypto';
import { clientIp, sameOrigin } from '@/lib/http';
import { issueToken } from '@/lib/waitlist';
import { sendMail, siteUrl } from '@/lib/email';

export const prerender = false;

/** Sends a one-time login link, but only ever to ADMIN_EMAIL. Response is identical either way. */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return new Response('forbidden', { status: 403 });
  const form = await ctx.request.formData();
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const okIp = await allow(`admin:ip:${hashIp(clientIp(ctx)) ?? 'unknown'}`, 5, 900);
  const okGlobal = await allow('admin:global', 10, 900);
  if (okIp && okGlobal && email && email === adminEmail()) {
    const token = await issueToken('admin_login', null);
    const url = siteUrl(`/api/admin/verify?token=${token}`);
    await sendMail({
      to: adminEmail(),
      subject: 'Grand Gallery — admin login',
      text: `Login link (valid 15 minutes, single use):\n${url}\n\nIf you didn't request this, ignore it.`,
      html: `<p>Login link (valid 15 minutes, single use):</p><p><a href="${url}">Open admin</a></p><p>If you didn't request this, ignore it.</p>`,
    }).catch((e) => console.error('[admin] mail', e));
  }
  return ctx.redirect('/admin/login?sent=1', 303);
};
