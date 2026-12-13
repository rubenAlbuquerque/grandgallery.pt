import type { APIRoute } from 'astro';
import { json } from '@/lib/http';
import { isAdmin } from '@/lib/admin';
import { currentGuest, isPromoter } from '@/lib/waitlist';
import { leaderboard } from '@/lib/promoters';

export const prerender = false;

/** Live ranking for /promoters (polled every 15 s): every promoter. Promoters and the admin only. */
export const GET: APIRoute = async (ctx) => {
  const guest = await currentGuest(ctx.cookies);
  const viewer = isPromoter(guest) ? guest : null;
  if (!viewer && !isAdmin(ctx)) return json({ error: 'forbidden' }, 403);
  const board = await leaderboard(500, viewer?.id);
  return json({ promoters: board.promoters, tickets: board.tickets, friends: board.friends, top: board.top, me: board.me });
};
