import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, audit, adminPath } from '@/lib/admin';
import { sameOrigin } from '@/lib/http';
import { decide } from '@/lib/promoters';
import { inBackground, syncEntries } from '@/lib/sheets';

export const prerender = false;

const Body = z.object({
  id: z.uuid(),
  decision: z.enum(['approved', 'rejected']),
  filter: z.enum(['pending', 'approved', 'rejected', 'all']).catch('pending'),
});

/** Approve / reject buttons in /admin/promoters. */
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return new Response('forbidden', { status: 403 });
  if (!isAdmin(ctx)) return new Response('Unauthorized', { status: 401 });
  const parsed = Body.safeParse(Object.fromEntries(await ctx.request.formData()));
  if (!parsed.success) return ctx.redirect(adminPath(ctx, '/admin/promoters?done=invalid'), 303);
  const { id, decision, filter } = parsed.data;

  let result;
  try {
    result = await decide(id, decision);
  } catch (err) {
    console.error('[promoters] decide', err);
    return ctx.redirect(adminPath(ctx, `/admin/promoters?filter=${filter}&done=error`), 303);
  }
  if (result !== 'not_found' && result !== 'not_confirmed') {
    await audit(`promoter_${decision}`, `${id} → ${result}`);
    await inBackground(ctx, 'promoter decision', () => syncEntries([id]));
  }
  return ctx.redirect(adminPath(ctx, `/admin/promoters?filter=${filter}&done=${result}`), 303);
};
