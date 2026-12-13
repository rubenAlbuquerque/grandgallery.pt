/**
 * Site visitors for the admin charts (table site_visits). One row per visitor, day and page: the same person
 * opening the same page ten times in a day counts once. No cookies, no IP stored (see visitorHash).
 */
import { getDb } from './db/client';
import { siteVisits } from './db/schema';
import { visitorHash } from './crypto';
import { BOT_UA } from './promoters';

export const VISIT_PAGES = ['home', 'waitlist', 'other'] as const;
export type VisitPage = (typeof VISIT_PAGES)[number];

/** Today's date in Lisbon, YYYY-MM-DD. */
export const lisbonDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(d);

/** Short, safe label for where the visitor came from. */
export function cleanSource(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase().replace(/^www\./, '').slice(0, 40);
  return /^[a-z0-9][a-z0-9._ -]*$/.test(s) ? s : null;
}

export async function recordVisit(ip: string | undefined, userAgent: string, page: string, source: unknown): Promise<void> {
  if (!ip || BOT_UA.test(userAgent)) return;
  const p: VisitPage = (VISIT_PAGES as readonly string[]).includes(page) ? (page as VisitPage) : 'other';
  const day = lisbonDay();
  const db = await getDb();
  await db
    .insert(siteVisits)
    .values({ day, visitorHash: visitorHash(day, ip, userAgent), page: p, source: cleanSource(source) })
    .onConflictDoNothing();
}
