// Usa el HTML compilado y el servidor simulado. Nunca envía el formulario.
import assert from 'node:assert/strict';
import { createTestSite, launchBrowser } from './test-site.mjs';

const browser = await launchBrowser();
const { openPage, base } = createTestSite(browser);

async function testPages(width, height) {
  const page = await openPage({ viewport: { width, height }, javaScriptEnabled: false });
  const errors = [];
  page.on('response', response => {
    if (!response.ok()) errors.push(response.url());
  });
  try {
    await page.goto(base + '/');
    const links = page.locator('main a[href^="/"]');
    const paths = await links.evaluateAll(nodes => nodes.map(node => node.pathname));
    assert.equal(paths.length, 11);
    for (const link of await links.all()) assert(await link.isVisible());
    for (const path of paths) {
      await page.goto(base + path);
      await page.evaluate(() => document.fonts.ready);
      assert(await page.locator('h1').isVisible(), path);
      assert(await page.locator('footer a[href="/#contacto"]').isVisible(), path);
      assert.equal(await page.locator('script:not([type="application/ld+json"])').count(), 0, path);
      const issues = await page.evaluate(() => {
        const oversized = [...document.querySelectorAll('h1, h2, p, main a, header, footer')]
          .filter(node => node.scrollWidth > node.clientWidth + 1)
          .map(node => node.textContent.trim().slice(0, 45));
        const art = document.querySelector('.orbitArt');
        const intro = document.querySelector('.readingIntro');
        if (art && art.getBoundingClientRect().bottom > intro.getBoundingClientRect().bottom + 1) {
          oversized.push('El planeta invade el contenido');
        }
        return oversized;
      });
      assert.deepEqual(issues, [], width + ' · ' + path + ' · ' + issues.join(', '));
    }
    assert.deepEqual(errors, []);
    console.log('OK ' + width + ' px · 11 páginas enlazadas y legibles sin JavaScript');
  } finally {
    await page.close();
  }
}

async function testActions(width, height) {
  const page = await openPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(10000);
  try {
    await page.goto(base + '/software-a-medida/');
    await page.locator('.actions .link').click();
    await page.locator('#svc1[aria-expanded="true"]').waitFor();
    await page.locator('.serviceLinks a[href="/software-a-medida/"]').click();
    await page.locator('.actions .btn').click();
    await page.locator('#theme').waitFor();
    await page.waitForFunction(() => document.querySelector('#theme').value === 'app');
    assert.equal(await page.locator('#idea').inputValue(), '');
    await page.goto(base + '/?servicio=invalido#contacto');
    await page.waitForFunction(() => document.querySelector('#message').noValidate);
    assert.equal(await page.locator('#theme').inputValue(), '');
    for (const [path, id] of [['bruma', 'website'], ['alertas-de-retrasos', 'demo']]) {
      await page.goto(base + '/proyectos/' + path + '/');
      await page.locator('.actions .btn').click();
      await page.locator('#' + id + '[open]').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#' + id).waitFor({ state: 'hidden' });
      assert(await page.locator('.project[data-open="' + id + '"]').evaluate(node => node === document.activeElement));
    }
    await page.goto(base + '/?demo=confirm#proyectos');
    await page.waitForFunction(() => document.querySelector('#message').noValidate);
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await page.locator('[data-story="0"]').click();
    await page.locator('#articleText a').click();
    assert.equal(await page.locator('.copy section').count(), 5);
    assert.deepEqual(errors, []);
    console.log('OK ' + width + ' px · servicio, consulta, demos, foco y lectura completa');
  } finally {
    await page.close();
  }
}

try {
  for (const [width, height] of [[320, 640], [390, 844], [820, 1024], [1366, 768]]) {
    await testPages(width, height);
  }
  await testActions(390, 844);
  await testActions(1366, 768);
} finally {
  await browser.close();
}
