/**
 * Promoter applications (admin review) and the public promoter ranking.
 * An application = a waitlist entry with wants_promoter = true.
 * promoter_status: null (not reviewed) | 'approved' | 'rejected'.
 */
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { getDb } from './db/client';
import { waitlistEntries } from './db/schema';
import { path, type Locale } from '@/i18n';
import { sendPromoterWelcomeEmail, siteUrl } from './email';
import { referralUrl, unsubscribeUrl } from './waitlist';
import { shortName } from './names';

export type PromoterFilter = 'pending' | 'approved' | 'rejected' | 'all';
export type Decision = 'approved' | 'rejected';

/**
 * Confirmed, unflagged friends — same rule as the waitlist ranking.
 * The outer column is written out in full on purpose: in single-table queries Drizzle renders
 * ${waitlistEntries.id} as a bare "id", which inside the subquery would mean r.id.
 */
const confirmedFriends = sql<number>`(SELECT count(*) FROM waitlist_entries r WHERE r.referred_by = "waitlist_entries"."id" AND r.status = 'confirmed' AND r.flagged = false)`.mapWith(Number);

export async function listApplications(filter: PromoterFilter) {
  const db = await getDb();
  const where = [eq(waitlistEntries.wantsPromoter, true)];
  if (filter === 'pending') where.push(isNull(waitlistEntries.promoterStatus));
  if (filter === 'approved' || filter === 'rejected') where.push(eq(waitlistEntries.promoterStatus, filter));
  return db
    .select({
      id: waitlistEntries.id,
      name: waitlistEntries.name,
      email: waitlistEntries.emailRaw,
      phone: waitlistEntries.phone,
      instagram: waitlistEntries.instagram,
      status: waitlistEntries.status,
      flagged: waitlistEntries.flagged,
      refCode: waitlistEntries.refCode,
      createdAt: waitlistEntries.createdAt,
      promoterStatus: waitlistEntries.promoterStatus,
      promoterReviewedAt: waitlistEntries.promoterReviewedAt,
      promoterWelcomeSentAt: waitlistEntries.promoterWelcomeSentAt,
      friends: confirmedFriends,
    })
    .from(waitlistEntries)
    .where(and(...where))
    .orderBy(desc(waitlistEntries.createdAt))
    .limit(500);
}

export async function applicationCounts() {
  const db = await getDb();
  const r = await db
    .select({ s: waitlistEntries.promoterStatus, n: sql<number>`count(*)`.mapWith(Number) })
    .from(waitlistEntries)
    .where(eq(waitlistEntries.wantsPromoter, true))
    .groupBy(waitlistEntries.promoterStatus);
  const get = (s: string | null) => r.find((x) => x.s === s)?.n ?? 0;
  return { pending: get(null), approved: get('approved'), rejected: get('rejected'), all: r.reduce((a, x) => a + x.n, 0) };
}

export type DecisionResult = 'approved' | 'approved_no_email' | 'rejected' | 'not_found' | 'not_confirmed' | 'email_failed';

/**
 * Approve or reject an application. Approving sends the promoter email once
 * (guarded in the database, so two clicks or two admins never send it twice).
 */
export async function decide(id: string, decision: Decision): Promise<DecisionResult> {
  const db = await getDb();
  const e = (await db.select().from(waitlistEntries).where(and(eq(waitlistEntries.id, id), eq(waitlistEntries.wantsPromoter, true))).limit(1))[0];
  if (!e) return 'not_found';
  if (decision === 'approved' && e.status !== 'confirmed') return 'not_confirmed';

  await db.update(waitlistEntries).set({ promoterStatus: decision, promoterReviewedAt: new Date() }).where(eq(waitlistEntries.id, id));
  if (decision === 'rejected') return 'rejected';

  // Claim the send atomically; only the request that flips NULL → now() sends.
  const claimed = await db
    .update(waitlistEntries)
    .set({ promoterWelcomeSentAt: new Date() })
    .where(and(eq(waitlistEntries.id, id), isNull(waitlistEntries.promoterWelcomeSentAt)))
    .returning({ id: waitlistEntries.id });
  if (!claimed.length) return 'approved_no_email'; // already sent before (e.g. re-approved)

  const locale = e.locale as Locale;
  try {
    await sendPromoterWelcomeEmail(e.emailRaw, locale, {
      me: siteUrl(path(locale, '/me')),
      referral: referralUrl(e.refCode),
      ranking: siteUrl(path(locale, '/promoters')),
      rules: siteUrl(path(locale, '/terms')) + (locale === 'pt' ? '#programa-de-promotores' : '#promoter-program'),
      unsubscribe: unsubscribeUrl(e.id),
    });
  } catch (err) {
    console.error('[promoters] welcome email', err);
    // Release the claim so approving again retries the email.
    await db.update(waitlistEntries).set({ promoterWelcomeSentAt: null }).where(eq(waitlistEntries.id, id));
    return 'email_failed';
  }
  return 'approved';
}

/** Public ranking: approved, still-subscribed promoters with at least one confirmed friend. */
export async function leaderboard(limit = 20) {
  const db = await getDb();
  const base = and(eq(waitlistEntries.wantsPromoter, true), eq(waitlistEntries.promoterStatus, 'approved'), eq(waitlistEntries.status, 'confirmed'));
  const rows = await db
    .select({ name: waitlistEntries.name, friends: confirmedFriends, confirmedAt: waitlistEntries.confirmedAt })
    .from(waitlistEntries)
    .where(base);
  const ranked = rows
    .filter((r) => r.friends > 0)
    .sort((a, b) => b.friends - a.friends || new Date(a.confirmedAt ?? 0).getTime() - new Date(b.confirmedAt ?? 0).getTime());
  return {
    promoters: rows.length,
    friends: rows.reduce((a, r) => a + r.friends, 0),
    top: ranked.slice(0, limit).map((r, i) => ({ rank: i + 1, name: shortName(r.name), friends: r.friends })),
  };
}
