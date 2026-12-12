import { RESEND_API_KEY, EMAIL_FROM, GMAIL_USER, GMAIL_APP_PASSWORD, PUBLIC_SITE_URL } from 'astro:env/server';
import { dict, fmt, type Locale } from '@/i18n';
import { site } from '@/config/site';

/** An image shown inside the email body: <img src="cid:{cid}">. */
type Inline = { filename: string; content: Buffer; cid: string };
type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string>; replyTo?: string; inline?: Inline[] };

/**
 * Sending, in order of preference:
 * 1. Gmail (GMAIL_USER + GMAIL_APP_PASSWORD): works without an own domain; for before grandgallery.pt is verified.
 * 2. Resend (RESEND_API_KEY): needs a verified domain to send to anyone but the account owner.
 * 3. Neither, in dev: the email is printed to the terminal.
 */
/** "ru***@gmail.com": enough to recognise a test address in the log, without storing the full email there. */
const mask = (email: string) => email.replace(/^(.{0,2})[^@]*@/, '$1***@');

export async function sendMail(mail: Mail): Promise<void> {
  if (GMAIL_USER && GMAIL_APP_PASSWORD) {
    await sendWithGmail(mail);
    console.info(`[mail] sent via Gmail to ${mask(mail.to)}: "${mail.subject}"`);
    return;
  }
  if (!RESEND_API_KEY) {
    if (import.meta.env.PROD) throw new Error('No email sender configured: set GMAIL_USER + GMAIL_APP_PASSWORD, or RESEND_API_KEY');
    // Dev: print instead of sending. Links are what you need to test the flow.
    console.warn('[mail] no email sender configured: this email was NOT sent, only printed below. Set GMAIL_USER + GMAIL_APP_PASSWORD (or RESEND_API_KEY) in .env and restart.');
    console.info(`\n[mail] to=${mail.to}\n[mail] subject=${mail.subject}\n${mail.text}\n`);
    return;
  }
  const { Resend } = await import('resend');
  const resend = new Resend(RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: EMAIL_FROM,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    headers: mail.headers,
    replyTo: mail.replyTo,
    attachments: mail.inline?.map((a) => ({ filename: a.filename, content: a.content, contentId: a.cid })),
  });
  if (error) throw new Error(`Resend: ${error.message}`);
  console.info(`[mail] sent via Resend to ${mask(mail.to)}: "${mail.subject}"`);
}

type Transport = { sendMail: (m: Record<string, unknown>) => Promise<{ accepted?: unknown[] }> };
let gmail: Promise<Transport> | undefined;

async function sendWithGmail(mail: Mail): Promise<void> {
  gmail ??= import('nodemailer').then(({ default: nodemailer }) =>
    nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      // Google shows app passwords in groups of four ("abcd efgh ijkl mnop"): spaces are not part of it.
      auth: { user: GMAIL_USER!, pass: GMAIL_APP_PASSWORD!.replace(/\s+/g, '') },
    }),
  );
  // Gmail only sends as the signed-in address: keep EMAIL_FROM's display name, use the Gmail address.
  const name = EMAIL_FROM.match(/^\s*"?([^"<]+?)"?\s*</)?.[1] ?? 'Grand Gallery';
  const transport = await gmail;
  try {
    await transport.sendMail({ from: { name, address: GMAIL_USER! }, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text, headers: mail.headers, replyTo: mail.replyTo, attachments: mail.inline?.map((a) => ({ filename: a.filename, content: a.content, cid: a.cid })) });
  } catch (err) {
    gmail = undefined; // rebuild the connection on the next email (e.g. after fixing the password)
    const msg = err instanceof Error ? err.message : String(err);
    // 535 = wrong user or app password (or 2-Step Verification off, so app passwords don't exist).
    throw new Error(`Gmail: ${msg}${/535|Invalid login|BadCredentials/i.test(msg) ? ' — check GMAIL_USER and that GMAIL_APP_PASSWORD is an app password, not the Gmail password' : ''}`);
  }
}

export const siteUrl = (p = '/') => new URL(p, PUBLIC_SITE_URL).toString();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Dark, editorial layout that survives Gmail/Outlook (tables + inline styles). */
function layout(opts: { locale: Locale; preview: string; title: string; paragraphs: string[]; block?: { html: string; text: string[] }; cta?: { label: string; href: string }; after?: string[]; unsubscribeUrl?: string }): { html: string; text: string } {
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
${opts.block?.html ?? ''}
${opts.cta ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0"><tr><td style="background:#8E1B2E;border-radius:999px"><a href="${esc(opts.cta.href)}" style="display:inline-block;padding:16px 32px;font:600 14px/1 Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#F6E1B8;text-decoration:none">${esc(opts.cta.label)}</a></td></tr></table>` : ''}
${(opts.after ?? []).map(p).join('')}
</td></tr>
<tr><td style="padding-top:32px;border-top:1px solid #2a2219;font:12px/1.6 Helvetica,Arial,sans-serif;color:#7d756a">
${esc(t.footer)}${opts.unsubscribeUrl ? ` <a href="${esc(opts.unsubscribeUrl)}" style="color:#C9A45C">${esc(t.unsubscribe)}</a>` : ''}<br>Grand Gallery · Lisboa · ${site.domain}
</td></tr></table></td></tr></table></body></html>`;
  const text = [opts.title, '', ...opts.paragraphs, '', ...(opts.block ? [...opts.block.text, ''] : []), opts.cta ? `${opts.cta.label}: ${opts.cta.href}` : '', ...(opts.after ?? []), '', opts.unsubscribeUrl ? `${t.unsubscribe}: ${opts.unsubscribeUrl}` : '']
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n');
  return { html, text };
}

function unsubHeaders(url: string) {
  return { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
}

/** `isUpdate`: the email was already on the list — the link confirms the new details sent with the form. */
export async function sendConfirmEmail(to: string, locale: Locale, confirmUrl: string, isUpdate = false) {
  const t = isUpdate ? dict(locale).emails.confirmUpdate : dict(locale).emails.confirm;
  const { html, text } = layout({ locale, preview: t.preview, title: t.title, paragraphs: [t.body], cta: { label: t.cta, href: confirmUrl }, after: [t.ignore] });
  await sendMail({ to, subject: t.subject, html, text });
}

const card = (inner: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td style="background:#16120d;border:1px solid #2a2219;border-radius:24px;padding:28px;text-align:center">${inner}</td></tr></table>`;
const label = (s: string) => `<div style="font:600 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#C9A45C">${esc(s)}</div>`;
const mono = (s: string) => `<div style="margin:6px 0 0;font:600 24px/1.3 'Courier New',Courier,monospace;letter-spacing:3px;color:#F6E1B8">${esc(s)}</div>`;
const small = (s: string) => `<p style="margin:12px 0 0;font:14px/1.6 Helvetica,Arial,sans-serif;color:#BDB5A8">${esc(s)}</p>`;

/** The sign-in details: login page, email and password. */
function accountCard(locale: Locale, email: string, password: string) {
  const t = dict(locale).emails.account;
  const loginUrl = siteUrl(locale === 'pt' ? '/pt/login' : '/login');
  return {
    html: card(
      `${label(t.title)}<p style="margin:12px 0 0;font:14px/1.6 Helvetica,Arial,sans-serif;color:#BDB5A8">${esc(t.email)}: <span style="color:#F6E1B8">${esc(email)}</span></p>` +
        `<div style="margin-top:16px">${label(t.password)}</div>${mono(password)}` +
        `<p style="margin:16px 0 0;font:14px/1.6 Helvetica,Arial,sans-serif;color:#BDB5A8">${esc(t.howTo)} <a href="${esc(loginUrl)}" style="color:#C9A45C">${esc(loginUrl.replace(/^https?:\/\//, ''))}</a></p>` +
        small(t.keep),
    ),
    text: [t.title, `${t.email}: ${email}`, `${t.password}: ${password}`, `${t.howTo} ${loginUrl}`, t.keep],
  };
}

/**
 * After the first confirmation: everything on the guest page (email confirmed, personal code, QR, discount)
 * plus the account password. Promoters get a note about their promoter page (or, with PROMOTER_APPROVAL, about the review).
 */
export async function sendWelcomeEmail(opts: {
  to: string;
  locale: Locale;
  pos: number;
  /** null: the password could not be set; the email goes without it. */
  password: string | null;
  /** Client code as shown under the QR ("A3F9-1C2B-77DE"). */
  code: string;
  qrPng: Buffer;
  meUrl: string;
  unsubscribeUrl: string;
  /** Asked to be a promoter: 'ready' = promoter page open now, 'pending' = waiting for the admin's approval. */
  promoter?: 'ready' | 'pending';
}) {
  const { locale } = opts;
  const t = dict(locale).emails.welcome;
  const m = dict(locale).me;
  const discount = m.discount.replace('{pct}', String(site.earlyAccessDiscountPct));
  const account = opts.password ? accountCard(locale, opts.to, opts.password) : { html: '', text: [] };
  const qrCard = card(
    `<img src="cid:qr" width="220" height="220" alt="${esc(m.qrLabel)}: ${esc(opts.code)}" style="display:block;margin:0 auto 20px;width:220px;height:220px;border-radius:16px">` +
      label(m.qrLabel) + mono(opts.code) + small(m.qrHint) +
      `<p style="margin:16px 0 0;font:600 15px/1.6 Helvetica,Arial,sans-serif;color:#F6E1B8">${esc(discount)}</p>`,
  );
  const { html, text } = layout({
    locale,
    preview: t.preview,
    title: t.title,
    paragraphs: [fmt(t.body, { pos: opts.pos }), m.confirmedText],
    block: { html: qrCard + account.html, text: [`${m.qrLabel}: ${opts.code}`, m.qrHint, discount, '', ...account.text] },
    cta: { label: t.cta, href: opts.meUrl },
    after: opts.promoter === 'ready' ? [t.promoterReady] : opts.promoter === 'pending' ? [t.promoterPending] : [],
    unsubscribeUrl: opts.unsubscribeUrl,
  });
  await sendMail({
    to: opts.to,
    subject: fmt(t.subject, { pos: opts.pos }),
    html,
    text,
    headers: unsubHeaders(opts.unsubscribeUrl),
    inline: [{ filename: 'grand-gallery-qr.png', content: opts.qrPng, cid: 'qr' }],
  });
}

/** After "Forgot your password?" and a click on the emailed link: the new password. */
export async function sendNewPasswordEmail(to: string, locale: Locale, password: string) {
  const t = dict(locale).emails.newPassword;
  const account = accountCard(locale, to, password);
  const { html, text } = layout({ locale, preview: t.preview, title: t.title, paragraphs: [t.body], block: account, after: [t.notYou] });
  await sendMail({ to, subject: t.subject, html, text });
}

export async function sendMovedUpEmail(to: string, locale: Locale, pageUrl: string, unsubscribeUrl: string) {
  const t = dict(locale).emails.movedUp;
  const { html, text } = layout({ locale, preview: t.preview, title: t.title, paragraphs: [t.body], cta: { label: t.cta, href: pageUrl }, unsubscribeUrl });
  await sendMail({ to, subject: t.subject, html, text, headers: unsubHeaders(unsubscribeUrl) });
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
    paragraphs: [t.body, t.linkTitle, links.referral, t.linkBody, t.pageTitle],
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
