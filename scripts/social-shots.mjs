// Screenshots of the public social profiles (logged out, phone viewport) for the Contact cards.
// Usage: node scripts/social-shots.mjs [outDir]   (default: src/assets/social)
// Declines optional cookies and closes login pop-ups first. Review every image before publishing:
// a login wall or cookie banner must not end up on the site.
import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const out = process.argv[2] ?? 'src/assets/social';
await mkdir(out, { recursive: true });
const profiles = [
  ['instagram', 'https://www.instagram.com/grand.gallery.pt/'],
  ['tiktok', 'https://www.tiktok.com/@grand.gallery.pt'],
];

// Buttons that dismiss cookie banners / login prompts (PT and EN).
const dismiss = [/recusar cookies opcionais/i, /decline optional cookies/i, /^recusar/i, /^decline/i, /rejeitar/i, /reject/i, /agora não/i, /not now/i, /^fechar$/i, /^close$/i, /continuar como convidado/i, /continue as guest/i];

async function clean(page) {
  for (let round = 0; round < 3; round++) {
    for (const re of dismiss) {
      const btn = page.getByRole('button', { name: re }).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(800);
      }
    }
    await page.keyboard.press('Escape').catch(() => {});
  }
}

const browser = await chromium.launch();
for (const [name, url] of profiles) {
  const ctx = await browser.newContext({ ...devices['Galaxy Z Flip 7'], locale: 'pt-PT' });
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000);
    await clean(page);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name, 'ok', (await page.title()).slice(0, 70));
  } catch (e) {
    console.log(name, 'failed', e.message.split('\n')[0]);
  }
  await ctx.close();
}
await browser.close();
