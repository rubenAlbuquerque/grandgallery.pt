import { sql } from 'drizzle-orm';
import { getDb } from './db/client';
import { rateLimits } from './db/schema';

/**
 * Fixed-window limiter stored in the database (works across Worker instances). Times are milliseconds (schema.ts).
 * Returns true when the request is allowed.
 */
export async function allow(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  // Local dev: every request comes from localhost (one IP) and tests reuse the same emails, so the limits would
  // only get in the way. Production (any deploy) always enforces them.
  // scripts/smoke.sh tests the limit itself: it needs RATE_LIMIT_IN_DEV=1 in .env (the Worker does not see the shell).
  if (!import.meta.env.PROD && !process.env.RATE_LIMIT_IN_DEV) return true;
  const db = await getDb();
  const now = new Date();
  const windowStartCutoff = new Date(now.getTime() - windowSeconds * 1000);
  const rows = await db
    .insert(rateLimits)
    .values({ key, count: 1, windowStart: now })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.windowStart} < ${windowStartCutoff.getTime()} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${rateLimits.windowStart} < ${windowStartCutoff.getTime()} THEN ${now.getTime()} ELSE ${rateLimits.windowStart} END`,
      },
    })
    .returning({ count: rateLimits.count });
  return (rows[0]?.count ?? 1) <= limit;
}
