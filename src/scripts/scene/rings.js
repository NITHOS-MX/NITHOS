/** Los dos anillos se componen de arcos iluminados, polvo en órbita y seis destellos. */
import { clamp, cos, easeBetween, PI, sin } from '../math.js';
import { star } from './canvas.js';
import {
  RING_ANGLES, RING_RADII, TRAIL_STAR, projectRing, ringShade, starAngle,
} from './camera.js';

// Cada trazo indica desplazamiento radial, ancho en píxeles, color y ancho relativo opcional.
const STROKES = [
  [
    [0, 0, '#1838ac2b', 0.09],
    [0, 0, '#235ff951', 0.047],
    [-0.016, 2, '#548cffab'],
    [-0.041, 0.6, '#a0d7ffc9'],
    [0.008, 1.35, '#9cd5ffb0'],
    [0.028, 0.9, '#5ca0ff86'],
    [0.051, 0.9, '#548dff74'],
    [-0.066, 0.5, '#8caaff54'],
  ],
  [
    [0, 1.2, '#b9d5ffbb'],
    [-0.017, 0.55, '#7ca1dc84'],
    [0.026, 0.5, '#b0cbf963'],
    [0, 5, '#4471ea13'],
  ],
];

const SEGMENTS = 32;
const ATTRACTION_RADIUS_SQUARED = 140 ** 2;

function drawHalfRing(context, pose, ring, index, front, opacity) {
  const baseRadius = pose.r * RING_RADII[index];
  const startAngle = front ? 0 : PI;
  context.save();
  context.translate(pose.cx, pose.cy);
  context.rotate(ring.angle);
  context.globalCompositeOperation = 'lighter';
  for (const [offset, width, color, relativeWidth] of STROKES[index]) {
    const radius = baseRadius + offset * pose.r;
    context.lineWidth = relativeWidth ? pose.r * relativeWidth : width;
    context.strokeStyle = color;

    function strokeArc(from, to, shade) {
      context.globalAlpha = opacity * shade;
      context.beginPath();
      // El pequeño solape disimula costuras entre tramos vecinos.
      context.ellipse(
        0, 0, radius, radius * ring.height, 0,
        startAngle + from * PI / SEGMENTS, startAngle + to * PI / SEGMENTS + 0.0008,
      );
      context.stroke();
    }

    // Los tramos contiguos con la misma luz se trazan como un solo arco.
    let start = 0;
    let previousShade;
    for (let segment = 0; segment < SEGMENTS; segment++) {
      const angle = startAngle + (PI * (segment + 0.5)) / SEGMENTS;
      const point = projectRing(pose, ring, radius / pose.r, angle);
      const shade = ringShade((point.x - pose.cx) / pose.r, (point.y - pose.cy) / pose.r, point.z);
      if (segment && shade !== previousShade) {
        strokeArc(start, segment, previousShade);
        start = segment;
      }
      previousShade = shade;
    }
    strokeArc(start, SEGMENTS, previousShade);
  }
  context.restore();
}

function drawDust(rear, front, state, pose, rings, dust, opacity, planetOpacity) {
  const { time, compact, lowDetail, heroProgress, cameraOverride, cursorX, cursorY } = state;
  const stride = lowDetail ? 6 : compact ? 4 : 2;
  const scrollRotation = easeBetween(heroProgress, 0, 0.53) * 0.8;
  const introScale = cameraOverride ? clamp(pose.r / 95, 0.4, 1) : 1;
  const attract = cursorX > 0 && !state.paused && heroProgress < 0.15 && !cameraOverride;
  rear.globalCompositeOperation = front.globalCompositeOperation = 'lighter';
  for (let index = 0; index < dust.length; index += stride) {
    const grain = dust[index];
    const ring = rings[grain.silver ? 1 : 0];
    const angle = grain.angle + time * grain.rate + pose.swing + scrollRotation;
    // Misma proyección que projectRing. Conservamos coordenadas normalizadas para
    // la sombra y evitamos crear miles de objetos transitorios por fotograma.
    const horizontal = grain.radius * cos(angle);
    const vertical = grain.radius * sin(angle);
    const dx = horizontal * ring.cosine - vertical * ring.height * ring.sine;
    const dy = horizontal * ring.sine + vertical * ring.height * ring.cosine;
    const depth = vertical * ring.depth;
    if (depth < 0 && dx * dx + dy * dy < 0.995 && planetOpacity > 0.99) continue;

    const context = depth < 0 ? rear : front;
    const size = grain.size * (compact ? 0.87 : 1) * introScale;
    context.fillStyle = grain.color;
    context.globalAlpha = opacity * grain.opacity * ringShade(dx, dy, depth);
    let x = pose.cx + pose.r * dx;
    let y = pose.cy + pose.r * dy;
    if (attract) {
      const toCursorX = cursorX - x;
      const toCursorY = cursorY - y;
      const squaredDistance = toCursorX * toCursorX + toCursorY * toCursorY;
      if (squaredDistance < ATTRACTION_RADIUS_SQUARED) {
        const strength = 0.41 * (1 - squaredDistance / ATTRACTION_RADIUS_SQUARED) ** 2;
        x += strength * toCursorX;
        y += strength * toCursorY;
      }
    }
    if (index % 463 === 0 && grain.opacity > 0.44) star(context, x, y, size * 1.18);
    else context.fillRect(x, y, size, size);
  }
  rear.globalCompositeOperation = front.globalCompositeOperation = 'source-over';
  rear.globalAlpha = front.globalAlpha = 1;
}

function drawHighlights(front, state, pose, rings, opacity) {
  for (let index = 0; index < RING_ANGLES.length; index++) {
    const angle = starAngle(index, state.time, pose.swing);
    const ringIndex = index === 5 ? 1 : 0;
    const point = projectRing(pose, rings[ringIndex], RING_RADII[ringIndex], angle);
    const dx = (point.x - pose.cx) / pose.r;
    const dy = (point.y - pose.cy) / pose.r;
    if (point.z < 0 && dx * dx + dy * dy < 1) continue;
    const size = index === TRAIL_STAR ? 6.1 : 3.25 + 1.17 * sin(index);
    const flicker = 0.89 + 0.1 * sin(state.time * 1.42 + index);
    front.save();
    front.globalAlpha = opacity * ringShade(dx, dy, point.z) * flicker;
    star(front, point.x, point.y, size * (state.compact ? 0.79 : 1) * clamp(pose.r / 100, 0.18, 1));
    front.restore();
  }
}

/** La esfera queda entre rear y front en el HTML. Cada mitad se oculta de forma natural. */
export function drawRings(rear, front, state, pose, rings, dust, planetOpacity) {
  const introOpacity = state.cameraOverride ? 0.71 + 0.29 * easeBetween(pose.r, 21, 104) : 1;
  const opacity = (1 - easeBetween(state.heroProgress, 0.16, 0.81)) * introOpacity;
  if (opacity <= 0) return;
  for (let index = 0; index < rings.length; index++) {
    drawHalfRing(rear, pose, rings[index], index, false, opacity);
    drawHalfRing(front, pose, rings[index], index, true, opacity);
  }
  drawDust(rear, front, state, pose, rings, dust, opacity, planetOpacity);
  if (opacity > 0.03) drawHighlights(front, state, pose, rings, opacity);
}
