// Visual smoke check: screenshots every scene on desktop + mobile and reports console errors.
// Usage: BASE=http://localhost:4321 OUT=./.screens node scripts/screens.mjs
import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.BASE ?? 'http://localhost:4321';
const OUT = process.env.OUT ?? './.screens';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function run(name, contextOpts, fn) {
  const ctx = await browser.newContext({ ...contextOpts, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${name}] ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
  await fn(page);
  await ctx.close();
}

const scenes = ['home', 'about', 'experience', 'chapters', 'faq', 'contact'];

for (const [label, opts] of [
  ['desktop', { viewport: { width: 1440, height: 900 } }],
  ['mobile', devices['Galaxy Z Flip 7']],
]) {
  await run(label, opts, async (page) => {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    for (const id of scenes) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'start' }), id);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${label}-${id}.png` });
    }
    // Chapter switcher changes the page accent
    await page.evaluate(() => document.getElementById('chapters').scrollIntoView());
    await page.locator('[data-chapter="halloween"]').click();
    await page.waitForTimeout(1200);
    const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
    console.log(`${label}: accent after switching to Halloween = ${accent}`);
    await page.screenshot({ path: `${OUT}/${label}-chapters-halloween.png` });
    // The private list lives on its own page
    await page.goto(`${BASE}/waitlist?chapter=assalto-ao-carnaval`, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${label}-waitlist.png`, fullPage: true });
    await page.locator('input[name="wantsPromoter"]').check();
    await page.waitForTimeout(200);
    await page.locator('#join').screenshot({ path: `${OUT}/${label}-waitlist-promoter.png` });
  });
}

// Motion on: nav click plays the curtain and lands on the scene
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[motion] ${e.message}`));
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/motion-hero.png` });
  await page.locator('nav a.nav-link[data-scene-link="faq"]').click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${OUT}/motion-curtain.png` });
  await page.waitForTimeout(1500);
  const top = await page.evaluate(() => Math.round(document.getElementById('faq').getBoundingClientRect().top));
  console.log(`motion: #faq top after nav click = ${top}px, url = ${page.url()}`);
  await page.screenshot({ path: `${OUT}/motion-faq.png` });
  await ctx.close();
}

await browser.close();
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no console errors');
