// Lee dist en memoria. NITHOS_URL permite probar una vista previa en ejecución.
import { createTestSite, launchBrowser } from './test-site.mjs';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';
import sharp from 'sharp';

// Las fuentes se retienen adrede: capturar antes de document.fonts.ready.
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const engines = { chromium, firefox, webkit };
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['chromium']) {
  const browser = await launchBrowser(engines[name]);
  const { openPage, base } = createTestSite(browser, { preview: process.env.NITHOS_URL });
  try {
    for (const width of [390, 1366]) {
      for (const reduced of [false, true]) {
        const page = await openPage({
          viewport: { width, height: width === 390 ? 844 : 768 },
          reducedMotion: reduced ? 'reduce' : 'no-preference',
        });
        const errors = [];
        page.setDefaultTimeout(10000);
        page.on('pageerror', (e) => errors.push(e.message));
        let release;
        const gate = new Promise((done) => {
          release = done;
        });
        await page.route(/\.(js|woff|ttf|webp)(?:\?|$)/, async (route) => {
          await gate;
          await route.fallback();
        });
        try {
          await page.goto(base, { waitUntil: 'commit' });
          await page.waitForFunction(
            () =>
              document.querySelector('#initials') &&
              getComputedStyle(document.querySelector('#space')).position === 'absolute',
          );
          if (reduced) {
            assert(await page.locator('h1').isVisible());
            assert(await page.locator('#planetPoster .stillPlanet').isVisible());
            assert(!(await page.locator('#sphere').isVisible()), 'Canvas sin posicionar visible');
            const valley = await page.locator('#valley').boundingBox();
            const hero = await page.locator('#inicio').boundingBox();
            assert(valley.height < hero.height / 2, 'Cerro estirado a toda la portada');
          } else {
            // Medir la mitad iluminada de la O, no el fondo ni las letras cercanas.
            const o = await page.locator('#letterO').boundingBox();
            const pixels = await sharp(
              await page.screenshot({
                clip: {
                  x: Math.ceil(o.x + o.width * 0.18),
                  y: Math.ceil(o.y + o.height * 0.22),
                  width: Math.floor(o.width * 0.32),
                  height: Math.floor(o.height * 0.32),
                },
                timeout: 3000,
              }),
            ).stats();
            assert(pixels.channels[2].stdev > 8, `O sin detalle: ${pixels.channels[2].stdev}`);
          }
        } finally {
          release();
        }
        await page.waitForFunction(() =>
          document.querySelector('#sphere').style.transform.includes('scale'),
        );
        await page.waitForFunction(() => !document.documentElement.classList.contains('arriving'));
        assert(await page.locator('h1').isVisible());
        assert(!(await page.locator('#planetPoster').isVisible()));
        const disc = page.locator('#sphere:visible, #surface:visible');
        assert.equal(await disc.count(), 1);
        const box = await disc.boundingBox();
        assert(box.width > 0 && Math.abs(box.width - box.height) < 1);
        assert.deepEqual(errors, []);
        await page.close();
        console.log(`${name} ${browser.version()} ${width}px ${reduced ? 'estatico' : 'intro'} OK`);
      }
    }
    const staticPage = await openPage({ javaScriptEnabled: false });
    await staticPage.goto(base);
    const poster = staticPage.locator('#planetPoster .stillPlanet');
    assert(await poster.isVisible());
    assert.match(await poster.evaluate((el) => getComputedStyle(el).backgroundImage), /scene-6\.webp/);
    assert(!(await staticPage.locator('#sphere').isVisible()));
    assert(await staticPage.locator('h1').isVisible());
    await staticPage.close();
    console.log(`${name} sin JavaScript OK`);
  } finally {
    await browser.close();
  }
}
