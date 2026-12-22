import assert from 'node:assert/strict';

export async function exerciseExamples(page) {
  const loc = (selector) => page.locator(selector);
  const click = (selector) => loc(selector).click();
  const read = (selector) => loc(selector).innerText();
  async function open(index) {
    if ((await loc('#svc' + index).getAttribute('aria-expanded')) !== 'true')
      await click('#svc' + index);
    assert.equal(await loc('#mini [data-example]:visible').count(), 1);
    assert(await loc('#serviceVisual').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  }
  await open(1);
  assert.equal(await loc('[data-slot="09:00"]').getAttribute('aria-disabled'), 'true');
  await click('[data-slot="10:30"]');
  assert.match(await read('#appointmentStatus'), /10:30/);
  await loc('[data-slot="09:00"]').press('Enter');
  assert.match(await read('#appointmentStatus'), /10:30/);
  await click('[data-slot="12:00"]');
  assert.match(await read('[data-slot="10:30"]'), /Libre/);
  assert.match(await read('[data-slot="12:00"]'), /Ana/);
  await click('#releaseSlot');
  assert.match(await read('#availability'), /3 horarios libres/);

  await open(2);
  assert.match(await read('#reportSum'), /1,100/);
  await click('#cleanTickets');
  assert.match(await read('#reportSum'), /750/);
  assert.match(await read('#ledger .excluded'), /A02/);
  await click('#shifts button:last-child');
  assert.match(await read('#reportSum'), /1,310/);
  await click('#cleanTickets');
  assert.match(await read('#reportSum'), /890/);
  assert.match(await read('#ledger .excluded'), /B01/);
  await click('#cleanTickets');
  assert.equal(await loc('#ledger .excluded').count(), 0);

  await open(3);
  await click('#addUnit');
  await click('#sell');
  assert.match(await read('#shopState'), /101/);
  assert.equal(await read('#stockState'), '9 disponibles');
  assert.equal(await read('#dispatchState'), '3 por empacar');
  for (let i = 0; i < 3; i++) await click('#sell');
  assert(await loc('#sell').isDisabled());
  assert(await loc('#addUnit').isDisabled());
  assert.match(await read('#dispatchState'), /12 por empacar/);
  await click('#resetShop');
  assert.equal(await read('#stockState'), '12 disponibles');

  await open(0);
  for (const [n, cabin] of [
    [4, 'Encino'],
    [1, 'Pino'],
  ]) {
    await click('#party button:nth-child(' + n + ')');
    assert.match(await read('#cabinName'), new RegExp(cabin));
    await click('#visitCabin');
    await page.waitForFunction(() => document.activeElement.hasAttribute('data-cabin'));
    assert.equal(
      await loc('#website [data-cabin][aria-pressed="true"]').getAttribute('data-cabin'),
      cabin,
    );
    assert.match(await read('#cabinInfo'), new RegExp(cabin));
    await page.keyboard.press('Escape');
    assert(await loc('#visitCabin').evaluate((el) => el === document.activeElement));
  }
  await open(4);
  await loc('#workTask').selectOption({ index: 2 });
  await click('[data-minutes="60"]');
  assert.match(await read('#monthlyTime'), /20 horas/);
  assert.match(await read('#nextAction'), /ticket/);
  await click('#prepareAdvice');
  assert.equal(await loc('#theme').inputValue(), 'help');
  assert.match(await loc('#idea').inputValue(), /60 minutos.*ventas/);
  await loc('#idea').fill('Mi idea original');
  await click('#prepareAdvice');
  assert.equal(await loc('#idea').inputValue(), 'Mi idea original');
  await loc('#idea').fill('');
  await open(0);
}
