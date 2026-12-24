// Valida la salida final de Astro (incluidas las rutas que descubre en disco).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';

const root = resolve(process.env.NITHOS_TEST_DIST || 'dist');
const read = file => readFileSync(join(root, file), 'utf8');
// Debe coincidir con astro.config.mjs: el origen canónico es el dominio
// propio, nunca el subdominio que Netlify expone en URL.
const base = new URL('/', process.env.NITHOS_SITE_URL || 'https://nithos.com.mx');
const expectedRobots = process.env.CONTEXT && process.env.CONTEXT !== 'production' ? 'noindex,follow' : 'index,follow';
const pages = new Map();
for (const file of readdirSync(root, { recursive: true })) {
  if (file.endsWith('index.html')) {
    const path = '/' + file.split(sep).join('/').slice(0, -'index.html'.length);
    pages.set(path, read(file));
  }
}

function single(html, pattern, path) {
  const found = [...html.matchAll(pattern)];
  assert.equal(found.length, 1, path + ' debe tener una coincidencia de ' + pattern);
  return found[0][1];
}

test('El sitemap enumera cada página estática una vez y robots.txt señala su ubicación', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.equal(pages.size, 12);
  assert.deepEqual(urls.sort(), [...pages.keys()].map(path => new URL(path, base).href).sort());
  assert.equal(read('robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + new URL('/sitemap.xml', base) + '\n');
});

test('Cada página tiene título, descripción, imagen y URL canónica coherentes', async () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [path, html] of pages) {
    const url = new URL(path, base).href;
    const title = single(html, /<title>([^<]+)<\/title>/g, path);
    const description = single(html, /<meta name="description" content="([^"]+)"/g, path);
    single(html, /<h1\b[^>]*>/g, path);
    assert(!titles.has(title) && !descriptions.has(description), path);
    titles.add(title);
    descriptions.add(description);
    assert.equal(single(html, /<link rel="canonical" href="([^"]+)"/g, path), url);
    assert.equal(single(html, /<meta name="robots" content="([^"]+)"/g, path), expectedRobots);
    for (const [key, expected] of Object.entries({
      'og:url': url, 'og:title': title, 'og:description': description,
      'og:image': new URL('/images/nithos.jpg', base).href, 'twitter:card': 'summary_large_image',
    })) {
      assert(html.includes('"' + key + '" content="' + expected + '"'), path + ' · ' + key);
    }
  }
  const { width, height } = await sharp(join(root, 'images/nithos.jpg')).metadata();
  assert.deepEqual([width, height], [1200, 630]);
});

test('Datos estructurados con autor, servicios y rutas de navegación válidas', () => {
  for (const [path, html] of pages) {
    const data = JSON.parse(single(html, /<script type="application\/ld\+json">(.+?)<\/script>/gs, path));
    const entities = type => data['@graph'].filter(node => node['@type'] === type);
    assert.equal(entities('Organization')[0].url, base.href);
    if (path === '/') {
      const services = entities('Service');
      assert.equal(services.length, 5);
      for (const service of services) assert(pages.has(new URL(service.url).pathname));
    } else if (path !== '/blog/') {
      const type = path.startsWith('/blog/') ? 'BlogPosting' : path.startsWith('/proyectos/') ? 'CreativeWork' : 'Service';
      const url = new URL(path, base).href;
      assert.equal(entities(type)[0].url, url);
      assert.equal(entities('BreadcrumbList')[0].itemListElement.at(-1).item, url);
    }
  }
});

test('Todas las páginas son accesibles desde la portada y sus enlaces internos tienen destino', () => {
  for (const [path, html] of pages) {
    if (path !== '/') assert(pages.get('/').split('<template')[0].includes('href="' + path + '"'), path);
    for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
      const target = new URL(href, new URL(path, base));
      if (target.origin !== base.origin) continue;
      const linked = pages.get(target.pathname);
      assert(linked, path + ' → ' + href);
      if (target.hash) assert(linked.includes('id="' + target.hash.slice(1) + '"'), path + ' → ' + href);
    }
  }
});

test('La 404 es propia, en español y con salidas útiles', () => {
  const html = read('404.html');
  assert(html.includes('<html lang="es-MX">'));
  assert(html.includes('<title>Página no encontrada | NITHOS</title>'));
  assert(html.includes('<meta name="robots" content="noindex,follow"'));
  for (const href of ['/', '/#servicios', '/#contacto']) {
    assert(html.includes('href="' + href + '"'), href);
  }
});

test('Las rutas viejas redirigen 301 a las vigentes en Netlify', () => {
  const config = readFileSync(resolve('netlify.toml'), 'utf8');
  const redirects = [
    ['/servicios/paginas-web/', '/desarrollo-web/'],
    ['/proyectos/bruma-cabanas-santiago/', '/proyectos/bruma/'],
    ['/proyectos/alertas-retrasos/', '/proyectos/alertas-de-retrasos/'],
  ];
  for (const [from, to] of redirects) {
    assert(
      config.includes('from = "' + from + '"') &&
        config.includes('to = "' + to + '"') &&
        config.includes('status = 301'),
      from + ' → ' + to,
    );
  }
});
