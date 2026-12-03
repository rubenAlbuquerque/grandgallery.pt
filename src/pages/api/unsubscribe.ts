import type { APIContext, APIRoute } from 'astro';
import { readUnsubscribeToken, unsubscribe, getEntry } from '@/lib/waitlist';
import { inBackground, syncEntries } from '@/lib/sheets';
import { path, asLocale } from '@/i18n';

export const prerender = false;

// GET: link in the email footer. POST: RFC 8058 one-click from the mail client.
async function handle(ctx: APIContext, t: string | null) {
  const id = readUnsubscribeToken(t);
  if (!id) return null;
  const entry = await getEntry(id);
  if (entry) {
    await unsubscribe(id);
    await inBackground(ctx, 'unsubscribe', () => syncEntries([id]));
  }
  return entry;
}

export const GET: APIRoute = async (ctx) => {
  const entry = await handle(ctx, ctx.url.searchParams.get('t'));
  return ctx.redirect(path(asLocale(entry?.locale), '/unsubscribed'), 303);
};

export const POST: APIRoute = async (ctx) => {
  await handle(ctx, ctx.url.searchParams.get('t'));
  return new Response(null, { status: 204 });
};
