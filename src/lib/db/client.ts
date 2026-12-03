import { DATABASE_URL, NETLIFY_DATABASE_URL } from 'astro:env/server';
import * as schema from './schema';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

let dbPromise: Promise<DB> | undefined;

/**
 * Production: Neon/Netlify DB over HTTP.
 * Local dev without a URL: embedded Postgres (PGlite) persisted in ./.data, migrated automatically.
 */
export function getDb(): Promise<DB> {
  dbPromise ??= (async () => {
    const url = DATABASE_URL || NETLIFY_DATABASE_URL;
    if (url) {
      const { neon } = await import('@neondatabase/serverless');
      const { drizzle } = await import('drizzle-orm/neon-http');
      return drizzle(neon(url), { schema }) as unknown as DB;
    }
    if (import.meta.env.PROD) {
      throw new Error('DATABASE_URL is not set');
    }
    // PGlite is single-process: two dev servers on the same folder overwrite each other.
    // Tests and a second server use their own folder: PGLITE_DIR=/tmp/gg-test pnpm dev --port 4399
    const dir = process.env.PGLITE_DIR || './.data/pglite';
    const { mkdir } = await import('node:fs/promises');
    await mkdir(dir, { recursive: true });
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle } = await import('drizzle-orm/pglite');
    const { migrate } = await import('drizzle-orm/pglite/migrator');
    const client = new PGlite(dir);
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: './drizzle' }); // runs when the server starts: restart `pnpm dev` after a new migration
    console.info(`[db] using local PGlite at ${dir}`);
    return db as unknown as DB;
  })();
  dbPromise.catch(() => (dbPromise = undefined)); // retry on next request instead of caching the failure
  return dbPromise;
}
