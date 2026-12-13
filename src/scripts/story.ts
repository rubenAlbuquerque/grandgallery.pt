/**
 * Instagram Story image (1080×1920), drawn in the browser with <canvas> and downloaded as a PNG.
 * Drawing it here costs the server nothing (the Cloudflare free plan allows 10 ms of CPU per request).
 * Layout: src/lib/story-layout.ts. Fonts and background: public/fonts, public/media/story-bg.jpg.
 */
import { STORY_H, STORY_W, storyLayout, type StoryLine, type StoryText } from '@/lib/story-layout';

const SERIF = 'GG Story Serif';
const SANS = 'GG Story Sans';

let assets: Promise<HTMLImageElement> | undefined;
function loadAssets(): Promise<HTMLImageElement> {
  assets ??= (async () => {
    const fonts = [new FontFace(SERIF, 'url(/fonts/gloock-400.woff)'), new FontFace(SANS, 'url(/fonts/inter-500.woff)', { weight: '500' })];
    const img = new Image();
    img.src = '/media/story-bg.jpg';
    await Promise.all([...fonts.map((f) => f.load().then((ff) => document.fonts.add(ff))), img.decode()]);
    return img;
  })();
  assets.catch(() => (assets = undefined));
  return assets;
}

const fontOf = (l: StoryLine) => `${l.font === 'serif' ? '400' : '500'} ${l.size}px "${l.font === 'serif' ? SERIF : SANS}"`;

/** Width of a text with letter spacing (drawn character by character: canvas letterSpacing isn't everywhere yet). */
function measure(ctx: CanvasRenderingContext2D, text: string, spacing: number) {
  if (!spacing) return ctx.measureText(text).width;
  return [...text].reduce((w, c) => w + ctx.measureText(c).width, 0) + spacing * ([...text].length - 1);
}

function drawLine(ctx: CanvasRenderingContext2D, l: StoryLine) {
  ctx.font = fontOf(l);
  ctx.textBaseline = 'middle';
  const w = measure(ctx, l.text, l.spacing);
  if (l.pill) {
    const pw = w + l.pill.padX * 2;
    const ph = Math.round(l.size * 1.2) + l.pill.padY * 2;
    const x = (STORY_W - pw) / 2;
    const y = l.y - ph / 2;
    const r = ph / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + pw, y, x + pw, y + ph, r);
    ctx.arcTo(x + pw, y + ph, x, y + ph, r);
    ctx.arcTo(x, y + ph, x, y, r);
    ctx.arcTo(x, y, x + pw, y, r);
    ctx.closePath();
    ctx.fillStyle = l.pill.bg;
    ctx.fill();
  }
  ctx.fillStyle = l.color;
  let x = (STORY_W - w) / 2;
  if (!l.spacing) {
    ctx.textAlign = 'left';
    ctx.fillText(l.text, x, l.y);
    return;
  }
  for (const c of l.text) {
    ctx.fillText(c, x, l.y);
    x += ctx.measureText(c).width + l.spacing;
  }
}

/** Draws the image and returns it as a PNG. */
export async function renderStory(text: StoryText, position: number | null): Promise<Blob> {
  const bg = await loadAssets();
  const canvas = Object.assign(document.createElement('canvas'), { width: STORY_W, height: STORY_H });
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0B0907';
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  // Background photo, "object-fit: cover".
  const scale = Math.max(STORY_W / bg.naturalWidth, STORY_H / bg.naturalHeight);
  const bw = bg.naturalWidth * scale;
  const bh = bg.naturalHeight * scale;
  ctx.drawImage(bg, (STORY_W - bw) / 2, (STORY_H - bh) / 2, bw, bh);
  const g = ctx.createLinearGradient(0, 0, 0, STORY_H);
  g.addColorStop(0, 'rgba(11,9,7,0.85)');
  g.addColorStop(0.3, 'rgba(11,9,7,0.15)');
  g.addColorStop(0.55, 'rgba(11,9,7,0.35)');
  g.addColorStop(1, 'rgba(11,9,7,0.95)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  for (const l of storyLayout(text, position)) drawLine(ctx, l);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas.toBlob failed'))), 'image/png'));
}

/** Button [data-story]: asks for the current position, draws the image and downloads it. */
export function bindStoryButton(button: HTMLButtonElement) {
  button.addEventListener('click', async () => {
    if (button.dataset.busy) return;
    button.dataset.busy = '1';
    button.setAttribute('aria-busy', 'true');
    try {
      const text = JSON.parse(button.dataset.story!) as StoryText;
      const res = await fetch('/api/me/position', { credentials: 'same-origin' });
      const position = res.ok ? ((await res.json()) as { position: number | null }).position : null;
      const blob = await renderStory(text, position);
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: button.dataset.filename || 'grand-gallery-story.png' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      console.error('[story]', err);
    } finally {
      delete button.dataset.busy;
      button.removeAttribute('aria-busy');
    }
  });
}
