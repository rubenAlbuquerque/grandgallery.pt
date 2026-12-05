import type { APIRoute } from 'astro';
import { json } from '@/lib/http';
import { isAdmin } from '@/lib/admin';
import { currentGuest, isPromoter } from '@/lib/waitlist';
import { leaderboard } from '@/lib/promoters';

export const prerender = false;

/** Live ranking for /promoters (polled every few seconds). Approved promoters and the admin only. */
export const GET: APIRoute = async (ctx) => {
  const guest = await currentGuest(ctx.cookies);
  const viewer = isPromoter(guest) ? guest : null;
  if (!viewer && !isAdmin(ctx)) return json({ error: 'forbidden' }, 403);
  const board = await leaderboard(20, viewer?.id);
  return json({ promoters: board.promoters, tickets: board.tickets, top: board.top, me: board.me });
};
