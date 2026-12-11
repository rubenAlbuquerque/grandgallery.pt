import { DATABASE_URL, NETLIFY_DATABASE_URL } from 'astro:env/server';
import * as schema from './schema';
import { neonDb, netlifyDb, type DB } from './connect';

export type { DB };

/** Migrations: Netlify applies this folder on every deploy; PGlite applies it when the dev server starts. */
export const MIGRATIONS_FOLDER = './netlify/database/migrations';

let dbPromise: Promise<DB> | undefined;

/**
 * 1. DATABASE_URL (or the legacy NETLIFY_DATABASE_URL), if set: that Postgres (Neon over HTTP).
 * 2. Production on Netlify: Netlify Database (NETLIFY_DB_URL, set by Netlify).
 * 3. Local dev: embedded Postgres (PGlite) persisted in ./.data, migrated automatically.
 */
export function getDb(): Promise<DB> {
  dbPromise ??= (async () => {
    const url = DATABASE_URL || NETLIFY_DATABASE_URL;
    if (url) return neonDb(url);
    if (import.meta.env.PROD) {
      const db = await netlifyDb();
      if (db) return db;
      throw new Error('No database: Netlify Database (NETLIFY_DB_URL) is not enabled and DATABASE_URL is not set');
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
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }); // runs when the server starts: restart `pnpm dev` after a new migration
    console.info(`[db] using local PGlite at ${dir}`);
    return db as unknown as DB;
  })();
  dbPromise.catch(() => (dbPromise = undefined)); // retry on next request instead of caching the failure
  return dbPromise;
}
