/**
 * Promoter applications (admin review) and the public promoter ranking.
 * An application = a waitlist entry with wants_promoter = true.
 * promoter_status: null (not reviewed) | 'approved' | 'rejected'.
 */
import type { AstroCookies } from 'astro';
import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { getDb } from './db/client';
import { linkVisits, waitlistEntries } from './db/schema';
import { hashIp, sha256 } from './crypto';
import { path, type Locale } from '@/i18n';
import { nextChapter, promoterProgram } from '@/config/site';
import { sendPromoterWelcomeEmail, siteUrl } from './email';
import { emailLoginUrl, GUEST_COOKIE, isPromoter, promoterStatusOkSql, readGuestCookie, referralUrl, unsubscribeUrl } from './waitlist';
import { shortName } from './names';
import type { BoardRow } from './board-html';

export type PromoterFilter = 'pending' | 'approved' | 'rejected' | 'all';
export type Decision = 'approved' | 'rejected';

/**
 * Confirmed, unflagged friends — same rule as the waitlist ranking.
 * The outer column is written out in full on purpose: in single-table queries Drizzle renders
 * ${waitlistEntries.id} as a bare "id", which inside the subquery would mean r.id.
 */
const confirmedFriends = sql<number>`(SELECT count(*) FROM waitlist_entries r WHERE r.referred_by = "waitlist_entries"."id" AND r.status = 'confirmed' AND r.flagged = false)`.mapWith(Number);
const joinedFriends = sql<number>`(SELECT count(*) FROM waitlist_entries r WHERE r.referred_by = "waitlist_entries"."id")`.mapWith(Number);

/** Tickets (not refunded) sold through the promoter's link for one party. */
const ticketsFor = (chapter: string) =>
  sql<number>`(SELECT count(*) FROM ticket_sales s WHERE s.promoter_id = "waitlist_entries"."id" AND s.chapter = ${chapter} AND s.refunded = false)`.mapWith(Number);
const commissionFor = (chapter: string) =>
  sql<number>`(SELECT coalesce(sum(s.commission_cents), 0) FROM ticket_sales s WHERE s.promoter_id = "waitlist_entries"."id" AND s.chapter = ${chapter} AND s.refunded = false)`.mapWith(Number);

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
      joinedFriends,
      visits: sql<number>`(SELECT count(*) FROM link_visits v WHERE v.promoter_id = "waitlist_entries"."id")`.mapWith(Number),
      tickets: sql<number>`(SELECT count(*) FROM ticket_sales s WHERE s.promoter_id = "waitlist_entries"."id" AND s.refunded = false)`.mapWith(Number),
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
      // Login links (single use, 7 days): the private pages only open under a temporary code given at login.
      me: await emailLoginUrl(e.id),
      referral: referralUrl(e.refCode),
      ranking: await emailLoginUrl(e.id, 'promoters'),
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

// ---------- thermometer, stats and ranking (current party) ----------

/** Milestones reached and the next one, for a number of tickets. Every milestone reached adds up. */
export function milestoneState(tickets: number) {
  const all = promoterProgram.milestones;
  const reached = all.filter((m) => tickets >= m.tickets);
  const next = all.find((m) => tickets < m.tickets) ?? null;
  return { reached, next, bonusCents: reached.reduce((a, m) => a + m.cashCents, 0), max: all.at(-1)!.tickets };
}

export type { BoardRow };

/**
 * Ranking for one party: promoters (see PROMOTER_APPROVAL), still subscribed, by tickets sold through their link,
 * then confirmed friends, then who confirmed first. Every promoter is listed, also those with nothing sold yet.
 */
export async function leaderboard(limit = 20, meId?: string | null, chapter = nextChapter.slug) {
  const db = await getDb();
  const rows = await db
    .select({ id: waitlistEntries.id, name: waitlistEntries.name, refCode: waitlistEntries.refCode, tickets: ticketsFor(chapter), friends: confirmedFriends, confirmedAt: waitlistEntries.confirmedAt })
    .from(waitlistEntries)
    .where(and(eq(waitlistEntries.wantsPromoter, true), promoterStatusOkSql(), eq(waitlistEntries.status, 'confirmed')));
  const ranked = rows
    .sort((a, b) => b.tickets - a.tickets || b.friends - a.friends || new Date(a.confirmedAt ?? 0).getTime() - new Date(b.confirmedAt ?? 0).getTime())
    .map((r, i): BoardRow => ({ rank: i + 1, name: shortName(r.name), photo: `/api/avatar/${r.refCode}`, tickets: r.tickets, friends: r.friends, me: r.id === meId }));
  const top = ranked.slice(0, limit);
  const mine = ranked.find((r) => r.me) ?? null;
  return {
    promoters: rows.length,
    tickets: rows.reduce((a, r) => a + r.tickets, 0),
    friends: rows.reduce((a, r) => a + r.friends, 0),
    top,
    /** The viewer's own row when it isn't already in `top`. */
    me: mine && !top.some((r) => r.me) ? mine : null,
    myRank: mine?.rank ?? null,
  };
}

// ---------- link visits ----------

/** Link previews and crawlers (WhatsApp, Instagram, Telegram… fetch the link when it is pasted): not people. */
export const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|slack|skype|embedly|vkshare|headless|curl|wget|python|okhttp|^$/i;

/**
 * Someone opened /w/<ref code>: counted once per person (IP + browser) for promoters only.
 * Not counted: bots and link previews, and the promoter opening their own link.
 */
export async function recordLinkVisit(refCode: string, ip: string | undefined, userAgent: string, cookies: AstroCookies) {
  if (BOT_UA.test(userAgent) || !ip) return;
  const db = await getDb();
  const promoter = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.refCode, refCode)).limit(1))[0];
  if (!isPromoter(promoter)) return;
  if (readGuestCookie(cookies.get(GUEST_COOKIE)?.value)?.entryId === promoter.id) return;
  const visitorHash = hashIp(`${ip}|${userAgent}`)!;
  await db.insert(linkVisits).values({ promoterId: promoter.id, visitorHash }).onConflictDoNothing();
}

/** Everything the personal promoter page shows. */
export async function promoterStats(entryId: string, chapter = nextChapter.slug) {
  const db = await getDb();
  const r = (
    await db
      .select({ tickets: ticketsFor(chapter), commission: commissionFor(chapter), joined: joinedFriends, confirmed: confirmedFriends })
      .from(waitlistEntries)
      .where(eq(waitlistEntries.id, entryId))
  )[0];
  const tickets = r?.tickets ?? 0;
  const m = milestoneState(tickets);
  const board = await leaderboard(5, entryId, chapter);
  // A failing count (e.g. link_visits not migrated yet: restart the dev server) must not take the whole page down.
  const visitors = await db
    .select({ n: count() })
    .from(linkVisits)
    .where(eq(linkVisits.promoterId, entryId))
    .then((r) => Number(r[0]?.n ?? 0))
    .catch((err) => (console.error('[promoters] link visits count failed', err), 0));
  return {
    tickets,
    visitors,
    joined: r?.joined ?? 0,
    confirmed: r?.confirmed ?? 0,
    commissionCents: r?.commission ?? 0,
    bonusCents: m.bonusCents,
    earningsCents: (r?.commission ?? 0) + m.bonusCents,
    rank: board.myRank,
    promoters: board.promoters,
    /** Top 5 of the ranking, and the viewer's own row when they aren't in it. */
    top: board.top,
    me: board.me,
    milestones: m,
  };
}

/**
 * A promoter's photo from Gravatar (looked up by the SHA-256 of their email), or null when they have none.
 * Only promoters: this never reveals whether any other email has a photo.
 */
export async function promoterPhoto(refCode: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  const db = await getDb();
  const e = (await db.select().from(waitlistEntries).where(eq(waitlistEntries.refCode, refCode)).limit(1))[0];
  if (!e || !isPromoter(e)) return null;
  const res = await fetch(`https://gravatar.com/avatar/${sha256(e.email.trim().toLowerCase())}?s=160&d=404`, { signal: AbortSignal.timeout(4000) });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) return null;
  return { body: await res.arrayBuffer(), type };
}
