/** Pruebas adicionales del contrato entre controles, diálogos y animación. */
import assert from 'node:assert/strict';
import { createTestSite, launchBrowser } from './test-site.mjs';

const browser = await launchBrowser();
const { base, openPage } = createTestSite(browser);

async function testKeyboard(width, height) {
  const page = await openPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const press = (selector, key = 'Enter') => page.locator(selector).press(key);
  const focused = (selector) =>
    page.locator(selector).evaluate((node) => node === document.activeElement);
  try {
    await page.goto(base + '/?lite', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('planetPainted'));
    assert.equal(await page.locator('#orbita').getAttribute('src'), null);
    assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
    for (const [key, degrees] of [
      ['Home', 0],
      ['ArrowRight', 15],
      ['End', 360],
      ['ArrowLeft', 345],
    ]) {
      await press('#spin', key);
      await page.waitForFunction(
        (value) => Number(document.querySelector('#spin').ariaValueNow) === value,
        degrees,
      );
    }

    const mobile = await page.locator('#toggle').isVisible();
    for (const id of ['inicio', 'servicios', 'proyectos', 'nosotros', 'blog', 'contacto']) {
      if (mobile) {
        await press('#toggle');
        assert(await focused('#nav a:first-child'));
      }
      // Contacto se muestra como acción aparte en escritorio y dentro del menú en móvil.
      const link = id === 'contacto' && !mobile ? '.headCTA' : '#nav a[href="#' + id + '"]';
      assert(await page.locator(link).isVisible(), 'Enlace visible para ' + id);
      await press(link);
      assert(await focused('#' + id), 'Foco al navegar a ' + id);
      assert.equal(new URL(page.url()).hash, '#' + id);
      assert.equal(await page.locator('#toggle').getAttribute('aria-expanded'), 'false');
    }

    for (const [id, topic] of [
      ['1', 'auto'],
      ['0', 'web'],
      ['2', 'demo'],
      ['1', 'auto'],
    ]) {
      const selector = `[data-story="${id}"]`;
      const title = await page.locator(selector + ' strong').textContent();
      await press(selector);
      assert.equal(await page.locator('#artTitle').textContent(), title);
      assert.equal(await page.locator('#articleText h3').count(), 3);
      await press('#articleAction');
      if (topic === 'demo') {
        assert(await page.locator('#demo').isVisible());
        await page.keyboard.press('Escape');
        assert(await focused(selector));
      } else {
        assert.equal(await page.locator('#theme').inputValue(), topic);
        assert.equal(
          await page.locator('#idea').inputValue(),
          await page.locator(`#theme [value="${topic}"]`).getAttribute('data-example'),
        );
      }
    }
    await press('[data-open="about"]');
    assert(await focused('#about [data-close]'));
    assert.equal(
      await page
        .locator('#stats dt', { hasText: 'Artículos leídos' })
        .evaluate((node) => node.nextElementSibling.textContent),
      '4',
    );
    await page.keyboard.press('Escape');
    assert(await focused('[data-open="about"]'));

    // Se conserva el mismo nodo y su estado al cruzar el punto de corte del diseño.
    await press('.footerLinks a[href="#svc1"]');
    await press('[data-slot="10:30"]');
    await page.setViewportSize({ width: height, height: width });
    await page.waitForFunction(
      () => document.querySelector('#svc1').getAttribute('aria-expanded') === 'true',
    );
    assert.match(await page.locator('#appointmentStatus').innerText(), /10:30/);
    assert.equal(await page.locator('#serviceVisual').count(), 1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.setViewportSize({ width, height });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#message').noValidate);
    assert(await page.locator('html.arriving').count());
    await page.keyboard.press('Escape');
    await page.locator('html.arriving').waitFor({ state: 'detached', timeout: 1200 });
    assert.deepEqual(errors, []);
    console.log('OK teclado, rotación, artículos, diálogos, servicios y recarga estática a', width);
  } finally {
    await page.close();
  }
}

async function testDrawing(mode) {
  const page = await openPage({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
  const errors = [];
  const workers = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('worker', (worker) => workers.push(worker.url()));
  // En equipos con dos núcleos se elige automáticamente la vía ligera. Simular
  // cuatro permite comprobar el intento de WebGL sin cambiar la web pública.
  await page.addInitScript((disableGL) => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
    if (!disableGL) return;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  }, mode === 'sin-webgl');
  try {
    const query = mode === 'worker' ? '' : '?full';
    await page.goto(base + '/' + query, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => {
      const sphere = document.querySelector('#sphere');
      return (
        !document.querySelector('#surface').hidden ||
        (sphere.width === sphere.height && sphere.width >= 224)
      );
    });
    const gpu = await page.locator('#surface').isVisible();
    assert.equal(await page.locator('#surface:visible,#sphere:visible').count(), 1);
    if (mode === 'sin-webgl') assert(!gpu);
    if (
      mode === 'worker' &&
      (await page.evaluate(
        () => !!HTMLCanvasElement.prototype.transferControlToOffscreen && !!window.createImageBitmap,
      ))
    ) {
      assert(workers.some((url) => url.includes('planet.worker')));
    }
    if (mode === 'local' && gpu) {
      const lost = await page.evaluate(() => {
        const extension = document
          .querySelector('#surface')
          .getContext('webgl2')
          .getExtension('WEBGL_lose_context');
        extension?.loseContext();
        return Boolean(extension);
      });
      if (lost) {
        await page.locator('#sphere').waitFor({ state: 'visible' });
        console.log('OK respaldo tras pérdida del contexto WebGL');
      }
    }
    assert.deepEqual(errors, []);
    console.log('OK', mode, 'motor observado', gpu ? 'WebGL 2' : 'Canvas 2D');
  } finally {
    await page.close();
  }
}

try {
  for (const mode of ['local', 'sin-webgl', 'worker']) await testDrawing(mode);
  await testKeyboard(390, 844);
  await testKeyboard(1366, 768);
} finally {
  await browser.close();
}
