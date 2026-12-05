// @ts-check
import { defineConfig, envField } from 'astro/config';
import netlify from '@astrojs/netlify';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Canonical origin. Netlify sets URL to the project's main address (*.netlify.app until a custom domain is added).
  // Pages are only indexable on the real domain: see `site.domain` in src/config/site.ts.
  site: process.env.PUBLIC_SITE_URL || process.env.URL || 'https://grandgallery.pt',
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
      /** Gmail sending (until the domain is verified in Resend): the Gmail address and a Google app password. Wins over Resend when set. */
      GMAIL_USER: envField.string({ context: 'server', access: 'secret', optional: true }),
      GMAIL_APP_PASSWORD: envField.string({ context: 'server', access: 'secret', optional: true }),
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
    ssr: { external: ['@electric-sql/pglite', '@resvg/resvg-js', 'nodemailer'] },
    optimizeDeps: { exclude: ['@electric-sql/pglite', '@resvg/resvg-js'] },
  },
});
