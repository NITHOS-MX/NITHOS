import type { APIRoute } from 'astro';

// Los rastreadores deben poder leer el noindex de las vistas previas.
export const GET: APIRoute = ({ site }) =>
  new Response('User-agent: *\nAllow: /\nSitemap: ' + new URL('/sitemap.xml', site).href + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
