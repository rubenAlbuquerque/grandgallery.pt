/**
 * Hourly safety net for the Google Sheets copy: rewrites the whole sheet from the database,
 * fixing any real-time upsert that failed (Google down, timeout, deploy in between…).
 *
 * Bundled by Netlify (esbuild), not by Astro/Vite, so it cannot use `astro:env` or the `@/`
 * alias — it reads process.env directly and imports only plain modules.
 */
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { waitlistEntries } from '../../src/lib/db/schema';
import { buildRows, postToSheets } from '../../src/lib/sheets-core';

export default async function handler(): Promise<Response> {
  const url = process.env.SHEETS_WEBHOOK_URL;
  const secret = process.env.SHEETS_SECRET;
  const dbUrl = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
  if (!url || !secret || !dbUrl) {
    console.warn('[sheets-sync] skipped: SHEETS_WEBHOOK_URL, SHEETS_SECRET or DATABASE_URL not set');
    return new Response('skipped');
  }
  try {
    const db = drizzle(neon(dbUrl));
    const rows = buildRows(await db.select().from(waitlistEntries));
    await postToSheets(url, secret, { action: 'replaceAll', rows }, 25_000); // scheduled functions get 30 s
    console.info(`[sheets-sync] ${rows.length} rows`);
    return new Response('ok');
  } catch (err) {
    console.error('[sheets-sync] failed', err);
    return new Response('error', { status: 500 });
  }
}

export const config = { schedule: '@hourly' };
