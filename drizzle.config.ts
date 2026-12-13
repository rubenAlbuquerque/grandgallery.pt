import { defineConfig } from 'drizzle-kit';

/**
 * Migrations for Cloudflare D1 (SQLite). After changing src/lib/db/schema.ts:
 *   npx drizzle-kit generate --name <what changed>   → a new file in ./migrations
 *   pnpm db:migrate:local                            → applies it to the local D1 (astro dev)
 *   pnpm db:migrate:remote                           → applies it to the production D1 (before deploying the code)
 * Wrangler records the applied files in the d1_migrations table, so each runs once.
 */
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/lib/db/schema.ts',
  out: './migrations',
});
