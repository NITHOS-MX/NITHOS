import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';

const viewports = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
];

// Un mismo instante de la vista en reposo permite separar diferencias de CSS
// de las que producirían el polvo orbital, las transiciones y el reloj del mapa.
export async function testViews(openPage, base, evidence) {
  const measurements = [];
  for (const [width, height] of viewports) {
    const page = await openPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.url());
    });
    try {
      await page.goto(base + '/?lite', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => document.documentElement.classList.contains('planetPainted'));
      // networkidle puede llegar antes del primer dibujo de una imagen asíncrona.
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(Array.from(document.images, image => image.decode()));
      });
      assert(!(await page.locator('#initials').isVisible()));
      assert.equal(await page.locator('main > section').count(), 6);
      for (const section of await page.locator('main > section').all()) {
        const id = await section.getAttribute('id');
        await section.evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
        const metrics = await section.evaluate((element) => {
          const { y, width, height } = element.getBoundingClientRect();
          return { y, width, height, overflow: document.documentElement.scrollWidth - innerWidth };
        });
        assert(metrics.overflow <= 1, `Desbordamiento en ${id} a ${width}px`);
        measurements.push({ viewport: width, id, ...metrics });
        await page.screenshot({ path: resolve(evidence, `${width}-vista-${id}.png`) });
      }
      assert.deepEqual(errors, []);
      console.log(`OK seis secciones a ${width} × ${height}`);
    } finally {
      await page.close();
    }
  }
  await writeFile(resolve(evidence, 'medidas.json'), JSON.stringify(measurements, null, 2));
}
