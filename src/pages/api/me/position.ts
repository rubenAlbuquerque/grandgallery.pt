import type { APIRoute } from 'astro';
import { getEntry, isPromoter, positionOf, readGuestCookie, GUEST_COOKIE } from '@/lib/waitlist';
import { json } from '@/lib/http';

export const prerender = false;

/**
 * The signed-in promoter's place on the list, for the Instagram Story image drawn in the browser
 * (src/scripts/story.ts). Asked only when the button is pressed, so the promoter page doesn't pay for it.
 */
export const GET: APIRoute = async (ctx) => {
  const id = readGuestCookie(ctx.cookies.get(GUEST_COOKIE)?.value)?.entryId;
  const entry = id ? await getEntry(id) : null;
  if (!isPromoter(entry)) return json({ error: 'not_found' }, 404);
  return json({ position: (await positionOf(entry.id))?.position ?? null });
};
