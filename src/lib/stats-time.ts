// Pure helpers (no Astro imports) so they can be unit-tested: Lisbon-time buckets for the admin charts.
// SQLite (D1) has no time zones, so the database groups by UTC hour and this file places each hour in its
// Lisbon bucket. Lisbon is always a whole number of hours from UTC, so a UTC hour never straddles two buckets.

export type Unit = 'hour' | 'day' | 'week';
export const HOUR = 3_600_000;

// Lisbon follows the EU rule: summer time (UTC+1) from the last Sunday of March to the last Sunday of October,
// both at 01:00 UTC. Plain arithmetic instead of Intl, which costs ~5 µs a call: the admin overview converts
// thousands of rows and the Worker has 10 ms of CPU. A unit test checks this against Intl hour by hour.
const lastSundayAt1Utc = (y: number, month: number) => {
  const last = new Date(Date.UTC(y, month, 0)); // last day of `month` (1-based)
  return Date.UTC(y, month - 1, last.getUTCDate() - last.getUTCDay(), 1);
};
const summer = new Map<number, [number, number]>();

/** Hours Lisbon is ahead of UTC at an instant: 0 in winter, 1 in summer. */
export function lisbonOffset(ms: number): number {
  const y = new Date(ms).getUTCFullYear();
  let s = summer.get(y);
  if (!s) summer.set(y, (s = [lastSundayAt1Utc(y, 3), lastSundayAt1Utc(y, 10)]));
  return ms >= s[0] && ms < s[1] ? 1 : 0;
}

/** Lisbon wall-clock parts of an instant. `dow`: 0 = Monday … 6 = Sunday. */
export function lisbonParts(ms: number) {
  const t = new Date(ms + lisbonOffset(ms) * HOUR);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), min: t.getUTCMinutes(), dow: (t.getUTCDay() + 6) % 7 };
}

/** The instant (UTC ms) of a Lisbon wall-clock time. Days and hours may overflow (Date.UTC normalises them). */
export function lisbonToUtc(y: number, m: number, d: number, h = 0): number {
  const wall = Date.UTC(y, m - 1, d, h);
  // Lisbon is UTC+0 or UTC+1: try the guess with each offset and keep the one that reads back right.
  for (const off of [0, 1]) {
    const t = wall - off * HOUR;
    const p = lisbonParts(t);
    if (Date.UTC(p.y, p.m - 1, p.d, p.h) === wall) return t;
  }
  return wall - HOUR; // a wall time skipped by the spring change (01:00 → 02:00): take the hour after
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "13/12/26, 00:19" in Lisbon time: the admin lists' date format (as pt-PT Intl, without its per-call cost). */
export function lisbonShortDateTime(ms: number): string {
  const p = lisbonParts(ms);
  return `${pad(p.d)}/${pad(p.m)}/${pad(p.y % 100)}, ${pad(p.h)}:${pad(p.min)}`;
}

/** Start of the Lisbon bucket holding `ms`, as wall-clock parts. Weeks start on Monday (as Postgres date_trunc). */
function bucketParts(ms: number, unit: Unit) {
  const p = lisbonParts(ms);
  if (unit === 'hour') return { y: p.y, m: p.m, d: p.d, h: p.h };
  if (unit === 'day') return { y: p.y, m: p.m, d: p.d, h: 0 };
  const monday = new Date(Date.UTC(p.y, p.m - 1, p.d - p.dow));
  return { y: monday.getUTCFullYear(), m: monday.getUTCMonth() + 1, d: monday.getUTCDate(), h: 0 };
}

/** "2026-12-01T14:00": the key of the Lisbon bucket holding `ms` (the chart reads it as a local time). */
export function bucketKey(ms: number, unit: Unit): string {
  const b = bucketParts(ms, unit);
  return `${b.y}-${pad(b.m)}-${pad(b.d)}T${pad(b.h)}:00`;
}

/** "2026-12-01" (a site_visits.day) → its bucket key. */
export const dayBucketKey = (day: string, unit: Exclude<Unit, 'hour'>) => bucketKey(lisbonToUtc(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8, 10)), 12), unit);

/**
 * A period of `count` buckets ending with the current one, and the period just before it.
 * Returns the UTC instants where each starts, and the bucket keys of the current period, oldest first.
 */
export function period(unit: Unit, count: number, now = Date.now()) {
  const cur = bucketParts(now, unit);
  const back = (n: number) => {
    // Hours: Lisbon hours start on UTC hours, so plain arithmetic (right across the clock changes too).
    if (unit === 'hour') return Math.floor(now / HOUR) * HOUR - n * HOUR;
    return lisbonToUtc(cur.y, cur.m, cur.d - n * (unit === 'week' ? 7 : 1));
  };
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) keys.push(bucketKey(back(i), unit));
  return { start: back(count - 1), prevStart: back(2 * count - 1), keys };
}
