import { env } from 'cloudflare:workers';
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from './schema';

export type DB = DrizzleD1Database<typeof schema>;

let db: DB | undefined;

/**
 * The Cloudflare D1 database (binding DB in wrangler.jsonc). The same code runs everywhere:
 *   - production: the D1 database on Cloudflare;
 *   - `astro dev` / `wrangler dev`: a local D1 (SQLite file under .wrangler/state), created and
 *     migrated with `pnpm db:migrate:local` (see docs/cloudflare.md).
 * Async on purpose: callers `await getDb()`, as they did with the Postgres client.
 */
export async function getDb(): Promise<DB> {
  if (!env.DB) throw new Error('No database: the D1 binding "DB" is missing (wrangler.jsonc → d1_databases)');
  db ??= drizzle(env.DB, { schema });
  return db;
}

/**
 * Raw SQL rows (for the queries Drizzle's builder can't express: window functions, grouped reports).
 */
export async function allRows<T>(query: Parameters<DB['all']>[0]): Promise<T[]> {
  return (await getDb()).all<T>(query);
}

export { isUniqueViolation } from './errors';
