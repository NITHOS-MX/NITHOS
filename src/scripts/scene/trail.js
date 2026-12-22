/** La luz conecta el anillo con la estrella de Servicios siguiendo el Cerro de la Silla. */
import { ridgeHeight } from '../geometry.js';
import { clamp, easeBetween, lerp, PI, sin } from '../math.js';
import { RING_RADII, TRAIL_STAR, projectRing, starAngle } from './camera.js';
import { star } from './canvas.js';

const RIDGE_START = 489;
const RIDGE_END = -393;
const RIDGE_STEP = 2;
const GLOW_STROKES = [
  ['#175bff', 14, 0.1],
  ['#438cff', 4, 0.36],
  ['#b7eaff', 1.35, 0.98],
];

/** El perfil original se dibujó desde (−494, 238). La foto se escala en ambos ejes. */
function projectRidge(state, x) {
  return [
    state.ridgeLeft + (x + 494) * state.ridgeScaleX,
    state.ridgeTop + (ridgeHeight(x) - 238) * state.ridgeScaleY,
  ];
}

function drawApproach(context, origin, x, y, arcHeight, approach, crossing) {
  context.beginPath();
  for (let step = 0; step <= 44; step++) {
    const progress = (approach * step) / 44;
    context.lineTo(
      lerp(origin.x, x, progress) + arcHeight * sin(progress * PI),
      lerp(origin.y, y, progress),
    );
  }
  context.lineWidth = 1;
  context.strokeStyle = '#acd6ff';
  context.globalAlpha = approach * 0.6 * (1 - easeBetween(crossing, 0, 0.26));
  context.stroke();
}

function drawRidge(context, points, count, tip, crossing, fade, particles) {
  context.beginPath();
  for (let index = 0; index < count; index++) context.lineTo(...points[index]);
  context.lineTo(...tip);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  for (const [color, width, opacity] of GLOW_STROKES) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.globalAlpha = opacity * (1 - fade);
    context.stroke();
  }
  const dustCount = Math.floor(260 * crossing);
  for (let index = 0; index < dustCount; index++) {
    const [position, dispersion, brightness, size] = particles[index];
    const sample = Math.floor((count + 1) * position);
    const [x, y] = sample < count ? points[sample] : tip;
    context.globalAlpha = 0.63 * (1 - fade) * size;
    context.fillStyle = brightness > 0.1 ? '#6bb7ff' : '#a1e2ff';
    context.fillRect(x + 6 * size, y + (dispersion - 0.5) * 42 * (0.23 + brightness), 1 + size, 1 + size);
  }
}

export function createTrail(state, particles) {
  // Solo el extremo iluminado cambia con el scroll. El resto se proyecta una vez
  // por tamaño de pantalla, hasta 441 muestras que se reutilizan en ambos sentidos.
  let points = [];
  let geometry;
  function prepareRidge() {
    const { ridgeLeft, ridgeTop, ridgeScaleX, ridgeScaleY } = state;
    if (geometry && geometry.ridgeLeft === ridgeLeft && geometry.ridgeTop === ridgeTop
        && geometry.ridgeScaleX === ridgeScaleX && geometry.ridgeScaleY === ridgeScaleY) return;
    geometry = { ridgeLeft, ridgeTop, ridgeScaleX, ridgeScaleY };
    points = [];
    for (let x = RIDGE_START; x > RIDGE_END; x -= RIDGE_STEP) points.push(projectRidge(state, x));
  }

  return function drawTrail(context, pose, ring) {
    const { heroProgress, heroWidth, planetRadius, serviceX, serviceY } = state;
    if (state.paused || state.cameraOverride || heroProgress <= 0.002) return;
    // Las fases se solapan para que la estrella nunca desaparezca entre tramos.
    const approach = easeBetween(heroProgress, 0.025, 0.241);
    const crossing = easeBetween(heroProgress, 0.226, 0.662);
    const descent = easeBetween(heroProgress, 0.648, 0.951);
    const fade = easeBetween(heroProgress, 0.57, 0.95);
    const angle = starAngle(TRAIL_STAR, state.time, pose.swing);
    const origin = projectRing(pose, ring, RING_RADII[0], angle);
    const end = clamp((serviceX + heroWidth * 0.11 - state.ridgeLeft) / state.ridgeScaleX - 494, RIDGE_END, 200);
    const current = lerp(RIDGE_START, end, crossing);
    const tip = projectRidge(state, current);
    const [x, y] = tip;
    const arcHeight = planetRadius * 0.32;
    let starX = lerp(origin.x, x, approach) + arcHeight * sin(approach * PI);
    let starY = lerp(origin.y, y, approach);

    context.save();
    context.globalCompositeOperation = 'lighter';
    if (approach > 0.001 && crossing < 0.26) {
      drawApproach(context, origin, x, y, arcHeight, approach, crossing);
    }
    if (crossing > 0.001) {
      prepareRidge();
      const count = Math.ceil((RIDGE_START - current) / RIDGE_STEP);
      drawRidge(context, points, count, tip, crossing, fade, particles);
    }
    if (descent > 0) {
      context.beginPath();
      for (let step = 0; step <= 60; step++) {
        const progress = (descent * step) / 60;
        starX = lerp(x, serviceX, progress) - heroWidth * 0.045 * sin(PI * progress);
        starY = lerp(y, serviceY, progress * progress * (2 - progress));
        context.lineTo(starX, starY);
      }
      context.globalAlpha = 0.55 * (1 - easeBetween(descent, 0.57, 0.988));
      context.lineWidth = 1;
      context.strokeStyle = '#94c6ff';
      context.stroke();
    }
    context.globalAlpha = easeBetween(heroProgress, 0.005, 0.081) * (1 - easeBetween(heroProgress, 0.892, 0.985));
    star(context, starX, starY, state.compact ? 5.4 : 8);
    context.restore();
  };
}
