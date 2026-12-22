/** Operaciones puras compartidas por el mapa y las animaciones. Los ángulos van en radianes. */
export const PI = Math.PI;
export const TAU = 2 * PI;
export const sin = Math.sin;
export const cos = Math.cos;

export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(value, max));
export const lerp = (from, to, progress) => from + (to - from) * progress;

/** Interpola entre dos límites distintos con velocidad nula al inicio y al final. */
export function easeBetween(value, start, end) {
  const progress = clamp((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}

/**
 * Devuelve un generador reproducible para que las partículas conserven su posición
 * al redimensionar o repetir la intro. Cada efecto avanza su propia secuencia.
 * @param {number} seed Entero positivo menor que 2147483647.
 * @returns {() => number} Siguiente muestra en el intervalo (0, 1).
 */
export function createRandom(seed) {
  return function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// Posiciones iniciales de las seis unidades de la demo, como fracción de su ruta.
const routeStarts = [0.46, 0.72, 0.98, 0.61, 0.91, 0.57];

export function routeProgress(index, shipment, seconds, paused, selectedIndex) {
  if (shipment.done) return 1;
  const offset = paused || index === selectedIndex
    ? 0
    : sin(seconds * 0.53 + index * 1.714) * 0.094;
  return clamp(routeStarts[index] + offset);
}
