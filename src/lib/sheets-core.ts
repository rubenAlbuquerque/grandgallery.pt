/**
 * Google Sheets sync — pure part, shared by the site (Astro) and the Netlify scheduled function.
 * No `astro:*` imports here: the scheduled function is bundled by Netlify, not by Vite.
 */
import { getTableColumns } from 'drizzle-orm';
import { waitlistEntries } from './db/schema';

export type SheetEntry = typeof waitlistEntries.$inferSelect;

/**
 * Statuses copied to the sheet: every signup, from the moment "Join the list" is clicked.
 * pending = email not confirmed yet; it becomes confirmed when the link is clicked.
 */
export const SYNCED_STATUSES = ['pending', 'confirmed', 'unsubscribed'] as const;
export const isSynced = (e: Pick<SheetEntry, 'status'>) => (SYNCED_STATUSES as readonly string[]).includes(e.status);

/**
 * The sheet mirrors the waitlist_entries table: one column per database column, with the database name
 * (snake_case), in the order of src/lib/db/schema.ts. The first column (id) is the key the Apps Script upserts on.
 * client_code is the code in the guest page URL (/cliente/<client_code>); ref_code is the one in the promoter URLs.
 */
const COLUMNS = Object.entries(getTableColumns(waitlistEntries)).map(([key, col]) => ({ key: key as keyof SheetEntry, name: col.name }));
export const SHEET_HEADER: readonly string[] = COLUMNS.map((c) => c.name);
// Changing the table changes the sheet: the header row is rewritten on the next sync, and the full rewrite
// (hourly, or "Sincronizar" in /admin/waitlist) realigns the existing rows.

const lisbon = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Lisbon',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** "2026-12-01 14:03" in Lisbon time, or '' */
export const fmtDate = (d: Date | string | null | undefined) => (d ? lisbon.format(new Date(d)).replace('T', ' ') : '');

/**
 * Plain-text cell. The Apps Script already formats the columns as text, so nothing runs in the
 * sheet itself; this also protects anyone who exports the sheet to CSV/Excel later. Values that
 * look like a formula (user-typed names, UTMs, referrers…) get an apostrophe. Phone numbers
 * ("+351 912…") and negative numbers are left alone.
 */
export function cell(v: unknown): string {
  const s = v == null ? '' : String(v);
  return /^[=@\t\r]|^[+-][^\d\s(]/.test(s) ? `'${s}` : s;
}

/** A database value as text: dates in Lisbon time, booleans as true/false, JSON as JSON, empty for null. */
function text(v: unknown): string {
  if (v == null) return '';
  if (v instanceof Date) return fmtDate(v);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** One sheet row: every column of the database row, in SHEET_HEADER order. */
export function toSheetRow(e: SheetEntry): string[] {
  return COLUMNS.map((c) => cell(text(e[c.key])));
}

/** Full sheet content (oldest first) from every entry in the database. */
export function buildRows(entries: SheetEntry[]): string[][] {
  return entries
    .filter(isSynced)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map(toSheetRow);
}

export type SheetsPayload = { action: 'upsert' | 'replaceAll'; rows: string[][] };

/**
 * Sends rows to the Apps Script web app. Throws on any failure (network, timeout, rejected).
 * Apps Script always answers 200 (after a redirect), so success is read from the JSON body.
 */
export type SheetsResult = {
  ok?: boolean;
  error?: string;
  rows?: number;
  /** Sent by Code.gs from the version that reports where it wrote; older deployments leave these out. */
  spreadsheet?: string;
  url?: string;
  sheet?: string;
  written?: { updatedRows?: number[]; appendedFrom?: number | null; replacedFrom?: number; lastRowBefore?: number };
};

/** One log line for a successful write: which file, tab and rows. */
export function describeSheetsResult(r: SheetsResult): string {
  if (!r.spreadsheet) return '(the Apps Script deployment is an old version: it does not say where it wrote — redeploy it, see scripts/google-sheets/README.md)';
  const w = r.written ?? {};
  const at = [
    w.updatedRows?.length ? `updated row ${w.updatedRows.join(', ')}` : '',
    w.appendedFrom ? `appended at row ${w.appendedFrom}` : '',
    w.replacedFrom ? `rewrote from row ${w.replacedFrom}` : '',
  ].filter(Boolean).join(', ');
  return `→ "${r.spreadsheet}" › tab "${r.sheet}", ${at || 'nothing written'} (last row before: ${w.lastRowBefore ?? '?'}) ${r.url ?? ''}`;
}

export async function postToSheets(url: string, secret: string, payload: SheetsPayload, timeoutMs: number): Promise<SheetsResult> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' }, // Apps Script reads e.postData.contents
    body: JSON.stringify({ secret, header: SHEET_HEADER, ...payload }),
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let body: SheetsResult | undefined;
  try {
    body = JSON.parse(text);
  } catch {
    // An HTML page here usually means a wrong URL or a deployment not shared with "Anyone".
  }
  if (!res.ok || !body?.ok) throw new Error(`Sheets ${payload.action} failed: HTTP ${res.status} ${body?.error ?? text.slice(0, 120)}`);
  return body;
}
