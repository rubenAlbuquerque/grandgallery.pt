import type { APIRoute } from 'astro';
import { promoterPhoto } from '@/lib/promoters';

export const prerender = false;

/**
 * Photo of a promoter for the ranking (/api/avatar/<ref code>). There is no way to read someone's Gmail or
 * Instagram photo from an email address alone, so this asks Gravatar (the photo many people attach to their email,
 * also used by WordPress, GitHub and others) and passes it on. No photo → 404, and the page shows the initials.
 * Cached for a day by the browser and by Netlify's CDN, so the function runs about once a day per promoter.
 */
export const GET: APIRoute = async (ctx) => {
  const ref = (ctx.params.ref ?? '').toLowerCase();
  const img = /^[a-z0-9]{4,16}$/.test(ref) ? await promoterPhoto(ref).catch(() => null) : null;
  const cache = {
    'cache-control': 'public, max-age=86400',
    'netlify-cdn-cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800',
  };
  if (!img) return new Response(null, { status: 404, headers: cache });
  return new Response(img.body, { headers: { ...cache, 'content-type': img.type } });
};
