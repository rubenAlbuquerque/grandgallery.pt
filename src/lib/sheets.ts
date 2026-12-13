/**
 * Google Sheets sync — site side. The database stays the source of truth; the sheet is a copy.
 * For now the copy is MANUAL ONLY: the admin's "Sincronizar Google Sheets" button (src/pages/api/admin/sheets-sync.ts)
 * rewrites the whole sheet. Nothing is sent on signup/confirm/unsubscribe and the hourly job is off, so no
 * Worker time is spent on it. To turn the automatic copy back on: SHEETS_AUTO_SYNC = true here (this also turns
 * on the hourly rewrite: the cron in wrangler.jsonc, handled by src/worker.ts).
 * Without SHEETS_WEBHOOK_URL / SHEETS_SECRET everything here is a no-op (local dev).
 */
import type { APIContext } from 'astro';
import { SHEETS_WEBHOOK_URL, SHEETS_SECRET } from 'astro:env/server';
import { inArray } from 'drizzle-orm';
import { getDb } from './db/client';
import { waitlistEntries } from './db/schema';
import { buildRows, describeSheetsResult, isSynced, postToSheets, toSheetRow } from './sheets-core';

export const sheetsEnabled = () => !!(SHEETS_WEBHOOK_URL && SHEETS_SECRET);

/** Automatic copy after signup / confirm / unsubscribe / promoter decision. Off: the admin syncs by hand. */
export const SHEETS_AUTO_SYNC = false;

let warned = false;
function enabledOrWarn(): boolean {
  if (sheetsEnabled()) return true;
  // Said once per server start, in every environment: a silent "off" looks exactly like a silent success.
  if (!warned) {
    warned = true;
    const which = [!SHEETS_WEBHOOK_URL && 'SHEETS_WEBHOOK_URL', !SHEETS_SECRET && 'SHEETS_SECRET'].filter(Boolean).join(' and ');
    console.warn(`[sheets] ${which} not set — Google Sheets sync is off`);
  }
  return false;
}

/** Upserts these entries (one row each, every database column). */
export async function syncEntries(ids: string[], timeoutMs = 8000): Promise<void> {
  if (!SHEETS_AUTO_SYNC || !enabledOrWarn() || !ids.length) return;
  const db = await getDb();
  const entries = await db.select().from(waitlistEntries).where(inArray(waitlistEntries.id, ids));
  const rows = entries.filter(isSynced).map(toSheetRow);
  if (!rows.length) {
    console.info(`[sheets] upsert skipped: none of ${ids.length} entr${ids.length === 1 ? 'y' : 'ies'} has a synced status`);
    return;
  }
  const result = await postToSheets(SHEETS_WEBHOOK_URL!, SHEETS_SECRET!, { action: 'upsert', rows }, timeoutMs);
  console.info(`[sheets] upsert ok: ${rows.length} row${rows.length === 1 ? '' : 's'} ${describeSheetsResult(result)}`);
}

/** Rewrites the whole sheet from the database. Returns the number of rows written. */
export async function syncAll(timeoutMs = 9000): Promise<number> {
  if (!enabledOrWarn()) return 0;
  const db = await getDb();
  const rows = buildRows(await db.select().from(waitlistEntries));
  await postToSheets(SHEETS_WEBHOOK_URL!, SHEETS_SECRET!, { action: 'replaceAll', rows }, timeoutMs);
  return rows.length;
}

type CloudflareLocals = { cfContext?: { waitUntil?: (p: Promise<unknown>) => void } };

/**
 * Runs a sync without making the visitor wait: the Worker stays alive until it finishes
 * (Cloudflare's ctx.waitUntil, also in `astro dev`); without it, it is simply awaited. Never throws.
 * Time spent waiting for the network doesn't count towards the 10 ms CPU limit.
 */
export async function inBackground(ctx: APIContext, label: string, task: () => Promise<unknown>): Promise<void> {
  if (!SHEETS_AUTO_SYNC || !enabledOrWarn()) return;
  await afterResponse(ctx, `[sheets] ${label}`, task);
}

/** Same as inBackground, but runs whether or not Sheets is configured (e.g. to send an email). Never throws. */
export async function afterResponse(ctx: APIContext, label: string, task: () => Promise<unknown>): Promise<void> {
  const p = task().catch((err) => console.error(label, err));
  const cf = (ctx.locals as CloudflareLocals).cfContext;
  if (cf?.waitUntil) cf.waitUntil(p);
  else await p;
}
