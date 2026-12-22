import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

export async function testContact(openPage, base) {
  const staticPage = await openPage({ javaScriptEnabled: false });
  await staticPage.goto(base + '/#contacto');
  const form = staticPage.locator(
    'form[name="contacto"][data-netlify="true"][netlify-honeypot="bot-field"]',
  );
  assert.equal(await form.count(), 1);
  assert.equal((await form.getAttribute('method')).toLowerCase(), 'post');
  assert.deepEqual(
    await form.locator(':required').evaluateAll((fields) => fields.map((el) => el.name)),
    ['nombre', 'email', 'servicio', 'proyecto'],
  );
  assert(await form.locator('[type="submit"]').isVisible());
  assert(await form.locator('[name="bot-field"]').isHidden());
  assert(await form.locator('#reviewMessage').isHidden());
  await staticPage.close();
  console.log('OK formulario estático, campos y envío nativo sin JavaScript');

  for (const width of [390, 1366]) {
    const page = await openPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(8000);
    const errors = [],
      posts = [];
    page.on('pageerror', (err) => errors.push(err.message));
    let processed = false;
    let release;
    const pending = new Promise((resolve) => {
      release = resolve;
    });
    // Reproducir el procesamiento de Netlify y controlar cada respuesta sin salir del equipo.
    await page.route('**/*', async (route) => {
      const request = route.request();
      if (new URL(request.url()).origin !== base) return route.abort();
      if (request.method() === 'POST') {
        posts.push(request);
        if (posts.length === 1) return route.fulfill({ status: 503, body: '' });
        if (posts.length === 2) return route.abort();
        await pending;
        return route.fulfill({ status: 200, body: 'OK' });
      }
      if (!processed || !request.isNavigationRequest()) return route.fallback();
      // Simulamos la transformación sobre el archivo que produjo Astro.
      const body = (await readFile('dist/index.html', 'utf8')).replace(
        /<form id="message"[^>]*>/,
        (tag) =>
          tag.replace(' data-netlify="true"', '').replace(' netlify-honeypot="bot-field"', '') +
          '<input type="hidden" name="form-name" value="contacto">',
      );
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    });
    const open = async () => {
      await page.goto(base + (processed ? '/?processed#contacto' : '/#contacto'));
      await page.waitForFunction(() => document.querySelector('#message').noValidate);
    };
    const field = (id) => page.locator('#' + id);
    const send = () => page.locator('#message [type="submit"]').click();
    const state = (value) => page.locator('#sendStatus[data-state="' + value + '"]').waitFor();
    const idea = 'Necesitamos cotizaciones para México & Chile + Perú.';
    const fill = async () => {
      await field('who').fill('Ana Pérez');
      await field('email').fill('ana+web@example.invalid');
      await field('theme').selectOption('web');
      await field('idea').fill(idea);
    };
    await open();
    assert.deepEqual(
      await page
        .locator('.socials button:disabled')
        .evaluateAll((nodes) => nodes.map((node) => node.title.split(' · ')[0])),
      ['WhatsApp', 'Instagram', 'Facebook', 'YouTube', 'GitHub', 'TikTok', 'X'],
    );
    assert.equal(await page.locator('.socials [href]').count(), 0);
    await send();
    assert.equal(await page.locator('#message [aria-invalid="true"]').count(), 4);
    await fill();
    await send();
    await state('info');
    assert.equal(posts.length, 0);
    assert.equal(await field('idea').inputValue(), idea);
    await field('resetForm').click();
    await field('accept').click();
    assert.equal(await field('idea').inputValue(), '');
    processed = true;
    await open();
    assert.equal(await page.locator('[name="form-name"]').inputValue(), 'contacto');
    assert(await page.locator('[name="form-name"]').isHidden());
    await fill();
    await field('phone').fill('123');
    await field('budget').fill('monto');
    await send();
    assert.equal(await page.locator('#message [aria-invalid="true"]').count(), 2);
    assert.equal(posts.length, 0);
    await field('company').fill('Equipo de prueba');
    await field('phone').fill('+52 81 0000 0000');
    await field('budget').fill('25,000');
    for (let i = 0; i < 2; i++) {
      await send();
      await state('error');
      assert.equal(posts.length, i + 1);
      assert.equal(await field('idea').inputValue(), idea);
      assert.equal(await field('phone').inputValue(), '+52 81 0000 0000');
      assert(await field('resetForm').isEnabled());
    }
    await send();
    await page.locator('#message[aria-busy="true"]').waitFor();
    assert(await field('resetForm').isDisabled());
    assert(await field('who').isDisabled());
    await field('message').evaluate((form) => form.requestSubmit());
    release();
    await state('success');
    assert.equal(posts.length, 3);
    const post = posts[2];
    assert.equal(post.url(), base + '/');
    assert.equal(post.headers()['content-type'], 'application/x-www-form-urlencoded');
    assert.deepEqual(Object.fromEntries(new URLSearchParams(post.postData())), {
      'form-name': 'contacto',
      'bot-field': '',
      subject: 'NITHOS · Nueva solicitud de consulta',
      nombre: 'Ana Pérez',
      empresa: 'Equipo de prueba',
      email: 'ana+web@example.invalid',
      whatsapp: '+52 81 0000 0000',
      servicio: 'Página web',
      'presupuesto-mxn': '25,000',
      proyecto: idea,
    });
    assert.equal(await field('idea').inputValue(), '');
    assert.equal(await field('email').inputValue(), '');
    assert(await field('who').isEnabled());
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      'OK ' +
        width +
        'px · redes, validación, modo local, errores HTTP y de red, reintento, datos y envío único',
    );
  }
}
