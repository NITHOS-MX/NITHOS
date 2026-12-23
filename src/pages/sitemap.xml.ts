import type { APIRoute } from 'astro';
import { paths } from '../data/pages';

export const GET: APIRoute = ({ site }) => {
  const entries = paths.map(path => {
    const url = new URL(path, site).href.replaceAll('&', '&amp;');
    return '  <url><loc>' + url + '</loc></url>';
  });
  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
  ].join('\n'), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
