import type { APIRoute } from 'astro';

/**
 * sitemap.xml with EN/PT alternates. Public, indexable pages only:
 * /me, /admin, /unsubscribed and /w/* stay out (noindex or redirects).
 * When you add a public page, add its EN path here (the PT version is /pt + path).
 * Trailing slashes match the canonical URLs Astro builds (directory format).
 */
export const prerender = true;

const pages: { path: string; priority: string; changefreq: string }[] = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/waitlist/', priority: '0.9', changefreq: 'weekly' },
  { path: '/promoters/', priority: '0.6', changefreq: 'daily' },
  { path: '/privacy/', priority: '0.2', changefreq: 'yearly' },
  { path: '/terms/', priority: '0.2', changefreq: 'yearly' },
];

export const GET: APIRoute = ({ site }) => {
  const base = (site ?? new URL('https://grandgallery.pt')).origin;
  const en = (p: string) => `${base}${p}`;
  const pt = (p: string) => `${base}/pt${p}`;
  const lastmod = new Date().toISOString().slice(0, 10);

  const entry = (loc: string, p: (typeof pages)[number]) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${en(p.path)}"/>
    <xhtml:link rel="alternate" hreflang="pt-PT" href="${pt(p.path)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${en(p.path)}"/>
  </url>`;

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap((p) => [entry(en(p.path), p), entry(pt(p.path), p)]).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
