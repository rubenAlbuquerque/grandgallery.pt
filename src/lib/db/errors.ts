// Pure helper (no Cloudflare or Astro imports) so it can be unit-tested.

/**
 * True when `err` is a unique-constraint violation on `table.column` (SQLite/D1 says
 * "UNIQUE constraint failed: waitlist_entries.email"; Drizzle wraps it, so the causes are searched too).
 */
export function isUniqueViolation(err: unknown, column: string): boolean {
  for (let e: unknown = err, i = 0; e && i < 5; e = (e as { cause?: unknown }).cause, i++) {
    const msg = String((e as Error)?.message ?? e);
    if (/UNIQUE constraint failed/i.test(msg) && msg.includes(column)) return true;
  }
  return false;
}
