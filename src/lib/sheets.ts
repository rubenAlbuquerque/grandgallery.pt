/**
 * Google Sheets sync — site side. The database stays the source of truth; the sheet is a copy.
 * Real-time: after confirm/unsubscribe the changed rows are upserted (in the background).
 * Safety net: netlify/functions/sheets-sync.mts rewrites the whole sheet every hour.
 * Without SHEETS_WEBHOOK_URL / SHEETS_SECRET everything here is a no-op (local dev).
 */
import type { APIContext } from 'astro';
import { SHEETS_WEBHOOK_URL, SHEETS_SECRET } from 'astro:env/server';
import { and, count, eq, inArray } from 'drizzle-orm';
import { getDb } from './db/client';
import { waitlistEntries } from './db/schema';
import { buildRows, isSynced, postToSheets, toSheetRow } from './sheets-core';

export const sheetsEnabled = () => !!(SHEETS_WEBHOOK_URL && SHEETS_SECRET);

let warned = false;
function enabledOrWarn(): boolean {
  if (sheetsEnabled()) return true;
  // Warn when half-configured (any env), or when off in production.
  if (!warned && (import.meta.env.PROD || !!SHEETS_WEBHOOK_URL !== !!SHEETS_SECRET)) {
    warned = true;
    console.warn('[sheets] SHEETS_WEBHOOK_URL / SHEETS_SECRET not set — Google Sheets sync is off');
  }
  return false;
}

/** Upserts these entries (and their referrers, whose friend count may have changed). */
export async function syncEntries(ids: string[], timeoutMs = 8000): Promise<void> {
  if (!enabledOrWarn() || !ids.length) return;
  const db = await getDb();
  const first = await db.select().from(waitlistEntries).where(inArray(waitlistEntries.id, ids));
  const referrerIds = first.map((e) => e.referredBy).filter((x): x is string => !!x && !ids.includes(x));
  const entries = referrerIds.length ? [...first, ...(await db.select().from(waitlistEntries).where(inArray(waitlistEntries.id, referrerIds)))] : first;

  const rows: string[][] = [];
  for (const e of entries.filter(isSynced)) {
    const n = await db
      .select({ n: count() })
      .from(waitlistEntries)
      .where(and(eq(waitlistEntries.referredBy, e.id), eq(waitlistEntries.status, 'confirmed'), eq(waitlistEntries.flagged, false)));
    rows.push(toSheetRow(e, Number(n[0]?.n ?? 0)));
  }
  if (rows.length) await postToSheets(SHEETS_WEBHOOK_URL!, SHEETS_SECRET!, { action: 'upsert', rows }, timeoutMs);
}

/** Rewrites the whole sheet from the database. Returns the number of rows written. */
export async function syncAll(timeoutMs = 9000): Promise<number> {
  if (!enabledOrWarn()) return 0;
  const db = await getDb();
  const rows = buildRows(await db.select().from(waitlistEntries));
  await postToSheets(SHEETS_WEBHOOK_URL!, SHEETS_SECRET!, { action: 'replaceAll', rows }, timeoutMs);
  return rows.length;
}

type NetlifyLocals = { netlify?: { context?: { waitUntil?: (p: Promise<unknown>) => void } } };

/**
 * Runs a sync without making the visitor wait. On Netlify the function stays alive until it
 * finishes (context.waitUntil); elsewhere (astro dev) it is simply awaited. Never throws.
 */
export async function inBackground(ctx: APIContext, label: string, task: () => Promise<unknown>): Promise<void> {
  if (!enabledOrWarn()) return;
  await afterResponse(ctx, `[sheets] ${label}`, task);
}

/** Same as inBackground, but runs whether or not Sheets is configured (e.g. to send an email). Never throws. */
export async function afterResponse(ctx: APIContext, label: string, task: () => Promise<unknown>): Promise<void> {
  const p = task().catch((err) => console.error(label, err));
  const nfContext = (ctx.locals as NetlifyLocals).netlify?.context;
  if (nfContext?.waitUntil) nfContext.waitUntil(p);
  else await p;
}
