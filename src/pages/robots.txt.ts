import type { APIRoute } from 'astro';
import { site as config } from '@/config/site';

/**
 * robots.txt, built per deploy. On the real domain: open to search and AI crawlers.
 * On a temporary address (*.netlify.app, previews): everything blocked, so it never competes with the real site.
 * Private pages (/me, /admin, /unsubscribed) are not blocked on purpose: they carry "noindex",
 * and crawlers must be able to read it.
 */
export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL(`https://${config.domain}`)).origin;
  const live = new URL(origin).hostname === config.domain;

  const rules = `Allow: /
Disallow: /api/
Disallow: /w/`;

  const body = live
    ? `# Grand Gallery - ${origin}

User-agent: *
${rules}

# AI search and assistants: allowed, so the site can be cited in their answers.
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: GPTBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: Google-Extended
User-agent: Applebot-Extended
${rules}

Sitemap: ${origin}/sitemap.xml
`
    : `# Temporary address: not for search engines. The live site is https://${config.domain}
User-agent: *
Disallow: /
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
