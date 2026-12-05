import type { APIRoute } from 'astro';
import { isAdmin, audit, adminPath } from '@/lib/admin';
import { sameOrigin } from '@/lib/http';
import { sheetsEnabled, syncAll } from '@/lib/sheets';

export const prerender = false;

/** "Sincronizar agora" button in /admin/waitlist: rewrites the whole Google Sheet. */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return new Response('forbidden', { status: 403 });
  if (!isAdmin(ctx)) return new Response('Unauthorized', { status: 401 });
  if (!sheetsEnabled()) return ctx.redirect(adminPath(ctx, '/admin/waitlist?sheets=off'), 303);
  try {
    const n = await syncAll();
    await audit('sheets_sync', `${n} rows`);
    return ctx.redirect(adminPath(ctx, `/admin/waitlist?sheets=ok&n=${n}`), 303);
  } catch (err) {
    console.error('[sheets] manual sync', err);
    return ctx.redirect(adminPath(ctx, '/admin/waitlist?sheets=error'), 303);
  }
};
