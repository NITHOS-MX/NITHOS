import assert from 'node:assert/strict';

// Las recargas prueban la cooperación entre head.js y la intro en tres tipos de navegación.
export async function testReload(openPage, base) {
  const firstScroll = await openPage({ viewport: { width: 1366, height: 768 } });
  await firstScroll.goto(base, { waitUntil: 'domcontentloaded' });
  await firstScroll.waitForFunction(() => document.documentElement.classList.contains('hasOrbit'));
  await firstScroll.mouse.wheel(0, 120);
  await firstScroll.waitForFunction(
    () => scrollY > 0 && !document.documentElement.classList.contains('arriving'),
  );
  await firstScroll.waitForTimeout(700);
  assert(
    Math.abs((await firstScroll.evaluate(() => scrollY)) - 120) < 2,
    'Respetar el primer giro sin volver al destino guardado',
  );
  // La intro solo se muestra en la primera visita: al recargar en Proyectos
  // la posición se restaura directo, sin volver a pasar por la bienvenida.
  await firstScroll
    .locator('#proyectos')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  const proyectosY = await firstScroll.evaluate(() => scrollY);
  await firstScroll.reload({ waitUntil: 'domcontentloaded' });
  await firstScroll.waitForFunction(() => document.documentElement.classList.contains('hasOrbit'));
  assert(
    !(await firstScroll.evaluate(() => document.documentElement.classList.contains('arriving'))),
    'La recarga no repite la intro',
  );
  assert(
    Math.abs((await firstScroll.evaluate(() => scrollY)) - proyectosY) < 5,
    'La recarga restaura la posición sin intro',
  );
  await firstScroll.close();
  console.log('OK primer gesto en visita nueva y recarga');
  const page = await openPage({ viewport: { width: 1366, height: 768 } });
  await page.addInitScript(() => {
    window.introSeen = false;
    new MutationObserver((records) => {
      if (
        records.some(
          (r) =>
            r.target === document.documentElement &&
            (r.target.classList.contains('arriving') || r.oldValue?.split(' ').includes('arriving')),
        )
      )
        window.introSeen = true;
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
      attributeOldValue: true,
    });
  });
  await page.goto(base + '/#inicio');
  assert(await page.evaluate(() => window.introSeen), 'Una visita nueva conserva la entrada');
  await page.keyboard.press('Escape');
  await page.locator('#contacto').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  const previousY = await page.evaluate(() => scrollY);
  await page.evaluate(() => { window.introSeen = false; });
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert(!(await page.evaluate(() => window.introSeen)), 'La recarga no repite la intro');
  await page.waitForFunction((y) => Math.abs(scrollY - y) < 1, previousY);
  assert(
    Math.abs((await page.evaluate(() => scrollY)) - previousY) < 5,
    'Se conserva la posición de lectura',
  );
  assert(!(await page.locator('#initials').isVisible()));
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.reload();
  await page.waitForFunction(() => !document.documentElement.classList.contains('arriving'));
  await page.close();
  console.log('OK recarga con #inicio en Contacto');
  const reloadPage = await openPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  reloadPage.on('pageerror', (err) => errors.push(err.message));
  const cdp = await reloadPage.context().newCDPSession(reloadPage);
  await reloadPage.goto(base + '/?lite');
  await reloadPage.keyboard.press('Escape');
  for (const mode of ['normal', 'sin caché', 'dirección escrita']) {
    for (const id of ['inicio', 'servicios', 'proyectos', 'nosotros', 'blog', 'contacto']) {
      const before = await reloadPage.evaluate(
        ({ id, typed }) => {
          // Una URL sin fragmento también debe recordar la sección leída con la rueda.
          history.replaceState(null, '', location.pathname + location.search + (typed ? '' : '#' + id));
          const section = document.getElementById(id);
          scrollBy({ top: section.getBoundingClientRect().top + 34, behavior: 'instant' });
          return {
            url: location.href,
            offset: section.getBoundingClientRect().top,
            length: history.length,
          };
        },
        { id, typed: mode === 'dirección escrita' },
      );
      if (mode === 'normal') await reloadPage.reload({ waitUntil: 'domcontentloaded' });
      else
        await Promise.all([
          reloadPage.waitForNavigation({ waitUntil: 'domcontentloaded' }),
          mode === 'sin caché'
            ? cdp.send('Page.reload', { ignoreCache: true })
            : cdp.send('Page.navigate', { url: before.url, transitionType: 'typed' }),
        ]);
      await reloadPage.waitForFunction(() => document.documentElement.classList.contains('hasOrbit'));
      assert(!(await reloadPage.locator('#initials').isVisible()));
      const started = await reloadPage.evaluate(() => performance.now());
      assert(
        !(await reloadPage.evaluate(() => document.documentElement.classList.contains('arriving'))),
        'La recarga no repite la intro',
      );
      await reloadPage.waitForFunction(
        ({ id, offset }) =>
          Math.abs(document.getElementById(id).getBoundingClientRect().top - offset) < 1,
        { id, offset: before.offset },
      );
      // El redondeo puede alcanzar el píxel final antes de que termine el recorrido.
      await reloadPage.waitForFunction(() => history.scrollRestoration === 'auto');
      const after = await reloadPage.evaluate(
        (id) => ({
          time: performance.now(),
          url: location.href,
          offset: document.getElementById(id).getBoundingClientRect().top,
          length: history.length,
          active: document.querySelector('#nav [aria-current]')?.hash,
        }),
        id,
      );
      assert(after.time - started < 2000, `Restauración lenta sin intro: ${mode}, ${id}`);
      assert.equal(after.url, before.url);
      assert(
        Math.abs(after.offset - before.offset) < 5,
        `${mode}, ${id}: ${after.offset} frente a ${before.offset}`,
      );
      if (mode !== 'dirección escrita') assert.equal(after.length, before.length);
      await reloadPage.waitForFunction(
        (id) => document.querySelector('#nav [aria-current]')?.hash === '#' + id,
        id,
      );
    }
    console.log(`OK seis secciones: ${mode}`);
  }
  assert.deepEqual(errors, []);
  await reloadPage.close();
}

export async function testMotion(openPage, base) {
  for (const [width, height] of [
    [390, 844],
    [1366, 768],
  ]) {
    const view = await openPage({ viewport: { width, height } });
    await view.goto(base + '/#inicio', { waitUntil: 'networkidle' });
    await view.keyboard.press('Escape');
    const card = view.locator('.story').first();
    for (const selector of ['#blog .intro', '.story', '.project .cover']) {
      const target = view.locator(selector).first();
      const values = [];
      for (const fraction of [0.96, 0.82, 0.54, 0.82, 0.96]) {
        values.push(
          await target.evaluate(async (el, fraction) => {
            const anchor = el.closest('.project') || el;
            const shift = parseFloat(getComputedStyle(anchor).translate.split(' ')[1]) || 0;
            scrollBy({
              top: anchor.getBoundingClientRect().top - shift - innerHeight * fraction,
              behavior: 'instant',
            });
            await new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))),
            );
            return Number(getComputedStyle(el).opacity);
          }, fraction),
        );
      }
      const [a, b, c, d, e] = values;
      assert(
        a < b && b < c && c === 1 && Math.abs(b - d) < 0.03 && Math.abs(a - e) < 0.03,
        selector + ' ' + width + ' ' + values,
      );
    }
    const software = view.locator('#svc1');
    await view
      .locator('#serviceNav')
      .evaluate((el) => scrollBy({ top: el.getBoundingClientRect().top - 100, behavior: 'instant' }));
    assert(await software.locator('.showService').isVisible());
    await software.focus();
    await view.keyboard.press('Enter');
    assert.equal(await software.getAttribute('aria-expanded'), 'true');
    assert(await software.locator('.hideService').isVisible());
    assert(await view.locator('#explain1').isVisible());
    await view.waitForFunction(() => document.querySelector('#explain1').getAnimations().length === 0);
    await view.keyboard.press('Space');
    assert.equal(await software.getAttribute('aria-expanded'), 'false');
    await view.locator('#svc2 .showService').click();
    assert(await view.locator('#explain2').isVisible());
    await view.waitForFunction(() => document.querySelector('#explain2').getAnimations().length === 0);
    const steps = view.locator('.steps li');
    assert.equal(await steps.count(), 3);
    const sampleStep = (index, fraction) =>
      steps.nth(index).evaluate(async (row, fraction) => {
        scrollBy({ top: row.getBoundingClientRect().top - innerHeight * fraction, behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        await Promise.all(
          row.parentElement.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})),
        );
        return Array.from(row.parentElement.children, (li) => {
          const number = li.querySelector('span');
          const style = getComputedStyle(number);
          return {
            light: +getComputedStyle(number, '::before').opacity,
            dot: +style.opacity,
            color: style.color,
            copy: +getComputedStyle(li.querySelector('div')).opacity,
          };
        });
      }, fraction);
    for (const index of [0, 1, 2]) {
      const start = 0.84 - index * 0.055;
      const samples = [];
      for (const offset of [0, 0.06, 0.14, 0.22, 0.31, 0.14, 0]) {
        const states = await sampleStep(index, start - offset);
        const current = states[index];
        assert.equal(current.dot, 1, 'El círculo permanece visible');
        if (offset <= 0.14 && index < 2) assert.equal(states[index + 1].copy, 0);
        samples.push(current);
      }
      const [dim, early, mid, late, full, back, rest] = samples;
      assert(dim.light < 0.01 && dim.copy === 0);
      assert(
        dim.light < early.light &&
          early.light < mid.light &&
          mid.light < late.light &&
          late.light < full.light,
      );
      assert(early.copy < mid.copy && mid.copy < late.copy && late.copy < full.copy);
      assert.notEqual(dim.color, full.color);
      assert.equal(full.light, 1);
      assert.equal(full.copy, 1);
      assert(Math.abs(mid.light - back.light) < 0.02 && Math.abs(rest.light - dim.light) < 0.02);
    }
    await view.emulateMedia({ reducedMotion: 'reduce' });
    await view.reload({ waitUntil: 'networkidle' });
    assert((await sampleStep(0, 0.9)).every((s) => s.light === 1 && s.copy === 1));
    await card.scrollIntoViewIfNeeded();
    assert(
      await card.evaluate((el) => getComputedStyle(el).opacity === '1' && !el.getAnimations().length),
    );
    await view.close();
    console.log(`OK ritmo, desplazamiento y movimiento reducido a ${width}px`);
  }
}
