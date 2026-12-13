import type { AstroCookies } from 'astro';
import { and, count, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import { allRows, getDb, isUniqueViolation } from './db/client';
import { tokens, waitlistEntries, auditLog, passwords } from './db/schema';
import { isSessionCode, passwordPepper, randomToken, refCode, seal, sessionCode, sha256, unseal } from './crypto';
import { site } from '@/config/site';
import { path, type Locale } from '@/i18n';
import { sendConfirmEmail, sendMagicLinkEmail, sendMovedUpEmail, sendNewPasswordEmail, sendWelcomeEmail, siteUrl } from './email';
import { generatePassword, hashPassword, needsRehash, verifyPassword } from './password';
import { qrTable } from './qr';

export const CONSENT_VERSION = '2026-12-v3'; // v3: phone required, promoter's Instagram, promoter free ticket
export type Entry = typeof waitlistEntries.$inferSelect;

// ---------- tokens ----------

type Purpose = 'confirm' | 'guest_login' | 'admin_login';
const TTL: Record<Purpose, number> = { confirm: 7 * 24 * 3600, guest_login: 30 * 60, admin_login: 15 * 60 };

/** Login links sent inside other emails (welcome, "a friend joined", promoter approval) last longer than a requested one. */
const EMAIL_LOGIN_TTL = 7 * 24 * 3600;

export async function issueToken(purpose: Purpose, entryId: string | null, ttlSeconds = TTL[purpose]): Promise<string> {
  const db = await getDb();
  const token = randomToken();
  await db.insert(tokens).values({ tokenHash: sha256(token), purpose, entryId, expiresAt: new Date(Date.now() + ttlSeconds * 1000) });
  return token;
}

/** Marks the token used and returns it, or null if invalid/expired/used. Single-use. */
export async function consumeToken(token: string | undefined | null, purpose: Purpose) {
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .update(tokens)
    .set({ usedAt: new Date() })
    .where(and(eq(tokens.tokenHash, sha256(token)), eq(tokens.purpose, purpose), isNull(tokens.usedAt), gt(tokens.expiresAt, new Date())))
    .returning();
  return rows[0] ?? null;
}

// ---------- guest session & unsubscribe links ----------

export const GUEST_COOKIE = 'gg_me';
/** Guest and promoter sessions (and their temporary URL code) last 7 days; then a new login link is needed. */
export const GUEST_MAX_AGE = 7 * 24 * 3600;

/** A new guest session: the cookie value and the temporary code that goes in the private page URLs. */
export function newGuestSession(entryId: string) {
  const code = sessionCode();
  return { code, value: seal({ e: entryId, c: code }, GUEST_MAX_AGE) };
}
/** The guest session in a cookie value: entry id and URL code. Cookies from before the URL codes count as signed out. */
export function readGuestCookie(v: string | undefined): { entryId: string; code: string } | null {
  const s = unseal<{ e: string; c?: string }>(v);
  return s?.e && isSessionCode(s.c) ? { entryId: s.e, code: s.c } : null;
}
export const guestSessionCode = (cookies: AstroCookies) => readGuestCookie(cookies.get(GUEST_COOKIE)?.value)?.code ?? null;

/** The signed-in guest (session cookie), or null. Guests who left the list count as signed out. */
export async function currentGuest(cookies: AstroCookies): Promise<Entry | null> {
  const s = readGuestCookie(cookies.get(GUEST_COOKIE)?.value);
  const e = s ? await getEntry(s.entryId) : null;
  return e && e.status !== 'unsubscribed' ? e : null;
}

/**
 * Login link for the button of an email (welcome, "a friend joined", promoter approval): single use, 7 days.
 * Clicking it opens a session and lands on the person's page, under a new temporary code.
 * `next: 'promoters'` lands on the promoters area instead (approved promoters only).
 */
export async function emailLoginUrl(entryId: string, next?: 'promoters') {
  const token = await issueToken('guest_login', entryId, EMAIL_LOGIN_TTL);
  return siteUrl(`/api/me/login?token=${token}${next ? `&next=${next}` : ''}`);
}

export const unsubscribeUrl = (entryId: string) => siteUrl(`/api/unsubscribe?t=${encodeURIComponent(seal({ u: entryId }, 3 * 365 * 24 * 3600))}`);
export const readUnsubscribeToken = (t: string | null) => unseal<{ u: string }>(t ?? undefined)?.u ?? null;

export const referralUrl = (code: string) => siteUrl(`/w/${code}`);

// ---------- guest (client) page ----------

/**
 * Private pages live under the viewer's temporary session code: /<code>/cliente/…, /<code>/promotor/…,
 * /<code>/promoters (PT: /pt/<code>/…) and /<code>/admin. `code` is the viewer's own code (guest or admin).
 */
export const clientPath = (e: Pick<Entry, 'clientCode' | 'locale'>, code: string) => path(e.locale as Locale, `/${code}/cliente/${e.clientCode}`);
/**
 * What the QR code holds: the guest page without a session code. Opening it redirects to the coded page of
 * whoever is signed in (the guest themself, or the admin at the door) and to /login otherwise.
 */
export const clientQrUrl = (e: Pick<Entry, 'clientCode' | 'locale'>) => siteUrl(path(e.locale as Locale, `/cliente/${e.clientCode}`));
/** Shown under the QR: "a3f91c2b77de" → "A3F9-1C2B-77DE". */
export const formatClientCode = (code: string) => (code.toUpperCase().match(/.{1,4}/g) ?? []).join('-');

export async function getEntryByClientCode(code: string): Promise<Entry | null> {
  if (!/^[a-z0-9]{6,32}$/.test(code)) return null;
  const db = await getDb();
  return (await db.select().from(waitlistEntries).where(eq(waitlistEntries.clientCode, code)).limit(1))[0] ?? null;
}

// ---------- promoters ----------

/**
 * Promoter approval by the admin (/admin/promoters).
 *   true:  applicants are guests until the admin approves them.
 *   false: turned off for now: whoever ticks "I want to be a promoter" is a promoter as soon as their email is
 *          confirmed. The admin can still reject one, which takes the promoter page away.
 * Set it back to true to bring the approval back.
 */
export const PROMOTER_APPROVAL = false;

/** The promoter_status that counts as a promoter, with or without the approval. */
const promoterStatusOk = (s: string | null) => (PROMOTER_APPROVAL ? s === 'approved' : s !== 'rejected');
/** The same rule, as a database condition. */
export const promoterStatusOkSql = () =>
  PROMOTER_APPROVAL ? eq(waitlistEntries.promoterStatus, 'approved') : sql`coalesce(${waitlistEntries.promoterStatus}, '') <> 'rejected'`;

/** Only promoters (see PROMOTER_APPROVAL) have a promoter page, a personal link and a place in the ranking. */
export const isPromoter = (e: Pick<Entry, 'wantsPromoter' | 'promoterStatus' | 'status'> | null | undefined): e is Entry =>
  !!e && e.wantsPromoter && promoterStatusOk(e.promoterStatus) && e.status === 'confirmed';
/** Personal promoter page: /<session code>/promotor/<ref code> (PT: /pt/<session code>/promotor/<ref code>). */
export const promoterPath = (e: Pick<Entry, 'refCode' | 'locale'>, code: string) => path(e.locale as Locale, `/${code}/promotor/${e.refCode}`);
/** Promoters area (ranking, commissions, kit): /<session code>/promoters. */
export const promotersAreaPath = (locale: Locale, code: string) => path(locale, `/${code}/promoters`);
/**
 * A guest's own page. Three kinds of account: approved promoters get the promoter page, everyone else on the list
 * (applicants waiting for approval included) gets the guest page; the admin uses /<code>/admin.
 */
export const homePath = (e: Entry, code: string) => (isPromoter(e) ? promoterPath(e, code) : clientPath(e, code));

// ---------- join ----------

export type JoinInput = {
  name: string;
  email: string;
  emailNormalized: string;
  phone?: string;
  /** Bare Instagram username (already normalized); promoter applications only. */
  instagram?: string;
  favoriteChapter?: string;
  locale: Locale;
  ref?: string;
  utm: { source?: string; medium?: string; campaign?: string; content?: string };
  referrer?: string;
  ipHash: string | null;
  marketingOptIn: boolean;
  wantsPromoter: boolean;
};

export type JoinResult = {
  /** Entry id (for the Sheets sync). */
  id: string;
  /** Sends the confirmation email for this signup. Called before the Sheets sync. */
  sendEmail: () => Promise<void>;
};

/**
 * New details sent with an email that is already on the list. They replace the old ones only when
 * the owner of the email clicks the confirmation link: otherwise anyone who knows an email could
 * change that person's name or payout phone.
 */
type PendingUpdate = {
  name: string;
  phone: string | null;
  instagram: string | null;
  favoriteChapter: string | null;
  locale: Locale;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  referrer: string | null;
  ipHash: string | null;
  marketingOptIn: boolean;
  wantsPromoter: boolean;
  /** Only applied if the entry had no promoter yet: a promoter's credit is never taken away. */
  referredBy: string | null;
  flagged: boolean;
  consentVersion: string;
  requestedAt: string;
};

/** Promoter behind a ?ref= code: approved promoters only (older links from regular guests don't count). */
async function resolveReferrer(ref: string | undefined, ipHash: string | null) {
  if (!ref) return { referredBy: null, flagged: false };
  const db = await getDb();
  const referrer = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.refCode, ref.toLowerCase())).limit(1))[0];
  if (!referrer || !isPromoter(referrer)) return { referredBy: null, flagged: false };
  // Same network as the promoter → probably a self-referral; excluded from the counts until reviewed.
  return { referredBy: referrer.id, flagged: !!ipHash && referrer.ipHash === ipHash };
}

/**
 * Creates a waitlist entry, or — for an email already on the list — stores the new details, which replace
 * all the old ones once the confirmation link is clicked. Either way a confirmation email goes out
 * (sent by the caller with `sendEmail()`, before the Google Sheets copy).
 * The API answers the same way either way, so it never reveals whether an email is already on the list.
 */
export async function join(input: JoinInput): Promise<JoinResult> {
  const db = await getDb();
  const existing = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.email, input.emailNormalized)).limit(1))[0];
  const ref = await resolveReferrer(input.ref, input.ipHash);

  const details = {
    name: input.name.trim(),
    phone: input.phone?.trim() || null,
    instagram: input.instagram || null,
    favoriteChapter: input.favoriteChapter || null,
    locale: input.locale,
    utmSource: input.utm.source || null,
    utmMedium: input.utm.medium || null,
    utmCampaign: input.utm.campaign || null,
    utmContent: input.utm.content || null,
    referrer: input.referrer?.slice(0, 500) || null,
    ipHash: input.ipHash,
    marketingOptIn: input.marketingOptIn,
    wantsPromoter: input.wantsPromoter,
  };

  if (existing) {
    const update: PendingUpdate = { ...details, ...ref, consentVersion: CONSENT_VERSION, requestedAt: new Date().toISOString() };
    await db.update(waitlistEntries).set({ pendingUpdate: update }).where(eq(waitlistEntries.id, existing.id));
    return { id: existing.id, sendEmail: () => sendConfirmLink(existing.id, existing.emailRaw, input.locale, existing.status === 'confirmed') };
  }

  let created: Entry | undefined;
  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    try {
      created = (
        await db
          .insert(waitlistEntries)
          .values({
            ...details,
            ...ref,
            email: input.emailNormalized,
            emailRaw: input.email.trim(),
            refCode: refCode(),
            consentAt: new Date(),
            consentVersion: CONSENT_VERSION,
          })
          .returning()
      )[0];
    } catch (err) {
      if (isUniqueViolation(err, 'waitlist_entries.email')) return join(input); // raced with a parallel submit
      // ref code or client code collision → retry (both are drawn again on the next insert)
      if (!isUniqueViolation(err, 'waitlist_entries.ref_code') && !isUniqueViolation(err, 'waitlist_entries.client_code')) throw err;
    }
  }
  if (!created) throw new Error('Could not allocate a referral code');

  const entry = created;
  return { id: entry.id, sendEmail: () => sendConfirmLink(entry.id, entry.emailRaw, input.locale, false) };
}

async function sendConfirmLink(entryId: string, to: string, locale: Locale, isUpdate: boolean) {
  const token = await issueToken('confirm', entryId);
  await sendConfirmEmail(to, locale, siteUrl(`/api/waitlist/confirm?token=${token}`), isUpdate);
}

// ---------- confirm ----------

/**
 * `already`: nothing to do — the email was confirmed before and no new details were waiting (e.g. a second
 * click on the link). No session is opened then, because an old, used link must not work as a login.
 * `updated`: new details sent with this email replaced the old ones.
 */
export type ConfirmResult = { entry: Entry; already: boolean; updated: boolean } | null;

export async function confirm(token: string | null): Promise<ConfirmResult> {
  if (!token) return null;
  const db = await getDb();
  const t = await consumeToken(token, 'confirm');
  if (!t?.entryId) {
    const old = (await db.select().from(tokens).where(and(eq(tokens.tokenHash, sha256(token)), eq(tokens.purpose, 'confirm'))).limit(1))[0];
    const e = old?.entryId ? await getEntry(old.entryId) : null;
    return e?.status === 'confirmed' ? { entry: e, already: true, updated: false } : null;
  }
  const before = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.id, t.entryId)).limit(1))[0];
  if (!before) return null;
  const pu = before.pendingUpdate as PendingUpdate | null;
  if (before.status === 'confirmed' && !pu) return { entry: before, already: true, updated: false };

  const keepsReferrer = !!before.referredBy || !pu?.referredBy;
  const replace = pu
    ? {
        name: pu.name,
        phone: pu.phone,
        instagram: pu.wantsPromoter ? pu.instagram : null,
        favoriteChapter: pu.favoriteChapter,
        locale: pu.locale,
        utmSource: pu.utmSource,
        utmMedium: pu.utmMedium,
        utmCampaign: pu.utmCampaign,
        utmContent: pu.utmContent,
        referrer: pu.referrer,
        ipHash: pu.ipHash,
        marketingOptIn: pu.marketingOptIn,
        wantsPromoter: pu.wantsPromoter,
        // Applying again after a rejection puts the application back in the review queue.
        promoterStatus: pu.wantsPromoter && before.promoterStatus === 'rejected' ? null : before.promoterStatus,
        consentAt: new Date(pu.requestedAt),
        consentVersion: pu.consentVersion,
        ...(keepsReferrer ? {} : { referredBy: pu.referredBy, flagged: pu.flagged }),
      }
    : {};
  const entry = (
    await db
      .update(waitlistEntries)
      .set({ ...replace, pendingUpdate: null, status: 'confirmed', confirmedAt: before.confirmedAt ?? new Date() })
      .where(eq(waitlistEntries.id, before.id))
      .returning()
  )[0]!;

  const firstConfirmation = before.status !== 'confirmed';
  if (firstConfirmation) {
    // The second email: what the guest page shows (code, QR, discount) and the account password.
    await sendWelcome(entry).catch((e) => console.error('[mail] welcome', e));
  }
  // The promoter hears about a friend once: when the friend first confirms, or when a confirmed guest is first linked to them.
  if (entry.referredBy && !entry.flagged && (firstConfirmation || entry.referredBy !== before.referredBy)) {
    await notifyReferrer(entry.referredBy).catch((e) => console.error('[mail] moved-up', e));
  }
  return { entry, already: false, updated: !!pu };
}

// ---------- passwords ----------

/** Draws a new password for this entry and stores its hash (replacing any old one). Returns the password itself. */
async function setNewPassword(entryId: string): Promise<string> {
  const password = generatePassword();
  await storePasswordHash(entryId, hashPassword(password, passwordPepper()));
  return password;
}

async function storePasswordHash(entryId: string, hash: string) {
  const db = await getDb();
  await db
    .insert(passwords)
    .values({ entryId, hash })
    .onConflictDoUpdate({ target: passwords.entryId, set: { hash, updatedAt: new Date() } });
}

/** First confirmation: a new password, then the welcome email with it, the personal code, the QR and the discount. */
async function sendWelcome(entry: Entry) {
  // Without a password the email still goes out (code, QR, discount); "Forgot your password?" gives one later.
  const password = await setNewPassword(entry.id).catch((e) => {
    console.error('[welcome] could not set a password (is the passwords table migrated? restart the dev server)', e);
    return null;
  });
  await sendWelcomeEmail({
    to: entry.emailRaw,
    locale: entry.locale as Locale,
    pos: (await positionOf(entry.id))?.position ?? 0,
    password,
    code: formatClientCode(entry.clientCode),
    qrHtml: qrTable(clientQrUrl(entry)),
    meUrl: await emailLoginUrl(entry.id),
    unsubscribeUrl: unsubscribeUrl(entry.id),
    promoter: !entry.wantsPromoter ? undefined : PROMOTER_APPROVAL && !entry.promoterStatus ? 'pending' : isPromoter(entry) ? 'ready' : undefined,
  });
}

/** "Forgot your password?" link clicked: a new password, by email. The old one stops working. */
export async function sendNewPassword(entry: Entry) {
  const password = await setNewPassword(entry.id);
  await sendNewPasswordEmail(entry.emailRaw, entry.locale as Locale, password);
}

/**
 * Email + password login. Returns the entry, or null when anything is wrong — unknown email, unconfirmed,
 * left the list, no password yet or the wrong one — without saying which. The hash is always checked,
 * so the time taken doesn't tell whether the email is on the list either.
 */
export async function passwordLogin(emailNormalized: string, password: string): Promise<Entry | null> {
  const db = await getDb();
  const e = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.email, emailNormalized)).limit(1))[0];
  const stored = e ? (await db.select().from(passwords).where(eq(passwords.entryId, e.id)).limit(1))[0]?.hash : null;
  const ok = await verifyPassword(password, stored, passwordPepper());
  if (!ok || !e) return null;
  // Legacy scrypt hash: rewrite it in the current format now that we have the password (see src/lib/password.ts).
  if (needsRehash(stored)) {
    await storePasswordHash(e.id, hashPassword(password, passwordPepper())).catch((err) => console.error('[password] rehash', err));
  }
  return e.status === 'confirmed' ? e : null;
}

/** "A friend joined through your link" — approved promoters only, at most one per day. */
async function notifyReferrer(referrerId: string) {
  const db = await getDb();
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const updated = await db
    .update(waitlistEntries)
    .set({ lastMovedUpEmailAt: new Date() })
    .where(
      and(
        eq(waitlistEntries.id, referrerId),
        eq(waitlistEntries.status, 'confirmed'),
        eq(waitlistEntries.wantsPromoter, true),
        promoterStatusOkSql(),
        or(isNull(waitlistEntries.lastMovedUpEmailAt), lt(waitlistEntries.lastMovedUpEmailAt, dayAgo)),
      ),
    )
    .returning();
  const r = updated[0];
  if (!r) return;
  await sendMovedUpEmail(r.emailRaw, r.locale as Locale, await emailLoginUrl(r.id), unsubscribeUrl(r.id));
}

// ---------- positions ----------

/**
 * Position = order of confirmation, minus `referralBoost` places per confirmed, unflagged friend.
 * Computed on read so it is always consistent. Reads the confirmed entries twice (the list and the friend
 * counts, grouped once), not once per entry: D1 bills rows read.
 */
const RANKED = sql`
  WITH f AS (
    SELECT referred_by AS id, count(*) AS refs FROM waitlist_entries
    WHERE referred_by IS NOT NULL AND status = 'confirmed' AND flagged = 0 GROUP BY referred_by
  ),
  c AS (
    SELECT e.id, row_number() OVER (ORDER BY e.confirmed_at, e.id) AS base, coalesce(f.refs, 0) AS refs
    FROM waitlist_entries e LEFT JOIN f ON f.id = e.id WHERE e.status = 'confirmed'
  )
  SELECT id, refs, row_number() OVER (ORDER BY base - refs * ${site.referralBoost}, base) AS position, count(*) OVER () AS total FROM c`;

type RankRow = { id: string; refs: number; position: number; total: number };

export async function positionOf(entryId: string): Promise<{ position: number; total: number } | null> {
  const r = (await allRows<RankRow>(sql`SELECT * FROM (${RANKED}) WHERE id = ${entryId}`))[0];
  return r ? { position: Number(r.position), total: Number(r.total) } : null;
}

export async function allPositions(): Promise<Map<string, { position: number; refs: number }>> {
  const list = await allRows<RankRow>(RANKED);
  return new Map(list.map((r) => [r.id, { position: Number(r.position), refs: Number(r.refs) }]));
}

export async function confirmedCount(): Promise<number> {
  const db = await getDb();
  return Number((await db.select({ n: count() }).from(waitlistEntries).where(eq(waitlistEntries.status, 'confirmed')))[0]?.n ?? 0);
}

export async function getEntry(id: string): Promise<Entry | null> {
  const db = await getDb();
  return (await db.select().from(waitlistEntries).where(eq(waitlistEntries.id, id)).limit(1))[0] ?? null;
}

export async function referralStats(entryId: string) {
  const db = await getDb();
  const r = await db
    .select({ status: waitlistEntries.status, n: count() })
    .from(waitlistEntries)
    .where(eq(waitlistEntries.referredBy, entryId))
    .groupBy(waitlistEntries.status);
  const joined = r.reduce((a, x) => a + Number(x.n), 0);
  const confirmed = Number(r.find((x) => x.status === 'confirmed')?.n ?? 0);
  return { joined, confirmed, buyers: 0, earningsCents: 0 }; // buyers/earnings: Phase 3 (Shotgun)
}

// ---------- guest login & unsubscribe ----------

export async function requestGuestLink(emailNormalized: string, locale: Locale) {
  const db = await getDb();
  const e = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.email, emailNormalized)).limit(1))[0];
  if (!e || e.status === 'unsubscribed') return;
  if (e.status === 'pending') {
    const token = await issueToken('confirm', e.id);
    await sendConfirmEmail(e.emailRaw, locale, siteUrl(`/api/waitlist/confirm?token=${token}`));
    return;
  }
  // "Forgot your password?": the link logs in and emails a new password (reset=1, see /api/me/login).
  const token = await issueToken('guest_login', e.id);
  await sendMagicLinkEmail(e.emailRaw, locale, siteUrl(`/api/me/login?token=${token}&reset=1`));
}

export async function unsubscribe(entryId: string) {
  const db = await getDb();
  await db.update(waitlistEntries).set({ status: 'unsubscribed', marketingOptIn: false }).where(eq(waitlistEntries.id, entryId));
  await db.insert(auditLog).values({ actor: `guest:${entryId}`, action: 'unsubscribe' });
}

// ---------- admin: delete ----------

/**
 * Deletes a waitlist entry for good (admin, /admin/waitlist): the row, its login/confirmation tokens, its password,
 * and the link from friends it brought in (those friends stay on the list, without a promoter).
 * Ticket sales already recorded for a promoter are kept: they are payout records.
 * Returns false if the entry no longer exists.
 */
export async function deleteEntry(entryId: string): Promise<boolean> {
  const db = await getDb();
  await db.delete(tokens).where(eq(tokens.entryId, entryId));
  await db.delete(passwords).where(eq(passwords.entryId, entryId));
  await db.update(waitlistEntries).set({ referredBy: null }).where(eq(waitlistEntries.referredBy, entryId));
  const gone = await db.delete(waitlistEntries).where(eq(waitlistEntries.id, entryId)).returning({ id: waitlistEntries.id });
  return gone.length > 0;
}
