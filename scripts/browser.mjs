import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { launchBrowser, createTestSite } from './test-site.mjs';
import { testReload, testMotion } from './reading.mjs';
import { testContact } from './netlify.mjs';
import { exerciseExamples } from './service-examples.mjs';
import { testProjectScroll } from './project-scroll.mjs';
import { testViews } from './views.mjs';

const reference = process.env.NITHOS_REFERENCE;
const evidence = process.env.NITHOS_CAPTURES || resolve(tmpdir(), 'nithos-capturas');
await mkdir(evidence, { recursive: true });

const browser = await launchBrowser();
const { openPage, base } = createTestSite(browser, { reference });
try {
  console.log('Chromium', browser.version());
  switch (process.argv[2]) {
    case '--contact':
      await testContact(openPage, base);
      break;
    case '--services':
      await testServices();
      break;
    case '--scroll':
      await testProjectScroll(openPage, base);
      break;
    case '--views':
      await testViews(openPage, base, evidence);
      break;
    default:
      if (!reference) {
        await testReload(openPage, base);
        await testMotion(openPage, base);
      }
      await testSite();
  }
} finally {
  await browser.close();
}

async function testServices() {
  for (const width of [390, 1366, 320, 768, 820, 1024, 1920]) {
    const page = await openPage({
      viewport: { width, height: 844 },
      reducedMotion: [390, 1366].includes(width) ? 'no-preference' : 'reduce',
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base + '/#servicios', { waitUntil: 'networkidle' });
    await exerciseExamples(page);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('OK cinco servicios a ' + width + 'px');
  }
}

async function testSite() {
  // Congelar el reloj separa cambios de dibujo de diferencias en el instante de captura.
  for (const [width, height] of [
    [390, 844],
    [1366, 768],
  ]) {
    const page = await openPage({ viewport: { width, height } });
    const start = new Date('2026-01-01T12:00:00Z');
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(+start + 1000));
    await page.goto(base + '/?lite', { waitUntil: 'networkidle' });
    for (const [ms, step] of [
      [240, 'palabra'],
      [1024, 'particulas'],
      [1680, 'llegada'],
    ]) {
      await page.clock.runFor(ms);
      await page.screenshot({ path: resolve(evidence, `${width}-reloj-${step}.png`) });
    }
    assert(!(await page.locator('html').evaluate((el) => el.classList.contains('arriving'))));
    await page.close();
  }
  for (const width of [390, 1366, 320, 768, 1024, 1920]) {
    const full = width === 390 || width === 1366;
    const page = await openPage({
      viewport: { width, height: width === 390 ? 844 : 768 },
      reducedMotion: full ? 'no-preference' : 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });
    await page.route('**/*', (route) => {
      const request = route.request();
      if (request.method() === 'GET' && new URL(request.url()).origin === base) return route.fallback();
      errors.push(`Solicitud no prevista: ${request.method()} ${request.url()}`);
      return route.abort();
    });
    const shot = (name) =>
      full && page.screenshot({ path: resolve(evidence, `${width}-${name}.png`), timeout: 15000 });
    const click = (sel) => page.locator(sel).first().click();
    const loc = (sel) => page.locator(sel).first();
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    if (full) {
      await shot('entrada');
      await page.keyboard.press('Escape');
    }
    await loc('#head').waitFor();
    await page.waitForFunction(() => !document.documentElement.classList.contains('arriving'));
    assert.equal(await loc('#sound').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('main>section').count(), 6);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (!reference) {
      assert(
        await page
          .locator('.choice h3 button')
          .evaluateAll((buttons) =>
            buttons.every((button) => button.scrollWidth <= button.clientWidth + 1),
          ),
        'Acciones de servicio sin desbordamiento',
      );
    }
    if (full) {
      await shot('portada');
      await click('#sound');
      await page.waitForFunction(
        () =>
          document.querySelector('#sound').getAttribute('aria-pressed') === 'true' &&
          !document.querySelector('#orbita').paused,
      );
      // En 9.5 el botón oculto sólo se sincronizaba al volver a la intro.
      if (!reference) assert.equal(await loc('#hearIntro').getAttribute('aria-pressed'), 'true');
      await click('#sound');
      await page.waitForFunction(() => document.querySelector('#orbita').paused);
      await click('#pause');
      await loc('#spin').focus();
      await page.keyboard.press('ArrowRight');
      const disc = await loc('#spin').boundingBox();
      const cx = disc.x + disc.width / 2,
        cy = disc.y + disc.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 28, cy, { steps: 4 });
      await page.mouse.up();
      if (width === 390) {
        await click('#toggle');
        assert.equal(await loc('#toggle').getAttribute('aria-expanded'), 'true');
        await page.keyboard.press('Escape');
        assert(await loc('#toggle').evaluate((el) => el === document.activeElement));
      }
      await click('.actions a[href="#servicios"]');
      await click('#svc1');
      if (!reference) {
        await click('[data-slot="10:30"]');
        assert.match(await loc('#appointmentStatus').innerText(), /registrada/);
        await shot('servicios');
        for (const [index, action] of [
          [2, '#cleanTickets'],
          [3, '#sell'],
          [4, '[data-minutes="60"]'],
          [0, '#party button'],
        ]) {
          await click('#svc' + index);
          assert.equal(await loc('#svc' + index).getAttribute('aria-expanded'), 'true');
          await click(action);
        }
      } else {
        await click('#mini button');
        assert.match(await loc('#mini p').innerText(), /registrada/);
        await shot('servicios');
        for (const index of [2, 3, 4, 0]) {
          await click(`#svc${index}`);
          assert.equal(await loc(`#svc${index}`).getAttribute('aria-expanded'), 'true');
          if (index) await click('#mini button');
        }
      }
      await click('.project.lodge');
      await click('.timePicker button:nth-child(3)');
      assert.equal(await loc('.webView').getAttribute('data-light'), '2');
      await click('.cabinSelect button:nth-child(2)');
      assert.match(await loc('#cabinInfo').innerText(), /Encino/);
      if (!reference) {
        assert.equal(await loc('[data-cabin="Encino"]').getAttribute('aria-pressed'), 'true');
        const originalHash = await page.evaluate(() => location.hash);
        for (const target of ['bruma-experiencia', 'bruma-ubicacion', 'bruma-inicio']) {
          await click(`.br-nav [data-br-go="${target}"]`);
          assert(await loc('#' + target).evaluate((el) => el === document.activeElement));
        }
        await click('.br-head .br-book');
        await loc('#br-nights').selectOption('3');
        await click('#br-preview');
        assert.match(await loc('#br-result').innerText(), /Encino.*3 noches/);
        assert.equal(await page.evaluate(() => location.hash), originalHash);
        assert(await loc('.br-page').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      }
      await shot('cabanas');
      await page.keyboard.press('Escape');
      assert(await loc('.project.lodge').evaluate((el) => el === document.activeElement));
      await click('.project.routes');
      for (const [minutes, count] of [
        [5, 2],
        [15, 1],
        [30, 0],
      ]) {
        await click(`[data-limit="${minutes}"]`);
        assert.equal(parseInt(await loc('#noticeCount').innerText()), count);
      }
      const delay = async () => parseInt(await loc('#late').innerText());
      const initial = await delay();
      await click('#traffic');
      assert.equal(await delay(), initial + 15);
      await click('#alternate');
      assert.equal(await delay(), initial + 5);
      await click('#manual');
      await click('#review');
      await click('#automatic');
      await click('#tableDemo summary');
      await loc('#filter').selectOption('alert');
      await click('#unfilter');
      await click('#resetDemo');
      assert.equal(await loc('#threshold').inputValue(), '15');
      await shot('alertas');
      await page.keyboard.press('Escape');
      await click('[data-story="0"]');
      await click('#articleAction');
      if (!reference) {
        await loc('#who').fill('Prueba');
        await loc('#email').fill('prueba@example.invalid');
        await loc('#idea').fill(' ');
        await click('#message [type="submit"]');
        assert(await loc('#ideaError').isVisible());
        assert(await loc('#idea').evaluate((el) => el === document.activeElement));
        await click('#suggest');
        assert(!(await loc('#ideaError').isVisible()));
        await loc('#email').fill('incompleto');
        await click('#message [type="submit"]');
        assert(await loc('#emailError').isVisible());
        await loc('#email').fill('');
        await loc('#who').fill('');
        await click('#reviewMessage');
        assert(await loc('#preview').isVisible());
        assert(!/Correo ·|Soy \./.test(await loc('#draft').inputValue()));
        await page.keyboard.press('Escape');
      }
      await loc('#who').fill('Prueba');
      await loc('#email').fill('prueba@example.invalid');
      await loc('#idea').fill('Texto ficticio que debe conservarse.');
      await click('#suggest');
      await page.keyboard.press('Escape');
      assert.match(await loc('#idea').inputValue(), /conservarse/);
      await click(reference ? '#message [type="submit"]' : '#reviewMessage');
      assert.match(await loc('#draft').inputValue(), /Texto ficticio/);
      await click('#copy');
      await page.waitForFunction(() => document.querySelector('#copyStatus').textContent.length > 0);
      await page.keyboard.press('Escape');
      await shot('contacto');
      await click('#restart');
      await page.waitForFunction(() => document.documentElement.classList.contains('arriving'));
      await click('#passIntro');
      await page.waitForFunction(() => !document.documentElement.classList.contains('arriving'));
    }
    await page.goto(base + '/#contacto');
    assert.equal(await loc('html').evaluate((el) => el.classList.contains('arriving')), false);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`OK ${width}px`);
  }
  const lite = await openPage({ reducedMotion: 'reduce' });
  const liteErrors = [];
  lite.on('pageerror', (e) => liteErrors.push(e.message));
  await lite.goto(base + '/?lite');
  await lite.waitForFunction(
    () => !document.querySelector('#message').inert && document.querySelector('#sphere').width >= 224,
  );
  assert.equal(await lite.locator('#surface').isVisible(), false);
  assert.deepEqual(liteErrors, []);
  await lite.close();
  const staticPage = await openPage({ javaScriptEnabled: false });
  await staticPage.goto(base);
  assert(await staticPage.locator('h1').isVisible());
  assert.equal(await staticPage.locator('.choice .detail:visible').count(), 5);
  if (!reference) {
    const cards = staticPage.locator('.story, .project, .choice h3 button');
    assert(await cards.evaluateAll(nodes => nodes.length > 0 && nodes.every(node => node.disabled)));
    assert(await staticPage.locator('#message [type="submit"]').isEnabled());
  }
  await staticPage.close();
  console.log('OK Canvas 2D, movimiento reducido y contenido sin JavaScript');
}
