import type { APIRoute } from 'astro';
import { promoterPhoto } from '@/lib/promoters';
import { edgeCached } from '@/lib/http';

export const prerender = false;

/**
 * Photo of a promoter for the ranking (/api/avatar/<ref code>). There is no way to read someone's Gmail or
 * Instagram photo from an email address alone, so this asks Gravatar (the photo many people attach to their email,
 * also used by WordPress, GitHub and others) and passes it on. No photo → 404, and the page shows the initials.
 * Cached for a day by the browser and by Cloudflare's cache, so the code runs about once a day per promoter.
 */
export const GET: APIRoute = (ctx) =>
  edgeCached(ctx, 86400, 'public, max-age=86400', async () => {
    const ref = (ctx.params.ref ?? '').toLowerCase();
    const img = /^[a-z0-9]{4,16}$/.test(ref) ? await promoterPhoto(ref).catch(() => null) : null;
    if (!img) return new Response(null, { status: 404 });
    return new Response(img.body, { headers: { 'content-type': img.type } });
  });
