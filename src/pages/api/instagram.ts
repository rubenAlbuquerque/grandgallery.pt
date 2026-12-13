import type { APIRoute } from 'astro';
import { INSTAGRAM_TOKEN } from 'astro:env/server';
import { json } from '@/lib/http';

export const prerender = false;

/**
 * Latest Instagram posts for the Contact card.
 *
 * Off by default: without INSTAGRAM_TOKEN it answers 404 and the site shows the static screenshot.
 * To turn it on: convert the account to Business/Creator, create a Meta app with "Instagram API with
 * Instagram Login", generate a long-lived access token and set it as the INSTAGRAM_TOKEN secret in Cloudflare
 * (never in the code). Long-lived tokens last 60 days and must be refreshed.
 *
 * The post list is fetched server-side and cached; the browser only loads the images from Instagram's CDN
 * (no Meta script, no cookies).
 */
type Post = { image: string; link: string };
let cache: { at: number; posts: Post[] } | null = null;
const TTL = 60 * 60 * 1000;

export const GET: APIRoute = async () => {
  if (!INSTAGRAM_TOKEN) return json({ enabled: false }, 404);
  if (cache && Date.now() - cache.at < TTL) return reply(cache.posts);
  try {
    const url = new URL('https://graph.instagram.com/me/media');
    url.searchParams.set('fields', 'media_type,media_url,thumbnail_url,permalink');
    url.searchParams.set('limit', '6');
    url.searchParams.set('access_token', INSTAGRAM_TOKEN);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`instagram ${res.status}`);
    const body = (await res.json()) as { data?: { media_type: string; media_url?: string; thumbnail_url?: string; permalink: string }[] };
    const posts = (body.data ?? [])
      .map((m) => ({ image: (m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url) ?? '', link: m.permalink }))
      .filter((p) => p.image);
    cache = { at: Date.now(), posts };
    return reply(posts);
  } catch (err) {
    console.error('[instagram] feed failed', err);
    return json({ enabled: true, posts: cache?.posts ?? [] }, cache ? 200 : 502);
  }
};

function reply(posts: Post[]) {
  const res = json({ enabled: true, posts });
  res.headers.set('cache-control', 'public, max-age=900, s-maxage=3600');
  return res;
}
