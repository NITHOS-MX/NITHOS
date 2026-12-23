// Lee dist en memoria. NITHOS_URL permite probar una vista previa en ejecución.
import { createTestSite, launchBrowser } from './test-site.mjs';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright-core';
import sharp from 'sharp';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const engine = process.argv[2] === 'webkit' ? webkit : chromium;
const browser = await launchBrowser(engine);
const { openPage, base } = createTestSite(browser, { preview: process.env.NITHOS_URL });
try {
  for (const [width, height, dpr, mode] of [
    [320, 640, 1, 'lite'],
    [390, 844, 3, 'reducido'],
    [768, 1024, 2, 'sin-js'],
    [844, 390, 2, 'lite'],
    [1366, 768, 1, 'normal'],
    [1920, 1080, 1, 'reducido'],
    [3840, 2160, 1, 'sin-js'],
  ]) {
    const page = await openPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      javaScriptEnabled: mode !== 'sin-js',
      reducedMotion: mode === 'reducido' ? 'reduce' : 'no-preference',
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const landscape = width <= 600 ? 'monterrey-noche-movil.webp' : 'monterrey-noche.webp';
    const loaded = page.waitForResponse(
      (r) => r.url().endsWith('/images/' + landscape) && r.ok(),
    );
    await page.goto(base + (mode === 'lite' ? '/?lite' : '/'));
    await loaded;
    if (mode !== 'sin-js') {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.documentElement.classList.contains('arriving'));
    }
    const valley = page.locator('#valley');
    assert(await valley.isVisible());
    await valley.evaluate((el) => {
      const bottom = el.getBoundingClientRect().bottom;
      if (bottom > innerHeight) scrollBy({ top: Math.ceil(bottom - innerHeight), behavior: 'instant' });
    });
    const rect = await valley.boundingBox();
    assert(rect.x <= 1 && rect.x + rect.width >= width - 18, 'La ciudad no cubre la portada');
    const band = {
      x: 0,
      y: Math.floor(rect.y + rect.height * 0.74),
      width: width - 18,
      height: Math.max(8, Math.floor(rect.height * 0.16)),
    };
    const after = await page.screenshot({ clip: band, timeout: 15000 });
    const { channels } = await sharp(after).stats();
    assert(channels[2].stdev > 4, 'Franja sin detalle visible');
    if (width === 1920 && engine === chromium) {
      await page.addStyleTag({
        content: `#space #valley{background-image:url('/images/scene-2.webp')}#space .ground{background:linear-gradient(to bottom,transparent 79%,#03071110 89%,var(--ink) 100%),linear-gradient(95deg,#0307116e,transparent 56%)}`,
      });
      await page.evaluate(async () => {
        const i = new Image();
        i.src = '/images/scene-2.webp';
        await i.decode();
      });
      const before = await page.screenshot({ clip: band });
      await sharp({
        create: { width: band.width, height: band.height * 2 + 4, channels: 3, background: '#dadada' },
      })
        .composite([
          { input: before, top: 0, left: 0 },
          { input: after, top: band.height + 4, left: 0 },
        ])
        .png()
        .toFile(join(tmpdir(), 'nithos-ciudad-comparativa.png'));
      await page.emulateMedia({ forcedColors: 'active' });
      assert(!(await valley.isVisible()), 'En contraste forzado se debe omitir el decorado');
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), width, height, 'DPR', dpr, mode, 'OK');
    await page.close();
  }
} finally {
  await browser.close();
}
