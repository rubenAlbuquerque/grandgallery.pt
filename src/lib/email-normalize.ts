// Pure helpers (no Astro imports) so they can be unit-tested.

const GMAIL = new Set(['gmail.com', 'googlemail.com']);

/** Lowercase, trim, and collapse Gmail aliases (dots and +tags) so one inbox = one seat. */
export function normalizeEmail(input: string): string {
  const email = input.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1) return email;
  let local = email.slice(0, at);
  let domain = email.slice(at + 1);
  if (GMAIL.has(domain)) {
    local = local.split('+')[0]!.replace(/\./g, '');
    domain = 'gmail.com';
  } else {
    local = local.split('+')[0]!;
  }
  return `${local}@${domain}`;
}

// Small built-in list of common disposable providers. Extend as abuse appears.
const DISPOSABLE = new Set([
  'mailinator.com', '10minutemail.com', 'guerrillamail.com', 'guerrillamail.info', 'sharklasers.com',
  'yopmail.com', 'yopmail.fr', 'tempmail.com', 'temp-mail.org', 'temp-mail.io', 'throwawaymail.com',
  'getnada.com', 'trashmail.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com', 'mintemail.com',
  'mohmal.com', 'emailondeck.com', 'tempail.com', 'mytemp.email', 'burnermail.io', 'spamgourmet.com',
  'moakt.com', 'tempr.email', 'discard.email', 'mailnesia.com', 'mailcatch.com', 'inboxkitten.com',
]);

export function isDisposable(email: string): boolean {
  const domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
  return DISPOSABLE.has(domain);
}
