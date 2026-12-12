/**
 * Numbers for the admin overview (src/pages/[s]/admin/index.astro). Everything is read from the database:
 * site visitors (site_visits), promoter link visits (link_visits) and the waitlist itself. Times are Lisbon time.
 *
 * A period ("range") is cut into buckets: hours for the last 24 h, days up to 30 days, weeks for 6 months.
 * Each KPI is also computed for the period just before, to show the change.
 */
import { sql } from 'drizzle-orm';
import { getDb } from './db/client';

type Row = Record<string, unknown>;
async function q<T extends Row>(query: ReturnType<typeof sql>): Promise<T[]> {
  const db = await getDb();
  const res = (await db.execute(query)) as unknown as { rows?: T[] } | T[];
  return Array.isArray(res) ? res : (res.rows ?? []);
}
const n = (v: unknown) => Number(v ?? 0);

export const RANGES = {
  '1d': { label: '24 horas', unit: 'hour', count: 24, step: '1 hour' },
  '7d': { label: '7 dias', unit: 'day', count: 7, step: '1 day' },
  '15d': { label: '15 dias', unit: 'day', count: 15, step: '1 day' },
  '30d': { label: '30 dias', unit: 'day', count: 30, step: '1 day' },
  '6m': { label: '6 meses', unit: 'week', count: 26, step: '1 week' },
} as const;
export type RangeKey = keyof typeof RANGES;
export const asRange = (v: string | null): RangeKey => (v && v in RANGES ? (v as RangeKey) : '30d');

/** The chart's lines, in this order (the colour follows the series, never its position). */
export const SERIES = [
  { key: 'visitors', label: 'Visitantes do site' },
  { key: 'waitlistVisitors', label: 'Visitantes da waitlist' },
  { key: 'joined', label: 'Inscrições' },
  { key: 'confirmed', label: 'Confirmados' },
  { key: 'referred', label: 'Por referral' },
] as const;
export type SeriesKey = (typeof SERIES)[number]['key'];

const TZ = `'Europe/Lisbon'`;
const local = (col: string) => sql.raw(`(${col} AT TIME ZONE ${TZ})`);

export async function overview(rangeKey: RangeKey) {
  const r = RANGES[rangeKey];
  const unit = sql.raw(`'${r.unit}'`);
  const step = sql.raw(`interval '${r.step}'`);
  const span = sql.raw(`(interval '${r.step}' * ${r.count})`);
  // Start of the first bucket of this period, and of the previous period (local time, no time zone).
  const start = sql`(date_trunc(${unit}, now() AT TIME ZONE ${sql.raw(TZ)}) - ${step} * ${sql.raw(String(r.count - 1))})`;
  const prevStart = sql`(${start} - ${span})`;

  /** Counts between two local times [from, to). */
  const counts = (from: ReturnType<typeof sql>, to: ReturnType<typeof sql>) => sql`
    SELECT
      (SELECT count(DISTINCT (day, visitor_hash)) FROM site_visits WHERE ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS visitors,
      (SELECT count(DISTINCT (day, visitor_hash)) FROM site_visits WHERE page = 'waitlist' AND ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS waitlist_visitors,
      (SELECT count(*) FROM link_visits WHERE ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS link_visits,
      (SELECT count(*) FROM waitlist_entries WHERE ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS joined,
      (SELECT count(*) FROM waitlist_entries WHERE ${local('confirmed_at')} >= ${from} AND ${local('confirmed_at')} < ${to}) AS confirmed,
      (SELECT count(*) FROM waitlist_entries WHERE referred_by IS NOT NULL AND ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS referred,
      (SELECT count(*) FROM waitlist_entries WHERE wants_promoter AND ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS promoters,
      (SELECT count(*) FROM waitlist_entries WHERE marketing_opt_in AND ${local('created_at')} >= ${from} AND ${local('created_at')} < ${to}) AS marketing`;
  const future = sql`(now() AT TIME ZONE ${sql.raw(TZ)} + interval '1 minute')`;

  const [[cur], [prev], buckets, totalsRow, visitSources, signupSources, pages, locales, chapters] = await Promise.all([
    q<Row>(counts(start, future)),
    q<Row>(counts(prevStart, start)),
    q<Row>(sql`
      WITH b AS (SELECT generate_series(${start}, date_trunc(${unit}, now() AT TIME ZONE ${sql.raw(TZ)}), ${step}) AS t)
      SELECT to_char(b.t, 'YYYY-MM-DD"T"HH24:MI') AS t,
        (SELECT count(DISTINCT (day, visitor_hash)) FROM site_visits WHERE date_trunc(${unit}, ${local('created_at')}) = b.t) AS visitors,
        (SELECT count(DISTINCT (day, visitor_hash)) FROM site_visits WHERE page = 'waitlist' AND date_trunc(${unit}, ${local('created_at')}) = b.t) AS waitlist_visitors,
        (SELECT count(*) FROM waitlist_entries WHERE date_trunc(${unit}, ${local('created_at')}) = b.t) AS joined,
        (SELECT count(*) FROM waitlist_entries WHERE date_trunc(${unit}, ${local('confirmed_at')}) = b.t) AS confirmed,
        (SELECT count(*) FROM waitlist_entries WHERE referred_by IS NOT NULL AND date_trunc(${unit}, ${local('created_at')}) = b.t) AS referred
      FROM b ORDER BY b.t`),
    q<Row>(sql`
      SELECT count(*) AS total,
        count(*) FILTER (WHERE status = 'confirmed') AS confirmed,
        count(*) FILTER (WHERE status = 'pending') AS pending,
        count(*) FILTER (WHERE status = 'unsubscribed') AS unsub,
        count(*) FILTER (WHERE flagged) AS flagged,
        count(*) FILTER (WHERE marketing_opt_in AND status = 'confirmed') AS marketing,
        count(*) FILTER (WHERE wants_promoter AND status = 'confirmed') AS promoters,
        count(*) FILTER (WHERE referred_by IS NOT NULL AND status = 'confirmed') AS referred
      FROM waitlist_entries`),
    q<{ k: string | null; n: string }>(sql`
      SELECT COALESCE(source, 'direto') AS k, count(DISTINCT (day, visitor_hash)) AS n FROM site_visits
      WHERE ${local('created_at')} >= ${start} GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
    q<{ k: string | null; n: string }>(sql`
      SELECT COALESCE(utm_source, CASE WHEN referred_by IS NOT NULL THEN 'promotor' ELSE 'direto' END) AS k, count(*) AS n FROM waitlist_entries
      WHERE ${local('created_at')} >= ${start} GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
    q<{ k: string | null; n: string }>(sql`
      SELECT page AS k, count(DISTINCT (day, visitor_hash)) AS n FROM site_visits WHERE ${local('created_at')} >= ${start} GROUP BY 1 ORDER BY 2 DESC`),
    q<{ k: string | null; n: string }>(sql`
      SELECT locale AS k, count(*) AS n FROM waitlist_entries WHERE ${local('created_at')} >= ${start} GROUP BY 1 ORDER BY 2 DESC`),
    q<{ k: string | null; n: string }>(sql`
      SELECT COALESCE(favorite_chapter, 'sem preferência') AS k, count(*) AS n FROM waitlist_entries WHERE ${local('created_at')} >= ${start} GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
  ]);

  const kpi = (row: Row | undefined) => ({
    visitors: n(row?.visitors),
    waitlistVisitors: n(row?.waitlist_visitors),
    linkVisits: n(row?.link_visits),
    joined: n(row?.joined),
    confirmed: n(row?.confirmed),
    referred: n(row?.referred),
    promoters: n(row?.promoters),
    marketing: n(row?.marketing),
  });
  const list = (rows: { k: string | null; n: string }[]) => rows.map((x) => ({ k: x.k ?? '-', n: n(x.n) }));
  const t = totalsRow[0];
  return {
    range: rangeKey,
    unit: r.unit,
    current: kpi(cur),
    previous: kpi(prev),
    points: buckets.map((b) => ({
      t: String(b.t),
      visitors: n(b.visitors),
      waitlistVisitors: n(b.waitlist_visitors),
      joined: n(b.joined),
      confirmed: n(b.confirmed),
      referred: n(b.referred),
    })),
    totals: {
      total: n(t?.total),
      confirmed: n(t?.confirmed),
      pending: n(t?.pending),
      unsub: n(t?.unsub),
      flagged: n(t?.flagged),
      marketing: n(t?.marketing),
      promoters: n(t?.promoters),
      referred: n(t?.referred),
    },
    breakdown: { visitSources: list(visitSources), signupSources: list(signupSources), pages: list(pages), locales: list(locales), chapters: list(chapters) },
  };
}
export type Overview = Awaited<ReturnType<typeof overview>>;

/**
 * The activity list under the chart: the people and the (anonymous) visits behind the chart's lines, for the same
 * period. Each row lists the chart categories it belongs to; the page shows the rows whose category is switched on
 * in the chart's legend. Newest first, at most LIST_MAX of each kind.
 */
export const LIST_MAX = 1000;

export type PersonRow = {
  id: string;
  name: string;
  email_raw: string;
  phone: string | null;
  instagram: string | null;
  status: string;
  wants_promoter: boolean;
  promoter_status: string | null;
  source: string;
  referrer: string | null;
  locale: string;
  marketing_opt_in: boolean;
  flagged: boolean;
  created_at: string;
  confirmed_at: string | null;
  in_joined: boolean;
  in_confirmed: boolean;
};
export type VisitRow = { created_at: string; page: string; source: string | null };

export async function activityRows(rangeKey: RangeKey) {
  const r = RANGES[rangeKey];
  const start = sql`(date_trunc(${sql.raw(`'${r.unit}'`)}, now() AT TIME ZONE ${sql.raw(TZ)}) - ${sql.raw(`interval '${r.step}'`)} * ${sql.raw(String(r.count - 1))})`;
  const [people, visits] = await Promise.all([
    // Signed up or confirmed in the period.
    q<PersonRow>(sql`
      SELECT e.id, e.name, e.email_raw, e.phone, e.instagram, e.status, e.wants_promoter, e.promoter_status, e.locale,
        e.marketing_opt_in, e.flagged, e.created_at, e.confirmed_at,
        COALESCE(e.utm_source, CASE WHEN e.referred_by IS NOT NULL THEN 'promotor' ELSE 'direto' END) AS source,
        (SELECT r.name FROM waitlist_entries r WHERE r.id = e.referred_by) AS referrer,
        ${local('e.created_at')} >= ${start} AS in_joined,
        COALESCE(${local('e.confirmed_at')} >= ${start}, false) AS in_confirmed
      FROM waitlist_entries e
      WHERE ${local('e.created_at')} >= ${start} OR ${local('e.confirmed_at')} >= ${start}
      ORDER BY e.created_at DESC LIMIT ${LIST_MAX}`),
    q<VisitRow>(sql`
      SELECT created_at, page, source FROM site_visits WHERE ${local('created_at')} >= ${start}
      ORDER BY created_at DESC LIMIT ${LIST_MAX}`),
  ]);
  return { people, visits };
}

/** The shortest of the periods (24 horas … 6 meses) that contains this moment: "how recent" at a glance. */
export function periodOf(when: Date | string, now = Date.now()): string {
  const h = (now - new Date(when).getTime()) / 36e5;
  if (h <= 24) return RANGES['1d'].label;
  if (h <= 7 * 24) return RANGES['7d'].label;
  if (h <= 15 * 24) return RANGES['15d'].label;
  if (h <= 30 * 24) return RANGES['30d'].label;
  if (h <= 183 * 24) return RANGES['6m'].label;
  return 'Mais de 6 meses';
}
