import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  initialOrders,
  createShipment,
  exceedsLimit,
  toggleRoute,
  joinSchedules,
  summarizeSales,
} from '../src/scripts/shipments.js';
import { introTimeline, introCamera, advanceOrbit, orbitSpeed } from '../src/scripts/geometry.js';
import { contactProgress } from '../src/scripts/hands.js';
import { createRoutes } from '../src/scripts/routes.js';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const ids = ['inicio', 'servicios', 'proyectos', 'nosotros', 'blog', 'contacto'];
test('Las manos siguen la posición del lienzo en ambos sentidos', () => {
  assert.deepEqual(
    [1000, 625, 300, 0, 625, 950].map((top) => contactProgress(top, 1000)),
    [0, 0.5, 1, 1, 0.5, 0],
  );
});
test('La cámara llega a la pose normal y la órbita avanza igual a 30 y 60 Hz', () => {
  const pose = { cx: 850, cy: 300, r: 180, a: -0.403, depth: 0.314 };
  const end = introCamera(introTimeline(2.7), { x: 400, y: 200, r: 46 }, pose, false);
  for (const key of Object.keys(pose)) assert(Math.abs(end[key] - pose[key]) < 1e-8);
  for (const fps of [30, 60]) {
    let angle = 0,
      speed = orbitSpeed;
    for (let i = 0; i < fps; i++) [angle, speed] = advanceOrbit(angle, speed, 1 / fps);
    assert(Math.abs(angle - orbitSpeed) < 1e-8);
  }
});
test('Secciones, anclas, identificadores únicos y diálogos accesibles', () => {
  assert.deepEqual(
    [...html.matchAll(/<section id="([^"]+)"/g)].map((match) => match[1]),
    ids,
  );
  const identifiers = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(identifiers).size, identifiers.length);
  for (const [, target] of html.matchAll(/(?:href="#|aria-controls="|aria-labelledby=")([^"]+)"/g))
    assert(identifiers.includes(target), `Falta el destino ${target}`);
  assert.equal((html.match(/<dialog\b/g) || []).length, 6);
  assert(!html.includes('/scripts/nithos.js'));
});
test('Umbrales estrictos, entregas completadas y escenarios reversibles', () => {
  const orders = initialOrders.map(createShipment);
  assert.deepEqual(
    [5, 15, 30].map((limit) => orders.filter((order) => exceedsLimit(order, limit)).length),
    [2, 1, 0],
  );
  const order = orders[3];
  for (const [change, delay] of [
    ['traffic', 25],
    ['alternate', 15],
    ['alternate', 25],
    ['traffic', 10],
  ]) {
    toggleRoute(order, change);
    assert.equal(order.late, delay);
  }
  assert.throws(() => toggleRoute(order, 'otra'), RangeError);
  const completed = orders.find((order) => order.done);
  toggleRoute(completed, 'traffic');
  assert.equal(completed.traffic, false);
});
test('Datos incompletos o duplicados no se unen silenciosamente', () => {
  assert.throws(() => joinSchedules([['1']], []), /Falta/);
  assert.throws(() => joinSchedules([], [['1'], ['1']]), /duplicado/);
  assert.deepEqual(summarizeSales(['a', 'b', 'a']), { total: 3, unicas: 2, repetidos: ['a'] });
});
test('La coreografía conserva sus puntos de entrada y llegada', () => {
  assert.equal(introTimeline(1.04).word, 1);
  assert.equal(introTimeline(1.46).word, 0);
  assert.equal(introTimeline(1.1).camera, 0);
  assert.equal(introTimeline(1.67).page, 0);
  assert.equal(introTimeline(2.27).page, 1);
  assert.equal(introTimeline(2.7).camera, 1);
});
test('La interpolación del mapa conserva origen y destino', () => {
  const { standardRoutes, pointOnRoute } = createRoutes();
  for (const points of standardRoutes) {
    assert.deepEqual(pointOnRoute(points, 0).slice(0, 2), points[0]);
    pointOnRoute(points, 1)
      .slice(0, 2)
      .forEach((coord, index) => assert(Math.abs(coord - points.at(-1)[index]) < 1e-8));
  }
});
