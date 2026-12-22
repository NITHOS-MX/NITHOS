/** Cielo fijo de la portada, meteoritos y polvo de las secciones inferiores. */
import { meteorAt } from '../geometry.js';
import { createRandom, easeBetween, sin, TAU } from '../math.js';
import { glow, resizeCanvas, star } from './canvas.js';

/** Solo se repinta al cambiar la geometría. La densidad deja respirar al texto. */
export function drawSky(canvas, state) {
  const { heroWidth, heroHeight, planetX, planetY, planetRadius, compact, pixelRatio } = state;
  const context = resizeCanvas(canvas, heroWidth, heroHeight, Math.min(pixelRatio, 1.68));
  const random = createRandom(9271);
  const count = Math.min(2270, Math.max(480, Math.round((heroWidth * heroHeight) / 570)));
  context.save();
  context.globalCompositeOperation = 'lighter';
  for (let index = 0; index < count; index++) {
    const x = random() * heroWidth;
    const y = random() * heroHeight;
    const tint = random();
    const brightness = random() ** 4;
    const density = compact
      ? easeBetween(y, planetY - planetRadius * 1.34, planetY - 0.9 * planetRadius)
      : easeBetween(x, 0.37 * heroWidth, 0.6 * heroWidth);
    const opacity = (0.18 + 0.62 * density) * (0.2 + 0.8 * random());
    const size = 0.24 + brightness * 0.72;
    if (density < 0.25 && index % 3) continue;

    context.globalAlpha = opacity;
    context.fillStyle = tint > 0.9 ? '#ffdfb5' : tint > 0.53 ? '#adcbff' : '#e2edff';
    context.beginPath();
    context.arc(x, y, size, 0, TAU);
    context.fill();
    if (brightness > 0.82 && opacity > 0.44) {
      glow(context, x, y, size * 5.6, tint > 0.86 ? '#ffe3c669' : '#77bdff88');
    }
  }

  // La suma de tres muestras concentra el polvo sobre una diagonal difusa.
  const dustCount = compact ? 1760 : 3900;
  for (let index = 0; index < dustCount; index++) {
    const offset = (random() - 0.5) * 4.2 * planetRadius;
    const x = planetX + offset;
    const y = planetY - 0.706 * offset + (random() + random() + random() - 1.5) * 0.86 * planetRadius;
    if (x < 0 || x >= heroWidth || y < 0 || y > heroHeight) continue;
    if (compact ? y < planetY - planetRadius * 1.09 : x < heroWidth * 0.42) continue;
    const size = 0.2 + random() * 0.86;
    context.globalAlpha = 0.05 + 0.29 * random();
    context.fillStyle = index % 10 ? '#81b1f7' : '#fff1dc';
    context.fillRect(x, y, size, size);
  }
  context.restore();
}

export function drawHeroStars(context, state, particles, opacity) {
  const { heroWidth, heroHeight, compact, driftX, driftY, time } = state;
  for (let index = 0; index < 24; index++) {
    const [horizontal, vertical, size, phase] = particles[index * 6 + 3];
    if (compact ? vertical < 0.43 : horizontal < 0.45) continue;
    const x = horizontal * heroWidth + driftX * 9;
    const y = vertical * heroHeight + driftY * 6;
    context.globalAlpha = opacity * (0.68 + 0.17 * sin(time * 0.64 + 20 * phase));
    star(context, x, y, 1.4 + 2 * size);
  }
  context.globalAlpha = opacity;
}

const METEOR_STREAKS = [[6, 0.067], [2.5, 0.29], [0.92, 0.96]];

/** meteorAt devuelve posiciones relativas. En móvil, la trayectoria evita los títulos. */
export function drawMeteor(context, state) {
  const meteor = meteorAt(state.time);
  if (!meteor || meteor.power < 0.008) return;
  const { heroWidth, heroHeight, planetY, planetRadius, compact } = state;
  const progress = meteor.f;
  let x = meteor.x * heroWidth;
  let y = meteor.y * heroHeight;
  let dx = meteor.dx * heroWidth;
  let dy = meteor.dy * heroHeight;
  if (compact) {
    const fromRight = meteor.i % 2 === 0;
    x = fromRight ? heroWidth * (0.997 - 0.39 * progress) : heroWidth * (0.016 + 0.315 * progress);
    y = planetY - planetRadius * (1.26 - 0.78 * progress);
    dx = heroWidth * (fromRight ? -0.39 : 0.315);
    dy = planetRadius * 0.78;
    if (y < planetY - planetRadius * 1.28 || y > planetY + planetRadius * 0.6) return;
  } else if (x < heroWidth * 0.46 && y > heroHeight * 0.21) {
    return;
  }
  const length = Math.min(Math.hypot(dx, dy) * 0.57, compact ? 94 : 206) * Math.min(1, progress * 6);
  const opacity = meteor.power * (compact ? 0.74 : 0.86) * context.globalAlpha;
  context.save();
  context.translate(x, y);
  context.rotate(Math.atan2(dy, dx));
  context.globalCompositeOperation = 'lighter';
  const streak = context.createLinearGradient(-length, 0, 0, 0);
  streak.addColorStop(0, '#4164d900');
  streak.addColorStop(0.48, '#608cf04b');
  streak.addColorStop(0.86, '#96cbffca');
  streak.addColorStop(1, '#fff9e9');
  context.fillStyle = streak;
  for (const [width, intensity] of METEOR_STREAKS) {
    context.globalAlpha = opacity * intensity;
    context.beginPath();
    context.moveTo(-length, 0);
    context.lineTo(0, -width * 0.54);
    context.lineTo(0, width * 0.54);
    context.fill();
  }
  context.globalAlpha = opacity;
  glow(context, 0, 0, 10, '#8abaffbe', 0.48);
  glow(context, 0, 0, 3.2, '#fff7e9ff');
  context.fillStyle = 'white';
  context.beginPath();
  context.arc(0, 0, 1.3, 0, TAU);
  context.fill();
  for (let index = 1; index <= 4; index++) {
    context.globalAlpha = opacity * (0.55 - index * 0.063);
    const offset = sin(8 * progress + index) * index * 0.84;
    context.fillRect(-length * (0.08 + index * 0.106), offset, 1.9, 0.92);
  }
  context.restore();
}

/** Las estrellas de fondo reaparecen por abajo al salir por arriba de la ventana. */
export function drawStars(canvas, state, particles, time) {
  const { heroWidth, heroHeight, heroTop, viewportHeight, lowDetail, compact } = state;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, heroWidth, viewportHeight);
  if (heroTop + heroHeight >= viewportHeight - 10) return;
  const count = lowDetail ? 88 : compact ? 131 : 253;
  const period = viewportHeight + 26;
  const offset = window.scrollY;
  context.save();
  context.globalCompositeOperation = 'lighter';
  for (let index = 0; index < count; index++) {
    const [horizontal, vertical, size, phase, brightness] = particles[index * 3];
    const x = horizontal * heroWidth + 14 * sin(phase * TAU + time * 0.16);
    const position = vertical * period - time * (0.82 + 2.42 * phase) - offset * (0.017 + 0.055 * size);
    const wrapped = position % period;
    const y = (wrapped < 0 ? wrapped + period : wrapped) - 13;
    const edge = x < 0.04 * heroWidth || x > heroWidth * 0.95;
    context.globalAlpha = (edge ? 0.74 : 0.47)
      * (0.7 + 0.27 * sin(time * 0.76 + phase * 14))
      * (0.45 + brightness * 0.6);
    if (index % 37 === 0) {
      star(context, x, y, 1.9 + phase * 0.83);
    } else {
      context.fillStyle = index % 5 ? '#86b4fc' : '#dbebff';
      context.fillRect(x, y, 0.55 + 1.21 * size, 0.6 + 1.2 * size);
    }
  }
  context.restore();
}
