import type { APIRoute } from 'astro';
import { getEntry, isPromoter, positionOf, readGuestCookie, GUEST_COOKIE } from '@/lib/waitlist';
import { chapterName, nextChapter, site } from '@/config/site';
import { asLocale } from '@/i18n';

export const prerender = false;

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } });

let assets: Promise<{ serif: ArrayBuffer; sans: ArrayBuffer; bg: string }> | undefined;
function loadAssets(origin: string) {
  assets ??= (async () => {
    const get = (p: string) => fetch(new URL(p, origin)).then((r) => {
      if (!r.ok) throw new Error(`asset ${p}: ${r.status}`);
      return r.arrayBuffer();
    });
    const [serif, sans, bg] = await Promise.all([get('/fonts/gloock-400.woff'), get('/fonts/inter-500.woff'), get('/media/story-bg.jpg')]);
    return { serif, sans, bg: `data:image/jpeg;base64,${Buffer.from(bg).toString('base64')}` };
  })();
  assets.catch(() => (assets = undefined));
  return assets;
}

/** 1080×1920 Instagram Story with the promoter's position and link. Approved promoters only (session). */
export const GET: APIRoute = async (ctx) => {
  const id = readGuestCookie(ctx.cookies.get(GUEST_COOKIE)?.value)?.entryId;
  const entry = id ? await getEntry(id) : null;
  if (!isPromoter(entry)) return new Response('Not found', { status: 404 });
  const pos = (await positionOf(entry.id))?.position;
  const pt = asLocale(entry.locale) === 'pt';

  const [{ default: satori }, { Resvg }] = await Promise.all([import('satori'), import('@resvg/resvg-js')]);
  const { serif, sans, bg } = await loadAssets(ctx.url.origin);
  const accent = nextChapter.accent;

  // Chapter name on two lines: everything but the last word, then the last word.
  const chapterTitle = chapterName(nextChapter, pt ? 'pt' : 'en');
  const words = chapterTitle.split(' ');
  const nameLines = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)!] : [chapterTitle];
  const col = { display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' };

  const tree = h('div', { width: 1080, height: 1920, display: 'flex', position: 'relative', backgroundColor: '#0B0907', color: '#F6E1B8', fontFamily: 'Inter' }, [
    { type: 'img', props: { src: bg, width: 1080, height: 1920, style: { position: 'absolute', top: 0, left: 0, width: 1080, height: 1920, objectFit: 'cover' } } },
    h('div', { position: 'absolute', top: 0, left: 0, width: 1080, height: 1920, backgroundImage: 'linear-gradient(180deg, rgba(11,9,7,0.85) 0%, rgba(11,9,7,0.15) 30%, rgba(11,9,7,0.35) 55%, rgba(11,9,7,0.95) 100%)' }),
    // Satori sizes are content-box: subtract the padding (top 150 + bottom 220, sides 80).
    h('div', { position: 'absolute', top: 0, left: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 1080 - 160, height: 1920 - 370, margin: '150px 80px 220px' }, [
      h('div', col, [
        h('div', { fontFamily: 'Gloock', fontSize: 92, letterSpacing: 4, lineHeight: 1 }, 'GRAND'),
        h('div', { fontFamily: 'Gloock', fontSize: 92, letterSpacing: 4, lineHeight: 1 }, 'GALLERY'),
        h('div', { fontSize: 24, letterSpacing: 18, marginTop: 18, color: '#ffffff' }, 'LISBOA'),
      ]),
      h('div', col, [
        h('div', { fontSize: 28, letterSpacing: 10, textTransform: 'uppercase', color: '#ffffff', backgroundColor: accent, padding: '10px 24px', borderRadius: 999 }, pt ? 'Lista privada' : 'Private list'),
        h('div', { ...col, marginTop: 34 }, nameLines.map((l) => h('div', { fontFamily: 'Gloock', fontSize: 124, lineHeight: 1.02 }, l))),
        h('div', { fontSize: 34, marginTop: 26, color: '#E8DCC8' }, pt ? '30 · 01 · 2027 - Lisboa' : '30 · 01 · 2027 - Lisbon'),
      ]),
      h('div', col, [
        pos ? h('div', { display: 'flex', fontFamily: 'Gloock', fontSize: 200, lineHeight: 1 }, `#${pos}`) : h('div', {}, ''),
        h('div', { fontSize: 32, marginTop: 8, color: '#E8DCC8' }, pt ? 'na lista' : 'on the list'),
        h('div', { display: 'flex', marginTop: 56, padding: '24px 48px', borderRadius: 999, backgroundColor: '#F6E1B8', color: '#0B0907', fontSize: 36, letterSpacing: 1 }, `${site.domain}/w/${entry.refCode}`),
        h('div', { fontSize: 26, marginTop: 26, color: '#E8DCC8' }, pt ? 'A sala é o cenário. Tu és o espetáculo.' : 'The room is the set. You are the show.'),
      ]),
    ]),
  ]);

  const svg = await satori(tree as never, {
    width: 1080,
    height: 1920,
    fonts: [
      { name: 'Gloock', data: serif, weight: 400, style: 'normal' },
      { name: 'Inter', data: sans, weight: 500, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1080 } }).render().asPng();
  return new Response(new Uint8Array(png), {
    headers: {
      'content-type': 'image/png',
      'cache-control': 'private, no-store',
      'content-disposition': `inline; filename="grand-gallery-${entry.refCode}.png"`,
    },
  });
};
