import { and, count, eq, gt, isNull, sql } from 'drizzle-orm';
import { getDb } from './db/client';
import { tokens, waitlistEntries, auditLog } from './db/schema';
import { randomToken, refCode, seal, sha256, unseal } from './crypto';
import { site } from '@/config/site';
import { path, type Locale } from '@/i18n';
import { sendConfirmEmail, sendMagicLinkEmail, sendMovedUpEmail, sendWelcomeEmail, siteUrl } from './email';

export const CONSENT_VERSION = '2026-12-v3'; // v3: phone required, promoter's Instagram, promoter free ticket
export type Entry = typeof waitlistEntries.$inferSelect;

// ---------- tokens ----------

type Purpose = 'confirm' | 'guest_login' | 'admin_login';
const TTL: Record<Purpose, number> = { confirm: 7 * 24 * 3600, guest_login: 30 * 60, admin_login: 15 * 60 };

export async function issueToken(purpose: Purpose, entryId: string | null): Promise<string> {
  const db = await getDb();
  const token = randomToken();
  await db.insert(tokens).values({ tokenHash: sha256(token), purpose, entryId, expiresAt: new Date(Date.now() + TTL[purpose] * 1000) });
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
export const GUEST_MAX_AGE = 90 * 24 * 3600;
export const guestCookieValue = (entryId: string) => seal({ e: entryId }, GUEST_MAX_AGE);
export const readGuestCookie = (v: string | undefined) => unseal<{ e: string }>(v)?.e ?? null;

export const unsubscribeUrl = (entryId: string) => siteUrl(`/api/unsubscribe?t=${encodeURIComponent(seal({ u: entryId }, 3 * 365 * 24 * 3600))}`);
export const readUnsubscribeToken = (t: string | null) => unseal<{ u: string }>(t ?? undefined)?.u ?? null;

export const referralUrl = (code: string) => siteUrl(`/w/${code}`);
const meUrl = (locale: Locale) => siteUrl(path(locale, '/me'));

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
  /** Sends the email for this signup (confirmation link, or login link if already confirmed). Called after the Sheets sync. */
  sendEmail: () => Promise<void>;
};

/**
 * Creates (or finds) a waitlist entry. The email is not sent here: the caller sends it with
 * `sendEmail()` once the entry is also in Google Sheets.
 * The API answers the same way either way, so it never reveals whether an email is already on the list.
 */
export async function join(input: JoinInput): Promise<JoinResult> {
  const db = await getDb();
  const existing = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.email, input.emailNormalized)).limit(1))[0];

  if (existing) {
    if (existing.status === 'confirmed') {
      return {
        id: existing.id,
        sendEmail: async () => {
          const token = await issueToken('guest_login', existing.id);
          await sendMagicLinkEmail(existing.emailRaw, existing.locale as Locale, siteUrl(`/api/me/login?token=${token}`));
        },
      };
    }
    // pending or unsubscribed → resend confirmation (re-joining re-subscribes after confirming)
    return { id: existing.id, sendEmail: () => sendConfirmLink(existing.id, existing.emailRaw, input.locale) };
  }

  let referredBy: string | null = null;
  let flagged = false;
  if (input.ref) {
    const referrer = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.refCode, input.ref.toLowerCase())).limit(1))[0];
    if (referrer) {
      referredBy = referrer.id;
      // Same network as the promoter → probably a self-referral; excluded from boosts until reviewed.
      flagged = !!input.ipHash && referrer.ipHash === input.ipHash;
    }
  }

  let created: Entry | undefined;
  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    try {
      created = (
        await db
          .insert(waitlistEntries)
          .values({
            email: input.emailNormalized,
            emailRaw: input.email.trim(),
            name: input.name.trim(),
            phone: input.phone?.trim() || null,
            instagram: input.instagram || null,
            favoriteChapter: input.favoriteChapter || null,
            locale: input.locale,
            refCode: refCode(),
            referredBy,
            flagged,
            utmSource: input.utm.source || null,
            utmMedium: input.utm.medium || null,
            utmCampaign: input.utm.campaign || null,
            utmContent: input.utm.content || null,
            referrer: input.referrer?.slice(0, 500) || null,
            ipHash: input.ipHash,
            consentAt: new Date(),
            consentVersion: CONSENT_VERSION,
            marketingOptIn: input.marketingOptIn,
            wantsPromoter: input.wantsPromoter,
          })
          .returning()
      )[0];
    } catch (err) {
      const msg = String((err as Error)?.message ?? err);
      if (msg.includes('waitlist_email_uq')) return join(input); // raced with a parallel submit
      if (!msg.includes('waitlist_ref_code_uq')) throw err; // else: ref code collision → retry
    }
  }
  if (!created) throw new Error('Could not allocate a referral code');

  const entry = created;
  return { id: entry.id, sendEmail: () => sendConfirmLink(entry.id, entry.emailRaw, input.locale) };
}

async function sendConfirmLink(entryId: string, to: string, locale: Locale) {
  const token = await issueToken('confirm', entryId);
  await sendConfirmEmail(to, locale, siteUrl(`/api/waitlist/confirm?token=${token}`));
}

// ---------- confirm ----------

export async function confirm(token: string | null): Promise<Entry | null> {
  const t = await consumeToken(token, 'confirm');
  if (!t?.entryId) return null;
  const db = await getDb();
  const before = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.id, t.entryId)).limit(1))[0];
  if (!before) return null;
  if (before.status === 'confirmed') return before;

  const entry = (
    await db
      .update(waitlistEntries)
      .set({ status: 'confirmed', confirmedAt: before.confirmedAt ?? new Date() })
      .where(eq(waitlistEntries.id, before.id))
      .returning()
  )[0]!;

  const locale = entry.locale as Locale;
  const pos = (await positionOf(entry.id))?.position ?? 0;
  await sendWelcomeEmail(entry.emailRaw, locale, pos, meUrl(locale), referralUrl(entry.refCode), unsubscribeUrl(entry.id)).catch((e) => console.error('[mail] welcome', e));

  if (entry.referredBy && !entry.flagged) await notifyReferrer(entry.referredBy).catch((e) => console.error('[mail] moved-up', e));
  return entry;
}

/** "You moved up" — at most one per day per promoter. */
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
        sql`(${waitlistEntries.lastMovedUpEmailAt} IS NULL OR ${waitlistEntries.lastMovedUpEmailAt} < ${dayAgo.toISOString()}::timestamptz)`,
      ),
    )
    .returning();
  const r = updated[0];
  if (!r) return;
  const pos = (await positionOf(r.id))?.position ?? 0;
  await sendMovedUpEmail(r.emailRaw, r.locale as Locale, pos, meUrl(r.locale as Locale), unsubscribeUrl(r.id));
}

// ---------- positions ----------

/**
 * Position = order of confirmation, minus `referralBoost` places per confirmed, unflagged friend.
 * Computed on read so it is always consistent (fine for tens of thousands of rows).
 */
const RANKED = sql`
  WITH c AS (
    SELECT e.id,
      row_number() OVER (ORDER BY e.confirmed_at, e.id) AS base,
      (SELECT count(*) FROM waitlist_entries r WHERE r.referred_by = e.id AND r.status = 'confirmed' AND r.flagged = false) AS refs
    FROM waitlist_entries e WHERE e.status = 'confirmed'
  )
  SELECT id, refs, row_number() OVER (ORDER BY base - refs * ${site.referralBoost}, base) AS position, count(*) OVER () AS total FROM c`;

type RankRow = { id: string; refs: number | string; position: number | string; total: number | string };

async function rows<T>(query: ReturnType<typeof sql>): Promise<T[]> {
  const db = await getDb();
  const res = (await db.execute(query)) as unknown as { rows?: T[] } | T[];
  return Array.isArray(res) ? res : (res.rows ?? []);
}

export async function positionOf(entryId: string): Promise<{ position: number; total: number } | null> {
  const r = (await rows<RankRow>(sql`SELECT * FROM (${RANKED}) ranked WHERE id = ${entryId}`))[0];
  return r ? { position: Number(r.position), total: Number(r.total) } : null;
}

export async function allPositions(): Promise<Map<string, { position: number; refs: number }>> {
  const list = await rows<RankRow>(RANKED);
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
  const token = await issueToken('guest_login', e.id);
  await sendMagicLinkEmail(e.emailRaw, locale, siteUrl(`/api/me/login?token=${token}`));
}

export async function unsubscribe(entryId: string) {
  const db = await getDb();
  await db.update(waitlistEntries).set({ status: 'unsubscribed', marketingOptIn: false }).where(eq(waitlistEntries.id, entryId));
  await db.insert(auditLog).values({ actor: `guest:${entryId}`, action: 'unsubscribe' });
}
