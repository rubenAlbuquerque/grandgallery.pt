/**
 * TURNED OFF FOR NOW: the Google Sheet is only copied when the admin clicks "Sincronizar Google Sheets".
 * To turn the hourly copy back on, set ENABLED = true and uncomment the schedule at the bottom
 * (and SHEETS_AUTO_SYNC in src/lib/sheets.ts for the real-time copy).
 *
 * Hourly safety net for the Google Sheets copy: rewrites the whole sheet from the database,
 * fixing any real-time upsert that failed (Google down, timeout, deploy in between…).
 *
 * Bundled by Netlify (esbuild), not by Astro/Vite, so it cannot use `astro:env` or the `@/`
 * alias — it reads process.env directly and imports only plain modules.
 */
import { neonDb, netlifyDb } from '../../src/lib/db/connect';
import { waitlistEntries } from '../../src/lib/db/schema';
import { buildRows, postToSheets } from '../../src/lib/sheets-core';

const ENABLED = false;

export default async function handler(): Promise<Response> {
  if (!ENABLED) return new Response('disabled');
  const url = process.env.SHEETS_WEBHOOK_URL;
  const secret = process.env.SHEETS_SECRET;
  if (!url || !secret) {
    console.warn('[sheets-sync] skipped: SHEETS_WEBHOOK_URL or SHEETS_SECRET not set');
    return new Response('skipped');
  }
  try {
    const dbUrl = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
    const db = dbUrl ? await neonDb(dbUrl) : await netlifyDb();
    if (!db) {
      console.warn('[sheets-sync] skipped: no database (Netlify Database not enabled, DATABASE_URL not set)');
      return new Response('skipped');
    }
    const rows = buildRows(await db.select().from(waitlistEntries));
    await postToSheets(url, secret, { action: 'replaceAll', rows }, 25_000); // scheduled functions get 30 s
    console.info(`[sheets-sync] ${rows.length} rows`);
    return new Response('ok');
  } catch (err) {
    console.error('[sheets-sync] failed', err);
    return new Response('error', { status: 500 });
  }
}

// export const config = { schedule: '@hourly' };
