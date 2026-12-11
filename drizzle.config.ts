import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/db/schema.ts',
  // Netlify applies the migrations in this folder on every deploy (Netlify Database).
  out: './netlify/database/migrations',
  // Netlify needs each new migration numbered above the last applied one (0001…0007 exist): timestamps.
  migrations: { prefix: 'timestamp' },
  dbCredentials: {
    // Only for `drizzle-kit studio` / `migrate` against a remote database (see README).
    url: process.env.DATABASE_URL ?? process.env.NETLIFY_DB_URL ?? process.env.NETLIFY_DATABASE_URL ?? '',
  },
});
