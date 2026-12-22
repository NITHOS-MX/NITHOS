import assert from 'node:assert/strict';

// Recorrer la zona en una página nueva. El segundo paso por sí solo no detecta
// el trabajo que se hace la primera vez que entra la tarjeta de la demo.
export async function testProjectScroll(openPage, base) {
  const results = [];
  for (const [width, height, dpr] of [
    [1366, 768, 1],
    [390, 844, 2],
    [1920, 1080, 1],
  ]) {
    const page = await openPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      hasTouch: width === 390,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !document.documentElement.classList.contains('arriving'));
      const runs = await page.evaluate(async () => {
        const projects = document.querySelector('#proyectos');
        const item = projects.querySelector('.routes');
        const art = document.querySelector('#sampleArt');
        const y = (el) => el.getBoundingClientRect().top + scrollY;
        const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
        await document.fonts.ready;
        const start = Math.round(y(projects) - innerHeight * 1.05);
        const end = Math.round(y(item) - innerHeight * 0.16);
        const original = y(projects);
        for (let i = 1; i <= 42; i++) {
          scrollTo(0, Math.round((start * i) / 42));
          await next();
        }
        await new Promise((resolve) => setTimeout(resolve, 270));
        const runs = [];
        for (const down of [true, false, true]) {
          let last = await next(),
            drift = 0;
          const frames = [],
            entry = [];
          for (let i = 1; i <= 52; i++) {
            const target = Math.round(start + ((end - start) * (down ? i : 52 - i)) / 52);
            scrollTo(0, target);
            const now = await next();
            const delta = Math.round(now - last);
            last = now;
            frames.push(delta);
            const distance = art.getBoundingClientRect().top - innerHeight;
            if (Math.abs(distance) < 140) entry.push(delta);
            drift = Math.max(drift, Math.abs(scrollY - target), Math.abs(y(projects) - original));
          }
          frames.sort((a, b) => b - a);
          runs.push({ p95: frames[2], peak: frames[0], mapPeak: Math.max(...entry), drift });
        }
        return runs;
      });
      for (const [i, run] of runs.entries()) {
        assert(run.drift <= 1, 'La página se movió fuera del recorrido solicitado');
        assert(run.mapPeak > 0, 'La prueba no cruzó la miniatura');
        results.push({ width, pass: ['primera bajada', 'subida', 'segunda bajada'][i], ...run });
      }
      assert(await page.locator('#sampleArt').evaluate((el) => el.complete && el.naturalWidth > 0));
      // Un gesto nativo también debe mover la página, sin volver al ancla anterior.
      const before = await page.evaluate(() => scrollY);
      if (width === 390) {
        const session = await page.context().newCDPSession(page);
        const touch = (type, y) =>
          session.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: y ? [{ x: 150, y }] : [],
          });
        await touch('touchStart', 180);
        for (let y = 205; y <= 680; y += 25) {
          await touch('touchMove', y);
          await page.waitForTimeout(30);
        }
        await page.waitForTimeout(120);
        await touch('touchEnd');
      } else {
        for (let i = 0; i < 10; i++) {
          await page.mouse.wheel(0, -72);
          await page.waitForTimeout(40);
        }
      }
      await page.waitForFunction((y) => scrollY < y - 400, before);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.table(results);
  // Registrar el coste total por separado para no confundir una pausa de
  // arranque con un bloqueo localizado al entrar el mapa.
  for (const r of results) {
    assert(r.mapPeak < 200, `Pausa de ${r.mapPeak} ms en la miniatura a ${r.width}px (${r.pass})`);
  }
}
