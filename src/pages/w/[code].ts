import type { APIRoute } from 'astro';

export const prerender = false;

/** Promoter link: remember the code for 30 days, then land on the waitlist. */
export const GET: APIRoute = async (ctx) => {
  const code = (ctx.params.code ?? '').toLowerCase();
  if (!/^[a-z0-9]{4,16}$/.test(code)) return ctx.redirect('/waitlist', 302);
  ctx.cookies.set('gg_ref', code, { path: '/', maxAge: 30 * 24 * 3600, sameSite: 'lax', secure: ctx.url.protocol === 'https:' });
  const lang = ctx.request.headers.get('accept-language')?.toLowerCase().startsWith('pt') ? '/pt' : '';
  const target = new URL(`${lang}/waitlist`, ctx.url);
  target.searchParams.set('ref', code);
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const v = ctx.url.searchParams.get(k);
    if (v) target.searchParams.set(k, v);
  }
  if (!target.searchParams.has('utm_source')) target.searchParams.set('utm_source', 'referral');
  return ctx.redirect(target.pathname + target.search, 302);
};
