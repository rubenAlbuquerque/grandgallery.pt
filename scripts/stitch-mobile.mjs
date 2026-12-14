/**
 * Mobile screenshots for Google Stitch (Galaxy Z Flip 7).
 * Usage: BASE=http://localhost:4321 OUT=./stitch-mobile node scripts/stitch-mobile.mjs
 */
import { chromium, devices } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const BASE = process.env.BASE ?? 'http://localhost:4321'
const OUT = process.env.OUT ?? './stitch-mobile'
const EMAIL = process.env.STITCH_EMAIL ?? 'ines99salgado@gmail.com'
const flip = devices['Galaxy Z Flip 7']

await mkdir(OUT, { recursive: true })

const browser = await chromium.launch()
const ctx = await browser.newContext({ ...flip, reducedMotion: 'reduce', locale: 'pt-PT' })
const page = await ctx.newPage()
const log = []

const shot = async (name, { fullPage = false } = {}) => {
  const path = join(OUT, `${name}.png`)
  await page.waitForTimeout(350)
  // Hide local-only chrome so Stitch gets the real product UI.
  await page.addStyleTag({
    content: `
      [aria-label="Dev role switch"],
      [data-lang-toast],
      [data-consent],
      #consent-banner { display: none !important; }
    `,
  }).catch(() => {})
  await page.screenshot({ path, fullPage })
  log.push({ name, url: page.url(), path })
  console.log(`✓ ${name}`)
}

const goto = async (path, wait = 'domcontentloaded') => {
  const res = await page.goto(`${BASE}${path}`, { waitUntil: wait, timeout: 45000 })
  await page.waitForTimeout(500)
  return res
}

const dismissOverlays = async () => {
  await page.evaluate(() => {
    document.querySelector('[data-lang-toast]')?.remove()
    document.querySelector('[data-consent]')?.remove()
    document.getElementById('consent-banner')?.remove()
  }).catch(() => {})
}

// ---------- Public (PT) ----------
await goto('/pt/')
await dismissOverlays()
await shot('01-home')

for (const [i, id] of ['about', 'experience', 'chapters', 'faq', 'contact'].entries()) {
  await page.locator(`#${id}`).scrollIntoViewIfNeeded()
  await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: 'start' }), id)
  await shot(`${String(i + 2).padStart(2, '0')}-home-${id}`)
}

await goto('/pt/waitlist?chapter=assalto-ao-carnaval', 'load')
await dismissOverlays()
await shot('07-waitlist', { fullPage: true })

await goto('/pt/login')
await dismissOverlays()
await shot('08-login')

await goto('/pt/promoters')
await dismissOverlays()
await shot('09-promoters', { fullPage: true })

await goto('/pt/privacy')
await dismissOverlays()
await shot('10-privacy', { fullPage: true })

await goto('/pt/terms')
await dismissOverlays()
await shot('11-terms', { fullPage: true })

await goto('/pt/unsubscribed')
await dismissOverlays()
await shot('12-unsubscribed')

await goto('/pt/pagina-que-nao-existe')
await dismissOverlays()
await shot('13-404')

// ---------- Guest / promoter / admin via local DEV role switch ----------
{
  const res = await goto(`/api/dev/role?as=client&email=${encodeURIComponent(EMAIL)}`, 'domcontentloaded')
  if (!page.url().includes('/cliente/')) {
    console.warn(`! client login failed → ${page.url()} (status ${res?.status()})`)
  } else {
    await dismissOverlays()
    await shot('14-client-ticket')

    const tabs = [
      ['15-client-wallet', 'wallet'],
      ['16-client-livecam', 'livecam'],
      ['17-client-jukebox', 'jukebox'],
      ['18-client-feedback', 'feedback'],
    ]
    for (const [name, key] of tabs) {
      const tab = page.locator(`[role="tab"][data-tab="${key}"]`)
      if (await tab.count()) {
        await tab.click()
        await page.waitForTimeout(400)
        await shot(name)
      }
    }
  }
}

{
  const res = await goto(`/api/dev/role?as=promoter&email=${encodeURIComponent(EMAIL)}`, 'domcontentloaded')
  if (!page.url().includes('/promotor/')) {
    console.warn(`! promoter login failed → ${page.url()} (status ${res?.status()})`)
  } else {
    await dismissOverlays()
    await shot('19-promoter', { fullPage: true })
  }
}

{
  const res = await goto(`/api/dev/role?as=admin&email=${encodeURIComponent(EMAIL)}`, 'domcontentloaded')
  if (!page.url().includes('/admin')) {
    console.warn(`! admin login failed → ${page.url()} (status ${res?.status()})`)
  } else {
    await dismissOverlays()
    await shot('20-admin-overview', { fullPage: true })

    // Stay on the coded admin URL prefix.
    const m = page.url().match(/^(https?:\/\/[^/]+\/[^/]+\/admin)/)
    const adminBase = m ? m[1].replace(BASE, '') : null
    if (adminBase) {
      await goto(`${adminBase}/waitlist`)
      await dismissOverlays()
      await shot('21-admin-waitlist', { fullPage: true })

      await goto(`${adminBase}/promoters`)
      await dismissOverlays()
      await shot('22-admin-promoters', { fullPage: true })
    }
  }
}

await writeFile(join(OUT, 'manifest.json'), JSON.stringify({ base: BASE, device: 'Galaxy Z Flip 7', email: EMAIL, shots: log }, null, 2))
await browser.close()
console.log(`\nSaved ${log.length} screenshots → ${OUT}`)
