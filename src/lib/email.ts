import { RESEND_API_KEY, EMAIL_FROM, PUBLIC_SITE_URL } from 'astro:env/server';
import { dict, fmt, type Locale } from '@/i18n';
import { site } from '@/config/site';

type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

export async function sendMail(mail: Mail): Promise<void> {
  if (!RESEND_API_KEY) {
    if (import.meta.env.PROD) throw new Error('RESEND_API_KEY is not set');
    // Dev: print instead of sending. Links are what you need to test the flow.
    console.warn('[mail] RESEND_API_KEY is empty: this email was NOT sent, only printed below. Set it in .env and restart to send real emails.');
    console.info(`\n[mail] to=${mail.to}\n[mail] subject=${mail.subject}\n${mail.text}\n`);
    return;
  }
  const { Resend } = await import('resend');
  const resend = new Resend(RESEND_API_KEY);
  const { error } = await resend.emails.send({ from: EMAIL_FROM, ...mail });
  if (error) throw new Error(`Resend: ${error.message}`);
}

export const siteUrl = (p = '/') => new URL(p, PUBLIC_SITE_URL).toString();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Dark, editorial layout that survives Gmail/Outlook (tables + inline styles). */
function layout(opts: { locale: Locale; preview: string; title: string; paragraphs: string[]; cta?: { label: string; href: string }; after?: string[]; unsubscribeUrl?: string }): { html: string; text: string } {
  const t = dict(opts.locale).emails;
  const p = (s: string) => `<p style="margin:0 0 16px;font:16px/1.6 Helvetica,Arial,sans-serif;color:#BDB5A8">${esc(s)}</p>`;
  const html = `<!doctype html><html lang="${opts.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><title>${esc(opts.title)}</title></head>
<body style="margin:0;background:#0B0907">
<div style="display:none;max-height:0;overflow:hidden">${esc(opts.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0907"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:32px;border-bottom:1px solid #2a2219">
<div style="font:400 30px/1 Georgia,'Times New Roman',serif;letter-spacing:2px;color:#F6E1B8">GRAND GALLERY</div>
<div style="font:600 11px/1 Helvetica,Arial,sans-serif;letter-spacing:6px;color:#C9A45C;margin-top:8px">LISBOA</div>
</td></tr>
<tr><td style="padding:36px 0 8px">
<h1 style="margin:0 0 20px;font:400 34px/1.15 Georgia,'Times New Roman',serif;color:#F6E1B8">${esc(opts.title)}</h1>
${opts.paragraphs.map(p).join('')}
${opts.cta ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0"><tr><td style="background:#8E1B2E;border-radius:999px"><a href="${esc(opts.cta.href)}" style="display:inline-block;padding:16px 32px;font:600 14px/1 Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#F6E1B8;text-decoration:none">${esc(opts.cta.label)}</a></td></tr></table>` : ''}
${(opts.after ?? []).map(p).join('')}
</td></tr>
<tr><td style="padding-top:32px;border-top:1px solid #2a2219;font:12px/1.6 Helvetica,Arial,sans-serif;color:#7d756a">
${esc(t.footer)}${opts.unsubscribeUrl ? ` <a href="${esc(opts.unsubscribeUrl)}" style="color:#C9A45C">${esc(t.unsubscribe)}</a>` : ''}<br>Grand Gallery · Lisboa · ${site.domain}
</td></tr></table></td></tr></table></body></html>`;
  const text = [opts.title, '', ...opts.paragraphs, '', opts.cta ? `${opts.cta.label}: ${opts.cta.href}` : '', ...(opts.after ?? []), '', opts.unsubscribeUrl ? `${t.unsubscribe}: ${opts.unsubscribeUrl}` : '']
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n');
  return { html, text };
}

function unsubHeaders(url: string) {
  return { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
}

export async function sendConfirmEmail(to: string, locale: Locale, confirmUrl: string) {
  const t = dict(locale).emails.confirm;
  const { html, text } = layout({ locale, preview: t.preview, title: t.title, paragraphs: [t.body], cta: { label: t.cta, href: confirmUrl }, after: [t.ignore] });
  await sendMail({ to, subject: t.subject, html, text });
}

export async function sendWelcomeEmail(to: string, locale: Locale, pos: number, meUrl: string, refUrl: string, unsubscribeUrl: string) {
  const t = dict(locale).emails.welcome;
  const { html, text } = layout({
    locale,
    preview: t.preview,
    title: t.title,
    paragraphs: [fmt(t.body, { pos }), t.shareTitle, fmt(t.shareBody, { boost: site.referralBoost }), refUrl],
    cta: { label: t.cta, href: meUrl },
    unsubscribeUrl,
  });
  await sendMail({ to, subject: fmt(t.subject, { pos }), html, text, headers: unsubHeaders(unsubscribeUrl) });
}

export async function sendMovedUpEmail(to: string, locale: Locale, pos: number, meUrl: string, unsubscribeUrl: string) {
  const t = dict(locale).emails.movedUp;
  const { html, text } = layout({ locale, preview: t.preview, title: t.title, paragraphs: [fmt(t.body, { pos })], cta: { label: t.cta, href: meUrl }, unsubscribeUrl });
  await sendMail({ to, subject: fmt(t.subject, { pos }), html, text, headers: unsubHeaders(unsubscribeUrl) });
}

/** Sent once, when the admin approves a promoter application. */
export async function sendPromoterWelcomeEmail(
  to: string,
  locale: Locale,
  links: { me: string; referral: string; ranking: string; rules: string; unsubscribe: string },
) {
  const t = dict(locale).emails.promoterWelcome;
  const { html, text } = layout({
    locale,
    preview: t.preview,
    title: t.title,
    paragraphs: [t.body, t.linkTitle, links.referral, fmt(t.linkBody, { boost: site.referralBoost }), t.pageTitle],
    cta: { label: t.cta, href: links.me },
    after: [t.pageNote, t.rankingTitle, links.ranking, t.rulesTitle, links.rules],
    unsubscribeUrl: links.unsubscribe,
  });
  await sendMail({ to, subject: t.subject, html, text, headers: unsubHeaders(links.unsubscribe) });
}

export async function sendMagicLinkEmail(to: string, locale: Locale, url: string) {
  const t = dict(locale).emails.magic;
  const { html, text } = layout({ locale, preview: t.preview, title: t.title, paragraphs: [t.body], cta: { label: t.cta, href: url } });
  await sendMail({ to, subject: t.subject, html, text });
}
