/** Generación determinista. La misma semilla conserva los destellos entre recargas. */
import { createRandom, TAU } from '../math.js';
import { RING_RADII } from './camera.js';

function dustColor(silver, brightness) {
  if (silver) return brightness > 0.4 ? '#fafdff' : '#afcafa';
  if (brightness > 0.66) return '#caeaff';
  return brightness > 0.18 ? '#69b5ff' : '#4272ff';
}

/**
 * Las otras escenas leen las cinco muestras de cada partícula como posición,
 * tamaño y factores de variación. El polvo orbital tiene además radio y velocidad.
 * Se generan una sola vez y en este orden para conservar la distribución original.
 */
export function createParticles() {
  const random = createRandom(117);
  const particles = Array.from({ length: 1180 }, () => [
    random(), random(), random() ** 5, random(), random(),
  ]);
  const ringDust = [];
  for (let index = 0; index < 8200; index++) {
    const silver = index >= 6500;
    const position = random() - 0.5;
    // Una franja estrecha y otra dispersa dan espesor a cada anillo.
    const spread = silver
      ? (random() < 0.77 ? 0.013 : 0.079)
      : (random() < 0.47 ? 0.075 : 0.225);
    const offset = position * spread;
    const radius = RING_RADII[silver ? 1 : 0] + offset;
    const brightness = random() ** 3;
    ringDust.push({
      radius,
      angle: random() * TAU,
      // La velocidad angular decrece como radio^(-3/2). Los granos interiores adelantan a los exteriores.
      rate: 0.134 * Math.pow(RING_RADII[0] / radius, 1.5),
      size: 0.46 + brightness * 1.23,
      silver,
      opacity: (0.2 + 0.78 * random()) * (Math.abs(offset) > 0.069 ? 0.65 : 1),
      color: dustColor(silver, brightness),
    });
  }
  return { particles, ringDust };
}
