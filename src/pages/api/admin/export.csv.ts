import type { APIRoute } from 'astro';
import { desc } from 'drizzle-orm';
import { isAdmin, audit } from '@/lib/admin';
import { getDb } from '@/lib/db/client';
import { waitlistEntries } from '@/lib/db/schema';
import { allPositions } from '@/lib/waitlist';

export const prerender = false;

// Prefix cells that a spreadsheet would treat as formulas.
const cell = (v: unknown) => {
  let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const GET: APIRoute = async (ctx) => {
  if (!isAdmin(ctx)) return new Response('Unauthorized', { status: 401 });
  const db = await getDb();
  const [entries, positions] = await Promise.all([db.select().from(waitlistEntries).orderBy(desc(waitlistEntries.createdAt)), allPositions()]);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const header = ['position', 'name', 'email', 'phone', 'instagram', 'status', 'wants_promoter', 'favorite_chapter', 'locale', 'ref_code', 'referred_by_code', 'confirmed_friends', 'flagged', 'marketing_opt_in', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'created_at', 'confirmed_at'];
  const lines = entries.map((e) => {
    const p = positions.get(e.id);
    return [p?.position ?? '', e.name, e.emailRaw, e.phone, e.instagram, e.status, e.wantsPromoter, e.favoriteChapter, e.locale, e.refCode, e.referredBy ? byId.get(e.referredBy)?.refCode : '', p?.refs ?? 0, e.flagged, e.marketingOptIn, e.utmSource, e.utmMedium, e.utmCampaign, e.utmContent, e.createdAt, e.confirmedAt].map(cell).join(',');
  });
  await audit('export_csv', `${entries.length} rows`);
  const date = new Date().toISOString().slice(0, 10);
  return new Response('﻿' + [header.join(','), ...lines].join('\r\n'), {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="waitlist-${date}.csv"`, 'cache-control': 'no-store' },
  });
};
