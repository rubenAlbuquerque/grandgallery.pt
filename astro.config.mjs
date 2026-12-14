// @ts-check
import { defineConfig, envField } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Canonical origin (PUBLIC_SITE_URL: wrangler.jsonc vars in production, .env locally).
  // Pages are only indexable on the real domain: see `site.domain` in src/config/site.ts.
  site: process.env.PUBLIC_SITE_URL || 'https://grandgallery.pt',
  // Static by default; API routes and personal pages opt out with `export const prerender = false`.
  output: 'static',
  // Cloudflare Workers + static assets (free plan: 10 ms of CPU per request, see docs/cloudflare.md).
  // `astro dev` runs the server code in workerd too, with a local D1 (CF_STATE_DIR: a separate state folder,
  // e.g. for a second dev server or tests).
  adapter: cloudflare({
    // Images are optimised at build time (sharp); pages rendered on demand serve the original files, so no
    // request ever spends CPU on an image.
    imageService: 'compile',
    ...(process.env.CF_STATE_DIR ? { persistState: { path: process.env.CF_STATE_DIR } } : {}),
  }),
  // The site has its own signed cookies (src/lib/crypto.ts): no Astro sessions, so no KV namespace either.
  session: false,
  integrations: [react()],
  devToolbar: { enabled: false },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'pt'],
    routing: { prefixDefaultLocale: false },
  },
  image: { layout: 'constrained' },
  env: {
    schema: {
      SESSION_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Key of the password hashes (src/lib/password.ts). Required in production; changing it invalidates every password. */
      PASSWORD_PEPPER: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Optional admin password for /login, alongside the emailed link. Unset = link only. `wrangler secret put ADMIN_PASSWORD`. */
      ADMIN_PASSWORD: envField.string({ context: 'server', access: 'secret', optional: true }),
      ADMIN_EMAIL: envField.string({ context: 'server', access: 'secret', default: 'info@grandgallery.pt' }),
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      EMAIL_FROM: envField.string({ context: 'server', access: 'secret', default: 'Grand Gallery <info@grandgallery.pt>' }),
      /** Where contact form messages go (e.g. a Gmail address). Default: site.contactEmail. */
      CONTACT_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      SHEETS_WEBHOOK_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SHEETS_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      INSTAGRAM_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      PUBLIC_SITE_URL: envField.string({ context: 'server', access: 'public', default: 'http://localhost:4321' }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_PLAUSIBLE_DOMAIN: envField.string({ context: 'client', access: 'public', optional: true }),
      /** Google Analytics 4 measurement ID (G-XXXXXXX). Empty = no GA and no cookie banner. */
      PUBLIC_GA_ID: envField.string({ context: 'client', access: 'public', optional: true }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
