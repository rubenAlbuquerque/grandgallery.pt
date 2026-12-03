// @ts-check
import { defineConfig, envField } from 'astro/config';
import netlify from '@astrojs/netlify';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://grandgallery.pt',
  // Static by default; API routes and personal pages opt out with `export const prerender = false`.
  output: 'static',
  // The adapter's dev emulation boots a Deno edge-functions server we don't use; skip it in `astro dev`.
  adapter: process.argv.includes('dev') ? undefined : netlify(),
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
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      NETLIFY_DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SESSION_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      ADMIN_EMAIL: envField.string({ context: 'server', access: 'secret', default: 'info@grandgallery.pt' }),
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      EMAIL_FROM: envField.string({ context: 'server', access: 'secret', default: 'Grand Gallery <info@grandgallery.pt>' }),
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
    ssr: { external: ['@electric-sql/pglite', '@resvg/resvg-js'] },
    optimizeDeps: { exclude: ['@electric-sql/pglite', '@resvg/resvg-js'] },
  },
});
