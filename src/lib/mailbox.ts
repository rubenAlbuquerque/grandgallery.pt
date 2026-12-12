// Pure helper (no Astro imports) so it can be unit-tested and used by the waitlist form.

export type Mailbox = { name: string; url: string };

/**
 * The webmail of an email address, to open the inbox in one tap after signing up. On a phone, Gmail and Outlook
 * links open their app when it is installed. Gmail opens on a search for our emails in every folder (spam
 * included), so the confirmation shows up even when it was filtered.
 * Returns null for addresses we don't recognise (company domains…): the page then just says to check the inbox.
 */
export function mailboxFor(email: string): Mailbox | null {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  if (/^(gmail|googlemail)\.com$/.test(domain)) return { name: 'Gmail', url: 'https://mail.google.com/mail/u/0/#search/in%3Aanywhere+%22Grand+Gallery%22' };
  if (/^(outlook|hotmail|live|msn)\.[a-z.]+$/.test(domain)) return { name: 'Outlook', url: 'https://outlook.live.com/mail/0/' };
  if (/^(yahoo|ymail)\.[a-z.]+$/.test(domain)) return { name: 'Yahoo Mail', url: 'https://mail.yahoo.com/' };
  if (/^(icloud|me|mac)\.com$/.test(domain)) return { name: 'iCloud Mail', url: 'https://www.icloud.com/mail' };
  if (domain === 'sapo.pt') return { name: 'SAPO Mail', url: 'https://mail.sapo.pt/' };
  if (/^(proton\.me|protonmail\.(com|ch)|pm\.me)$/.test(domain)) return { name: 'Proton Mail', url: 'https://mail.proton.me/' };
  return null;
}
