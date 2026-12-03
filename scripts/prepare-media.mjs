// Prepares source media into src/assets (Astro optimizes them at build time)
// and public/ (files that must be fetched at runtime, e.g. by the Story image function).
// Run: pnpm media
import sharp from 'sharp';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';

const LOGO = 'images/Grand Gallery (5).png'; // 2000x2000 collage
await mkdir('src/assets/brand', { recursive: true });
await mkdir('src/assets/chapters/assalto', { recursive: true });
await mkdir('public/fonts', { recursive: true });
await mkdir('public/media', { recursive: true });

// The 4 vertical columns of the collage, above the printed wordmark (y < ~600).
const cols = ['halloween', 'carnaval', 'pista', 'branca'];
for (let i = 0; i < 4; i++) {
  await sharp(LOGO)
    .extract({ left: i * 500, top: 0, width: 500, height: 600 })
    .webp({ quality: 88 })
    .toFile(`src/assets/brand/col-${cols[i]}.webp`);
}
// Lisbon skyline + river, below the "LISBOA" line.
await sharp(LOGO)
  .extract({ left: 0, top: 1390, width: 2000, height: 610 })
  .webp({ quality: 85 })
  .toFile('src/assets/brand/skyline.webp');
// Full collage for OG image (1200x630, centred crop).
await sharp(LOGO).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 85 }).toFile('public/og-default.jpg');
// iOS home-screen icon: Apple uses 180x180 (monogram is rendered as SVG; this is a fallback PNG).
await sharp(LOGO).resize(180, 180).png({ compressionLevel: 9 }).toFile('public/apple-touch-icon.png');
// Browser-tab favicon: the same logo, as a 96px PNG embedded in an SVG with rounded corners.
const fav = (await sharp(LOGO).resize(96, 96).png({ compressionLevel: 9, palette: true }).toBuffer()).toString('base64');
await writeFile(
  'public/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><clipPath id="r"><rect width="96" height="96" rx="18"/></clipPath><image width="96" height="96" clip-path="url(#r)" href="data:image/png;base64,${fav}"/></svg>\n`,
);

// Chapter: Assalto ao Carnaval (Pexels, see MEDIA_CREDITS.md). Re-encode = strips EXIF.
const src = 'images/assalto-carnaval';
for (const f of ['hero-harlequin-mask', 'party-mask-drink', 'gold-mask-editorial']) {
  await sharp(`${src}/${f}.jpg`).rotate().resize({ width: 2000, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(`src/assets/chapters/assalto/${f}.jpg`);
}
// Background for the 1080x1920 Instagram Story image (fetched at runtime by /api/story).
await sharp(`${src}/hero-harlequin-mask.jpg`).resize(1080, 1920, { fit: 'cover', position: 'top' }).modulate({ brightness: 0.55 }).jpeg({ quality: 78 }).toFile('public/media/story-bg.jpg');

// Fonts for Satori (needs woff/ttf, not woff2).
await copyFile('node_modules/@fontsource/gloock/files/gloock-latin-400-normal.woff', 'public/fonts/gloock-400.woff');
await copyFile('node_modules/@fontsource/inter/files/inter-latin-500-normal.woff', 'public/fonts/inter-500.woff');

console.log('media ready');
