/**
 * Connections to a remote Postgres. A plain module (no `astro:env`, no `@/` alias) so that
 * netlify/functions, which Netlify bundles itself, can use it too.
 */
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

/** An explicit connection string (DATABASE_URL): Neon over HTTP. */
export async function neonDb(url: string): Promise<DB> {
  const { neon } = await import('@neondatabase/serverless');
  const { drizzle } = await import('drizzle-orm/neon-http');
  return drizzle(neon(url), { schema }) as unknown as DB;
}

/**
 * Netlify Database: Netlify sets NETLIFY_DB_URL and NETLIFY_DB_DRIVER for the project's deploys and
 * functions (the URL can change at runtime: @netlify/database reads it again on each query).
 * Null when the environment has no Netlify Database.
 */
export async function netlifyDb(): Promise<DB | null> {
  const { getDatabase, MissingDatabaseConnectionError } = await import('@netlify/database');
  let conn: ReturnType<typeof getDatabase>;
  try {
    conn = getDatabase();
  } catch (err) {
    if (err instanceof MissingDatabaseConnectionError) return null;
    throw err;
  }
  if (conn.driver === 'serverless') {
    const { drizzle } = await import('drizzle-orm/neon-http');
    return drizzle(conn.httpClient, { schema }) as unknown as DB;
  }
  const { drizzle } = await import('drizzle-orm/node-postgres');
  return drizzle(conn.pool, { schema }) as unknown as DB;
}
