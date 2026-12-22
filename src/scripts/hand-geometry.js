/** Construcción 3D de la nube de puntos. Se ejecuta una vez por mano. */
import { createRandom, PI, sin, cos } from './math.js';
import { handPaths } from './hand-paths.js';

const STEPS_PER_SEGMENT = 96;
const PALM = 4;
const GRID_WIDTH = 920;
const GRID_HEIGHT = 520;
const VERTICAL_ORIGIN = 270;

// Todas las curvas usan las mismas 101 muestras del semicírculo visible.
// Calcularlas una sola vez evita tres operaciones costosas por candidato.
const crossSection = Array.from({ length: 101 }, (_, index) => {
  const angle = (PI * index) / 100;
  const lateral = cos(angle);
  return { lateral, depth: sin(angle), edge: Math.pow(Math.abs(lateral), 6) };
});

/** Spline de Catmull-Rom. Interpolamos posición y radios con la misma curva.
 * Los vecinos externos fijan las tangentes de entrada y salida del tramo.
 */
function samplePath(path, position) {
  const index = Math.floor(position);
  const fraction = position - index;
  const previous = path[Math.max(0, index - 1)];
  const start = path[index];
  const end = path[index + 1];
  const next = path[Math.min(index + 2, path.length - 1)];
  return [0, 1, 2, 3, 4].map((axis) => {
    // Un solo radio indica una sección circular.
    const a = previous[axis] ?? previous[3];
    const b = start[axis] ?? start[3];
    const c = end[axis] ?? end[3];
    const d = next[axis] ?? next[3];
    return (
      b +
      fraction *
        0.5 *
        (c - a + fraction * (2 * a - 5 * b + 4 * c - d + fraction * (-a + 3 * b - 3 * c + d)))
    );
  });
}

export function createHandBuilder(side) {
  const paths = handPaths[side];
  const random = createRandom(53177 + side * 231);
  const depthBuffer = new Int16Array(GRID_WIDTH * GRID_HEIGHT).fill(-1000);
  const candidates = [];
  const particles = [];
  let pathIndex = 0;
  let step = 1;
  let filterIndex = 0;

  function addSlice(path, position) {
    const [centerX, centerY, centerZ, width, thickness] = samplePath(path, position);
    const before = samplePath(path, position - 0.004);
    const after = samplePath(path, position + 0.004);
    const tangent = Math.atan2(after[1] - before[1], after[0] - before[0]);
    const normalX = -sin(tangent);
    const normalY = cos(tangent);
    const density = pathIndex === PALM ? 0.86 : 0.245;
    for (const { lateral, depth, edge } of crossSection) {
      const x = centerX + normalX * width * lateral;
      const y = centerY + normalY * width * lateral;
      const z = centerZ + thickness * depth;
      const cell = (Math.round(y) + VERTICAL_ORIGIN) * GRID_WIDTH + Math.round(x);
      if (cell < 0 || x > 908) continue;
      if (depthBuffer[cell] < z) depthBuffer[cell] = Math.ceil(z);
      // Mantener más muestras en los bordes vuelve reconocibles los dedos.
      if (random() > (0.167 + 0.17 * edge) * density) continue;
      candidates.push([
        x,
        y,
        z,
        pathIndex,
        edge,
        random(),
        random(),
        cell,
        position,
        lateral,
        normalX,
        normalY,
      ]);
    }
  }

  function filterPoint(candidate) {
    const [x, y, z, part, edge, brightness, noise, cell, position, lateral, normalX, normalY] =
      candidate;
    // Un margen de ocho unidades evita agujeros al cruzarse dos volúmenes.
    if (depthBuffer[cell] > z + 8) return;
    const band = 0.5 + 0.5 * sin(lateral * 17 + position * 2.6 + sin(x * 0.064) * 1.35 + z * 0.021);
    const texture = 0.64 + edge * 1.61 + Math.pow(band, 7) * 0.65;
    const light = Math.max(0.12, 0.59 - 0.28 * normalY * lateral - 0.18 * normalX * lateral);
    const variation = 0.68 + 0.19 * sin(x * 0.059 + y * 0.084 + part) + 0.13 * cos(x * 0.14 - y * 0.062);
    const floating = noise < 0.072;
    const scatter = floating ? 5 + random() ** 3 * 32 : 0;
    const fade = Math.min(1, Math.max(0.03, (704 - x) / 320));
    const opacity =
      light * texture * variation * (0.47 + brightness ** 2 * 1.43) * (floating ? 0.29 : 1) * fade;
    if (opacity < 0.045) return;
    particles.push([
      x + (random() - 0.5) * (scatter + 2),
      y + (random() - 0.5) * (scatter + 2),
      z + (random() - 0.5) * scatter,
      part,
      Math.min(1, opacity),
      brightness,
      random(),
    ]);
  }

  /**
   * Conservamos los índices entre turnos ociosos. Filtrar solo después de
   * completar el mapa de profundidad permite ocultar puntos de cualquier dedo.
   * @param {number} deadline Límite de performance.now() en milisegundos.
   * @returns {boolean} Indica si la mano está lista para proyectarse.
   */
  function paint(deadline) {
    while (pathIndex < paths.length) {
      if (performance.now() >= deadline) return false;
      const path = paths[pathIndex];
      if (step >= (path.length - 1) * STEPS_PER_SEGMENT) {
        pathIndex++;
        step = 1;
      } else {
        addSlice(path, step / STEPS_PER_SEGMENT);
        step++;
      }
    }
    while (filterIndex < candidates.length) {
      if (performance.now() >= deadline) return false;
      filterPoint(candidates[filterIndex++]);
    }
    return true;
  }

  return { paint, particles };
}
