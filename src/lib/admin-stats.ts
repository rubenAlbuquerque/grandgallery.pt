/**
 * Numbers for the admin overview (src/pages/[s]/admin/index.astro). Everything is read from the database:
 * site visitors (site_visits), promoter link visits (link_visits) and the waitlist itself. Times are Lisbon time.
 *
 * A period ("range") is cut into buckets: hours for 1 h / 12 h / 24 h, days up to 30 days, weeks for 6 months.
 * Each KPI is also computed for the period just before, to show the change.
 *
 * D1 bills rows read and the Worker has 10 ms of CPU: each table is read once over the period (two periods for
 * the KPIs), through the indexes on created_at / confirmed_at, grouped in SQL by UTC hour (or by day for the
 * visitors). The few grouped rows are then placed in Lisbon buckets here (src/lib/stats-time.ts).
 */
import { sql } from 'drizzle-orm';
import { allRows } from './db/client';
import { bucketKey, dayBucketKey, HOUR, period, type Unit } from './stats-time';

type Row = Record<string, unknown>;
const q = <T extends Row>(query: ReturnType<typeof sql>) => allRows<T>(query);
const n = (v: unknown) => Number(v ?? 0);

export const RANGES = {
  '1h': { label: '1 hora', unit: 'hour', count: 1 },
  '12h': { label: '12 horas', unit: 'hour', count: 12 },
  '1d': { label: '24 horas', unit: 'hour', count: 24 },
  '7d': { label: '7 dias', unit: 'day', count: 7 },
  '15d': { label: '15 dias', unit: 'day', count: 15 },
  '30d': { label: '30 dias', unit: 'day', count: 30 },
  '6m': { label: '6 meses', unit: 'week', count: 26 },
} as const satisfies Record<string, { label: string; unit: Unit; count: number }>;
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

type Kpi = { visitors: number; waitlistVisitors: number; linkVisits: number; joined: number; confirmed: number; referred: number; promoters: number; marketing: number };
const emptyKpi = (): Kpi => ({ visitors: 0, waitlistVisitors: 0, linkVisits: 0, joined: 0, confirmed: 0, referred: 0, promoters: 0, marketing: 0 });
type Point = { t: string; visitors: number; waitlistVisitors: number; joined: number; confirmed: number; referred: number };
type Count = { k: string | null; n: number };

/** The top `limit` keys of a tally, largest first. */
const top = (m: Map<string, number>, limit = Infinity) =>
  [...m].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, v]) => ({ k, n: v }));
const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);

export async function overview(rangeKey: RangeKey) {
  const r = RANGES[rangeKey];
  const { start, prevStart, keys } = period(r.unit, r.count);
  // Visitors per chart bucket: by UTC hour for hours (exact), by Lisbon day otherwise (a visitor counts once a day).
  const visitorBuckets =
    r.unit === 'hour'
      ? sql`SELECT created_at / ${HOUR} AS b, count(DISTINCT visitor_hash) AS v, count(DISTINCT CASE WHEN page = 'waitlist' THEN visitor_hash END) AS w
          FROM site_visits WHERE created_at >= ${start} GROUP BY b`
      : sql`SELECT day AS b, count(DISTINCT visitor_hash) AS v, count(DISTINCT CASE WHEN page = 'waitlist' THEN visitor_hash END) AS w
          FROM site_visits WHERE created_at >= ${start} GROUP BY day`;

  const [joinedRows, confirmedRows, linkRows, [visitorKpis], visitorRows, totalsRow, visitSources, pages, signups] = await Promise.all([
    // Signups of both periods, per UTC hour.
    q<{ h: number; joined: number; referred: number; promoters: number; marketing: number }>(sql`
      SELECT created_at / ${HOUR} AS h, count(*) AS joined, sum(referred_by IS NOT NULL) AS referred,
        sum(wants_promoter) AS promoters, sum(marketing_opt_in) AS marketing
      FROM waitlist_entries WHERE created_at >= ${prevStart} GROUP BY h`),
    q<{ h: number; n: number }>(sql`
      SELECT confirmed_at / ${HOUR} AS h, count(*) AS n FROM waitlist_entries WHERE confirmed_at >= ${prevStart} GROUP BY h`),
    q<{ h: number; n: number }>(sql`
      SELECT created_at / ${HOUR} AS h, count(*) AS n FROM link_visits WHERE created_at >= ${prevStart} GROUP BY h`),
    // Visitors of each period: a visitor counts once a day (and once per waitlist visit a day).
    q<Row>(sql`
      SELECT
        count(DISTINCT CASE WHEN created_at >= ${start} THEN day || visitor_hash END) AS cur,
        count(DISTINCT CASE WHEN created_at < ${start} THEN day || visitor_hash END) AS prev,
        count(DISTINCT CASE WHEN created_at >= ${start} AND page = 'waitlist' THEN day || visitor_hash END) AS cur_w,
        count(DISTINCT CASE WHEN created_at < ${start} AND page = 'waitlist' THEN day || visitor_hash END) AS prev_w
      FROM site_visits WHERE created_at >= ${prevStart}`),
    q<{ b: number | string; v: number; w: number }>(visitorBuckets),
    q<Row>(sql`
      SELECT count(*) AS total,
        sum(status = 'confirmed') AS confirmed,
        sum(status = 'pending') AS pending,
        sum(status = 'unsubscribed') AS unsub,
        sum(flagged) AS flagged,
        sum(marketing_opt_in AND status = 'confirmed') AS marketing,
        sum(wants_promoter AND status = 'confirmed') AS promoters,
        sum(referred_by IS NOT NULL AND status = 'confirmed') AS referred
      FROM waitlist_entries`),
    q<Count>(sql`
      SELECT COALESCE(source, 'direto') AS k, count(DISTINCT day || visitor_hash) AS n FROM site_visits
      WHERE created_at >= ${start} GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
    q<Count>(sql`
      SELECT page AS k, count(DISTINCT day || visitor_hash) AS n FROM site_visits WHERE created_at >= ${start} GROUP BY 1 ORDER BY 2 DESC`),
    // Signup breakdowns (source, language, party) in one read: the counts add up per dimension here.
    q<{ src: string; locale: string | null; chapter: string; n: number }>(sql`
      SELECT COALESCE(utm_source, CASE WHEN referred_by IS NOT NULL THEN 'promotor' ELSE 'direto' END) AS src,
        locale, COALESCE(favorite_chapter, 'sem preferência') AS chapter, count(*) AS n
      FROM waitlist_entries WHERE created_at >= ${start} GROUP BY 1, 2, 3`),
  ]);

  const current = emptyKpi();
  const previous = emptyKpi();
  const points = new Map<string, Point>(keys.map((t) => [t, { t, visitors: 0, waitlistVisitors: 0, joined: 0, confirmed: 0, referred: 0 }]));
  const pointAt = (h: number) => points.get(bucketKey(h * HOUR, r.unit));
  const kpiAt = (h: number) => (h * HOUR >= start ? current : previous);

  for (const x of joinedRows) {
    const k = kpiAt(n(x.h));
    k.joined += n(x.joined);
    k.referred += n(x.referred);
    k.promoters += n(x.promoters);
    k.marketing += n(x.marketing);
    const p = pointAt(n(x.h));
    if (p) {
      p.joined += n(x.joined);
      p.referred += n(x.referred);
    }
  }
  for (const x of confirmedRows) {
    kpiAt(n(x.h)).confirmed += n(x.n);
    const p = pointAt(n(x.h));
    if (p) p.confirmed += n(x.n);
  }
  for (const x of linkRows) kpiAt(n(x.h)).linkVisits += n(x.n);
  current.visitors = n(visitorKpis?.cur);
  previous.visitors = n(visitorKpis?.prev);
  current.waitlistVisitors = n(visitorKpis?.cur_w);
  previous.waitlistVisitors = n(visitorKpis?.prev_w);
  // A week's visitors = the sum of its days' visitors (once a day each, as everywhere else).
  for (const x of visitorRows) {
    const p = points.get(r.unit === 'hour' ? bucketKey(n(x.b) * HOUR, 'hour') : dayBucketKey(String(x.b), r.unit));
    if (!p) continue;
    p.visitors += n(x.v);
    p.waitlistVisitors += n(x.w);
  }

  const bySource = new Map<string, number>();
  const byLocale = new Map<string, number>();
  const byChapter = new Map<string, number>();
  for (const x of signups) {
    add(bySource, x.src, n(x.n));
    add(byLocale, x.locale ?? '-', n(x.n));
    add(byChapter, x.chapter, n(x.n));
  }

  const list = (rows: Count[]) => rows.map((x) => ({ k: x.k ?? '-', n: n(x.n) }));
  const t = totalsRow[0];
  return {
    range: rangeKey,
    unit: r.unit,
    current,
    previous,
    points: [...points.values()],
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
    breakdown: {
      visitSources: list(visitSources),
      signupSources: top(bySource, 8),
      pages: list(pages),
      locales: top(byLocale),
      chapters: top(byChapter, 8),
    },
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

type RawPerson = Omit<PersonRow, 'wants_promoter' | 'marketing_opt_in' | 'flagged' | 'created_at' | 'confirmed_at' | 'in_joined' | 'in_confirmed'> & {
  wants_promoter: number;
  marketing_opt_in: number;
  flagged: number;
  created_at: number;
  confirmed_at: number | null;
};

const iso = (ms: number) => new Date(ms).toISOString();

export async function activityRows(rangeKey: RangeKey) {
  const r = RANGES[rangeKey];
  const { start } = period(r.unit, r.count);
  const [people, visits] = await Promise.all([
    // Signed up or confirmed in the period.
    q<RawPerson>(sql`
      SELECT e.id, e.name, e.email_raw, e.phone, e.instagram, e.status, e.wants_promoter, e.promoter_status, e.locale,
        e.marketing_opt_in, e.flagged, e.created_at, e.confirmed_at,
        COALESCE(e.utm_source, CASE WHEN e.referred_by IS NOT NULL THEN 'promotor' ELSE 'direto' END) AS source,
        (SELECT r.name FROM waitlist_entries r WHERE r.id = e.referred_by) AS referrer
      FROM waitlist_entries e
      WHERE e.created_at >= ${start} OR e.confirmed_at >= ${start}
      ORDER BY e.created_at DESC LIMIT ${LIST_MAX}`),
    q<{ created_at: number; page: string; source: string | null }>(sql`
      SELECT created_at, page, source FROM site_visits WHERE created_at >= ${start}
      ORDER BY created_at DESC LIMIT ${LIST_MAX}`),
  ]);
  return {
    people: people.map(
      (p): PersonRow => ({
        ...p,
        wants_promoter: !!p.wants_promoter,
        marketing_opt_in: !!p.marketing_opt_in,
        flagged: !!p.flagged,
        created_at: iso(p.created_at),
        confirmed_at: p.confirmed_at == null ? null : iso(p.confirmed_at),
        in_joined: p.created_at >= start,
        in_confirmed: p.confirmed_at != null && p.confirmed_at >= start,
      }),
    ),
    visits: visits.map((v): VisitRow => ({ ...v, created_at: iso(v.created_at) })),
  };
}

/** The shortest of the periods (1 hora … 6 meses) that contains this moment: "how recent" at a glance. */
export function periodOf(when: Date | string, now = Date.now()): string {
  const h = (now - new Date(when).getTime()) / 36e5;
  if (h <= 1) return RANGES['1h'].label;
  if (h <= 12) return RANGES['12h'].label;
  if (h <= 24) return RANGES['1d'].label;
  if (h <= 7 * 24) return RANGES['7d'].label;
  if (h <= 15 * 24) return RANGES['15d'].label;
  if (h <= 30 * 24) return RANGES['30d'].label;
  if (h <= 183 * 24) return RANGES['6m'].label;
  return 'Mais de 6 meses';
}
