/**
 * The Worker's entry point (wrangler.jsonc → main): Astro answers every request (fetch), and the cron trigger
 * (wrangler.jsonc → triggers.crons) runs the hourly Google Sheets rewrite. That copy is OFF for now
 * (SHEETS_AUTO_SYNC = false in src/lib/sheets.ts): the cron wakes up and returns at once.
 */
import { handle } from '@astrojs/cloudflare/handler';
import { SHEETS_AUTO_SYNC, syncAll } from './lib/sheets';

export default {
  fetch: handle,
  async scheduled(_controller, _env, ctx) {
    if (!SHEETS_AUTO_SYNC) return;
    ctx.waitUntil(
      syncAll(25_000)
        .then((n) => console.info(`[sheets-sync] ${n} rows`))
        .catch((err) => console.error('[sheets-sync] failed', err)),
    );
  },
} satisfies ExportedHandler<Env>;
