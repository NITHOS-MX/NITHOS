/**
 * Playwright recibe la compilación real y un origen local estable. Así se
 * conservan anclas, historial y almacenamiento sin abrir puertos ni atender
 * solicitudes externas. Los POST de contacto se interceptan en netlify.mjs.
 */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
};

export function launchBrowser(engine = chromium) {
  const edge = `${process.env['ProgramFiles(x86)']}/Microsoft/Edge/Application/msedge.exe`;
  const useEdge = !process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(edge);
  const executablePath =
    engine === chromium ? process.env.BROWSER_PATH || (useEdge ? edge : undefined) : undefined;
  return engine.launch({ executablePath });
}

export function createTestSite(browser, { reference, preview } = {}) {
  const base = preview || 'http://127.0.0.1:4599';
  const root = resolve(process.env.NITHOS_TEST_DIST || 'dist');
  async function openPage(options) {
    const page = await browser.newPage(options);
    // Solo las pruebas auxiliares de primer dibujo y paisaje aceptan NITHOS_URL.
    if (preview) return page;
    await page.context().route('**/*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== base || request.method() !== 'GET') return route.abort();
      const useReference = url.pathname === '/' && reference;
      const file = useReference
        ? resolve(reference)
        : resolve(root, '.' + (url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname));
      if (!useReference && !file.startsWith(root + sep)) return route.abort();
      try {
        const body = await readFile(file);
        return route.fulfill({ body, contentType: mime[extname(file)] || 'application/octet-stream' });
      } catch {
        return route.fulfill({ status: 404, body: '' });
      }
    });
    return page;
  }
  return { openPage, base };
}
