/**
 * Google Sheets sync — pure part, shared by the site (Astro) and the Netlify scheduled function.
 * No `astro:*` imports here: the scheduled function is bundled by Netlify, not by Vite.
 */
import type { waitlistEntries } from './db/schema';
import { instagramUrl } from './instagram';

export type SheetEntry = typeof waitlistEntries.$inferSelect;

/**
 * Statuses copied to the sheet: every signup, from the moment "Join the list" is clicked.
 * Pending = email not confirmed yet ("Email confirmado" = Não); it flips to Sim on confirmation.
 */
export const SYNCED_STATUSES = ['pending', 'confirmed', 'unsubscribed'] as const;
export const isSynced = (e: Pick<SheetEntry, 'status'>) => (SYNCED_STATUSES as readonly string[]).includes(e.status);

/** Column order of the sheet. The first column (id) is the key the Apps Script upserts on. */
export const SHEET_HEADER = [
  'id',
  'Data de inscrição',
  'Data de confirmação',
  'Estado',
  'Nome',
  'Email',
  'Email confirmado',
  'Telefone',
  'Instagram',
  'Idioma',
  'Consentimento marketing',
  'Quer ser promotor',
  'Pedido de promotor',
  'Amigos confirmados',
  'Código de referral',
  'Capítulo',
  'UTM source',
  'UTM medium',
  'UTM campaign',
  'UTM content',
  'Referrer',
] as const;
// Changing these columns: the header row is rewritten on the next sync, and the full rewrite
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

const yesNo = (b: boolean) => (b ? 'Sim' : 'Não');

export function toSheetRow(e: SheetEntry, confirmedFriends: number): string[] {
  return [
    e.id,
    fmtDate(e.createdAt),
    fmtDate(e.confirmedAt),
    e.status,
    e.name,
    e.emailRaw,
    yesNo(!!e.confirmedAt), // stays Sim after an unsubscribe: the email was verified
    e.phone,
    e.instagram ? instagramUrl(e.instagram) : '', // a link, not "@x": a leading @ would get the anti-formula apostrophe
    e.locale,
    yesNo(e.marketingOptIn),
    yesNo(e.wantsPromoter),
    !e.wantsPromoter ? '' : e.promoterStatus === 'approved' ? 'Aprovado' : e.promoterStatus === 'rejected' ? 'Rejeitado' : 'Pendente',
    String(confirmedFriends),
    e.refCode,
    e.favoriteChapter,
    e.utmSource,
    e.utmMedium,
    e.utmCampaign,
    e.utmContent,
    e.referrer,
  ].map(cell);
}

/** Confirmed, unflagged friends per referrer — same rule as the waitlist ranking. */
export function countRefs(entries: Pick<SheetEntry, 'referredBy' | 'status' | 'flagged'>[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of entries) {
    if (e.referredBy && e.status === 'confirmed' && !e.flagged) m.set(e.referredBy, (m.get(e.referredBy) ?? 0) + 1);
  }
  return m;
}

/** Full sheet content (oldest first) from every entry in the database. */
export function buildRows(entries: SheetEntry[]): string[][] {
  const refs = countRefs(entries);
  return entries
    .filter(isSynced)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((e) => toSheetRow(e, refs.get(e.id) ?? 0));
}

export type SheetsPayload = { action: 'upsert' | 'replaceAll'; rows: string[][] };

/**
 * Sends rows to the Apps Script web app. Throws on any failure (network, timeout, rejected).
 * Apps Script always answers 200 (after a redirect), so success is read from the JSON body.
 */
export async function postToSheets(url: string, secret: string, payload: SheetsPayload, timeoutMs: number): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' }, // Apps Script reads e.postData.contents
    body: JSON.stringify({ secret, header: SHEET_HEADER, ...payload }),
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let body: { ok?: boolean; error?: string } | undefined;
  try {
    body = JSON.parse(text);
  } catch {
    // An HTML page here usually means a wrong URL or a deployment not shared with "Anyone".
  }
  if (!res.ok || !body?.ok) throw new Error(`Sheets ${payload.action} failed: HTTP ${res.status} ${body?.error ?? text.slice(0, 120)}`);
}
