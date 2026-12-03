import { sql } from 'drizzle-orm';
import { getDb } from './db/client';

type Row = Record<string, unknown>;
async function q<T extends Row>(query: ReturnType<typeof sql>): Promise<T[]> {
  const db = await getDb();
  const res = (await db.execute(query)) as unknown as { rows?: T[] } | T[];
  return Array.isArray(res) ? res : (res.rows ?? []);
}

export async function overview() {
  const [totals] = await q<{ total: string; confirmed: string; pending: string; unsub: string; flagged: string; referred: string; marketing: string; promoters: string }>(sql`
    SELECT count(*) AS total,
      count(*) FILTER (WHERE status = 'confirmed') AS confirmed,
      count(*) FILTER (WHERE status = 'pending') AS pending,
      count(*) FILTER (WHERE status = 'unsubscribed') AS unsub,
      count(*) FILTER (WHERE flagged) AS flagged,
      count(*) FILTER (WHERE referred_by IS NOT NULL AND status = 'confirmed') AS referred,
      count(*) FILTER (WHERE marketing_opt_in AND status = 'confirmed') AS marketing,
      count(*) FILTER (WHERE wants_promoter AND status = 'confirmed') AS promoters
    FROM waitlist_entries`);

  const daily = await q<{ day: string; joined: string; confirmed: string }>(sql`
    SELECT to_char(d::date, 'YYYY-MM-DD') AS day,
      (SELECT count(*) FROM waitlist_entries WHERE created_at::date = d::date) AS joined,
      (SELECT count(*) FROM waitlist_entries WHERE confirmed_at::date = d::date) AS confirmed
    FROM generate_series(current_date - interval '29 days', current_date, interval '1 day') d
    ORDER BY d`);

  const by = (col: string) =>
    q<{ k: string | null; n: string }>(sql`SELECT ${sql.raw(col)} AS k, count(*) AS n FROM waitlist_entries WHERE status = 'confirmed' GROUP BY 1 ORDER BY 2 DESC LIMIT 12`);
  const [source, zone, chapter, age] = await Promise.all([by(`COALESCE(utm_source, CASE WHEN referred_by IS NOT NULL THEN 'referral' ELSE '(direct)' END)`), by('zone'), by('favorite_chapter'), by('age_range')]);

  const topReferrers = await q<{ name: string; email_raw: string; ref_code: string; confirmed: string; joined: string }>(sql`
    SELECT e.name, e.email_raw, e.ref_code,
      count(r.*) FILTER (WHERE r.status = 'confirmed' AND NOT r.flagged) AS confirmed,
      count(r.*) AS joined
    FROM waitlist_entries e JOIN waitlist_entries r ON r.referred_by = e.id
    GROUP BY e.id ORDER BY 4 DESC, 5 DESC LIMIT 10`);

  const n = (v: unknown) => Number(v ?? 0);
  return {
    totals: { total: n(totals?.total), confirmed: n(totals?.confirmed), pending: n(totals?.pending), unsub: n(totals?.unsub), flagged: n(totals?.flagged), referred: n(totals?.referred), marketing: n(totals?.marketing), promoters: n(totals?.promoters) },
    daily: daily.map((d) => ({ day: d.day, joined: n(d.joined), confirmed: n(d.confirmed) })),
    breakdown: { source, zone, chapter, age },
    topReferrers: topReferrers.map((r) => ({ ...r, confirmed: n(r.confirmed), joined: n(r.joined) })),
  };
}
