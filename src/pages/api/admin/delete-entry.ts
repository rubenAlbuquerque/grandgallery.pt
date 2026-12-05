import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, audit, adminPath } from '@/lib/admin';
import { sameOrigin } from '@/lib/http';
import { deleteEntry } from '@/lib/waitlist';
import { inBackground, syncAll } from '@/lib/sheets';

export const prerender = false;

const Body = z.object({
  id: z.uuid(),
  /** The list's filters and page (query string), to land back where the admin was. */
  back: z.string().max(500).catch(''),
});

/** "Eliminar" button on each row of /admin/waitlist. */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return new Response('forbidden', { status: 403 });
  if (!isAdmin(ctx)) return new Response('Unauthorized', { status: 401 });
  const parsed = Body.safeParse(Object.fromEntries(await ctx.request.formData()));
  if (!parsed.success) return ctx.redirect(adminPath(ctx, '/admin/waitlist?deleted=invalid'), 303);
  const { id } = parsed.data;
  // Only the query string is kept, rebuilt so nothing else can be injected into the redirect.
  const back = new URLSearchParams(parsed.data.back.replace(/^\?/, ''));
  back.delete('deleted');

  let ok = false;
  try {
    ok = await deleteEntry(id);
  } catch (err) {
    console.error('[admin] delete entry', err);
    back.set('deleted', 'error');
    return ctx.redirect(adminPath(ctx, `/admin/waitlist?${back}`), 303);
  }
  if (ok) {
    await audit('delete_entry', id); // the id only: the person's data is gone
    // The Apps Script only upserts rows, so the sheet is rewritten in full to drop this one.
    await inBackground(ctx, 'delete entry', () => syncAll());
  }
  back.set('deleted', ok ? 'ok' : 'not_found');
  return ctx.redirect(adminPath(ctx, `/admin/waitlist?${back}`), 303);
};
