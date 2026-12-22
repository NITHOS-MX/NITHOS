/** Contratos de los cálculos y catálogos que se pueden verificar sin abrir el navegador. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSceneState } from '../src/scripts/scene/state.js';
import { planetPose, ringPose, projectRing, RING_RADII } from '../src/scripts/scene/camera.js';
import { createParticles } from '../src/scripts/scene/particles.js';
import { createHandBuilder } from '../src/scripts/hand-geometry.js';
import { fitCanvas } from '../src/scripts/scene/canvas.js';
import {
  advanceOrbit,
  meteorAt,
  orbitSpeed,
  ridgeHeight,
  ridgePoints,
} from '../src/scripts/geometry.js';
import { validationMessage, buildDraft } from '../src/scripts/inquiry.js';
import { calculateSales, shifts } from '../src/scripts/sales.js';
import { createShipment, initialOrders, hasActiveAlert } from '../src/scripts/shipments.js';

const data = (name) =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');

test('Los dos anillos tienen una mitad frontal y una trasera alrededor del centro real', () => {
  const state = Object.assign(createSceneState(), {
    heroWidth: 1366,
    heroHeight: 768,
    planetRadius: 180,
    planetX: 800,
    planetY: 320,
  });
  const pose = planetPose(state, 0);
  assert.deepEqual([pose.cx, pose.cy, pose.r], [800, 320, 180]);
  for (const [index, radius] of RING_RADII.entries()) {
    const ring = ringPose(pose, index === 1);
    const front = projectRing(pose, ring, radius, Math.PI / 2);
    const rear = projectRing(pose, ring, radius, -Math.PI / 2);
    assert(front.z > 0 && rear.z < 0);
    assert(Math.abs(front.x + rear.x - 2 * pose.cx) < 1e-8);
    assert(Math.abs(front.y + rear.y - 2 * pose.cy) < 1e-8);
  }
  state.cameraOverride = { cx: 300, cy: 110, r: 60 };
  assert.equal(planetPose(state, 0).r, 60);
  assert.deepEqual(planetPose(state, 0, null), pose);
});

test('Semilla, cantidad de polvo y velocidad relativa de los anillos', () => {
  const first = createParticles();
  const second = createParticles();
  assert.equal(first.particles.length, 1180);
  assert.equal(first.ringDust.length, 8200);
  assert.equal(first.ringDust.filter((grain) => grain.silver).length, 1700);
  assert.deepEqual(first.particles[0], second.particles[0]);
  assert.deepEqual(first.ringDust.at(-1), second.ringDust.at(-1));
  assert(first.ringDust[0].rate > first.ringDust.at(-1).rate);
});

test('La pausa no invierte el tiempo y una espera larga no adelanta la órbita de golpe', () => {
  assert.deepEqual(advanceOrbit(1, orbitSpeed, -1), [1, orbitSpeed]);
  assert.deepEqual(advanceOrbit(1, 0.5, 300), advanceOrbit(1, 0.5, 0.16));
  assert.equal(meteorAt(1), null);
  assert(meteorAt(4.91).power > 0.99);
  assert.equal(meteorAt(4.91).i, meteorAt(68.91).i);
});

test('Interpolar el perfil del cerro conserva cada vértice y el punto medio entre dos muestras', () => {
  ridgePoints.forEach(([x, y], index) => {
    assert.equal(ridgeHeight(x), y);
    if (!index) return;
    const [leftX, leftY] = ridgePoints[index - 1];
    assert(leftX < x);
    assert(Math.abs(ridgeHeight((leftX + x) / 2) - (leftY + y) / 2) < 1e-8);
  });
});

test('La construcción de manos se puede pausar y reanudar sin variar la nube', () => {
  const onePass = createHandBuilder(0);
  const incremental = createHandBuilder(0);
  assert.equal(incremental.paint(0), false);
  assert.equal(onePass.paint(Infinity), true);
  incremental.paint(performance.now() + 2);
  assert.equal(incremental.paint(Infinity), true);
  assert(onePass.particles.length > 1000);
  assert.deepEqual(incremental.particles, onePass.particles);
});

test('Un lienzo de igual tamaño conserva sus píxeles y solo se redimensiona al cambiar la densidad', () => {
  const transforms = [];
  const canvas = {
    clientWidth: 145,
    clientHeight: 83,
    getContext: () => ({ setTransform: (...args) => transforms.push(args) }),
  };
  fitCanvas(canvas, 1.5);
  fitCanvas(canvas, 1.5);
  assert.deepEqual([canvas.width, canvas.height], [218, 125]);
  assert.deepEqual(transforms, [[1.5, 0, 0, 1.5, 0, 0]]);
  fitCanvas(canvas, 2);
  assert.equal(canvas.width, 290);
});

test('Revisión manual, límites exactos y pedidos entregados', () => {
  const delayed = initialOrders.map(createShipment).find((order) => order.late === 30);
  const reviewed = new Set();
  assert(hasActiveAlert(delayed, 15, false, reviewed));
  assert(!hasActiveAlert(delayed, 15, true, reviewed));
  reviewed.add(delayed.id);
  assert(hasActiveAlert(delayed, 15, true, reviewed));
  assert(!hasActiveAlert(delayed, 30, true, reviewed));
  assert(!hasActiveAlert({ ...delayed, done: true }, 5, true, reviewed));
});

test('Limpiar el corte descuenta repeticiones sin modificar las filas originales', () => {
  for (const [index, expected] of [750, 890].entries()) {
    const original = structuredClone(shifts[index]);
    const clean = calculateSales(shifts[index], true);
    assert.equal(clean.total, expected);
    assert.equal(clean.total + clean.excludedAmount, calculateSales(shifts[index], false).total);
    assert.equal(clean.rows.filter((row) => row.excluded).length, 1);
    assert.deepEqual(shifts[index], original);
  }
});

test('El borrador recorta espacios y omite datos vacíos sin interpretar HTML', () => {
  assert.equal(
    buildDraft({ idea: '  A & B <prueba>  ', email: ' ' }),
    'Hola, NITHOS.\n\nA & B <prueba>',
  );
  assert.match(
    buildDraft({ name: ' Ana ', idea: 'Web', budget: '5,000' }),
    /Soy Ana\.\n\nWeb\n\nPresupuesto en MXN · 5,000/,
  );
});

test('Validación de campos, separadores y longitudes en el formulario', () => {
  for (const id of ['who', 'theme', 'idea', 'email'])
    assert(validationMessage({ id, required: true, value: '  ' }));
  for (const [id, valid, invalid] of [
    ['budget', '$25,000.00', '2,50,00'],
    ['email', 'ana+web@example.invalid', 'ana@ejemplo'],
    ['phone', '+52 81 0000 0000', '1234567890123456'],
  ]) {
    assert.equal(validationMessage({ id, value: valid }), '');
    assert(validationMessage({ id, value: invalid }));
  }
});

test('Cada servicio une tarjeta, ejemplo y opción de contacto con la misma clave', () => {
  const services = data('services');
  assert.equal(new Set(services.map((service) => service.topic)).size, services.length);
  for (const [index, service] of services.entries()) {
    assert(html.includes(`id="svc${index}"`));
    assert(html.includes(`data-example="${service.topic}"`));
    assert(html.includes(`value="${service.topic}" data-example="${service.example}"`));
    assert(html.includes(`data-talk="${service.topic}"`));
  }
});

test('Cada artículo tiene una plantilla y un solo destino, cada demo abre su diálogo', () => {
  const topics = data('services').map((service) => service.topic);
  for (const article of data('articles')) {
    assert.equal(Number(Boolean(article.dialog)) + Number(Boolean(article.topic)), 1);
    assert(html.includes(`data-story="${article.id}"`));
    assert(html.includes(`id="story-${article.id}"`));
    if (article.dialog) assert(html.includes(`<dialog id="${article.dialog}"`));
    else assert(topics.includes(article.topic));
  }
  for (const { dialog, image } of data('projects')) {
    assert(html.includes(`<dialog id="${dialog}"`));
    assert(html.includes(`data-open="${dialog}"`));
    assert(html.includes(`src="${image}"`));
  }
});
