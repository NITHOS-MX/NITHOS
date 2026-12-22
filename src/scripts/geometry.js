/** Geometría de Inicio. Este módulo calcula posiciones sin medir el DOM ni pintar el lienzo. */
import { clamp, easeBetween, PI, TAU } from './math.js';

// Una vuelta cada 64 segundos en reposo. El arrastre modifica la velocidad temporalmente.
export const orbitSpeed = TAU / 64;
const damping = 2.65;

/**
 * Integra el decaimiento exponencial de la velocidad extra que deja el arrastre.
 * Integrar el ángulo evita que la distancia recorrida dependa de la tasa de refresco.
 * @param {number} rotation Ángulo acumulado en radianes.
 * @param {number} speed Velocidad actual en radianes por segundo.
 * @param {number} elapsedSeconds Tiempo desde el último dibujo.
 * @returns {[number, number]} Ángulo y velocidad del nuevo fotograma.
 */
export function advanceOrbit(rotation, speed, elapsedSeconds) {
  const delta = clamp(elapsedSeconds, 0, 0.16);
  const decay = Math.exp(-delta * damping);
  const extraSpeed = speed - orbitSpeed;
  const angle = rotation + orbitSpeed * delta + (extraSpeed * (1 - decay)) / damping;
  return [angle, orbitSpeed + extraSpeed * decay];
}

/** Suaviza las muestras del puntero, que llegan a intervalos irregulares en milisegundos. */
export function dragVelocity(speed, deltaX, radius, elapsedMs) {
  const duration = Math.max(4, elapsedMs);
  const target = clamp(((deltaX / Math.max(1, radius)) * 1180) / duration, -3.6, 3.6);
  return speed + (target - speed) * (1 - Math.exp(-duration / 32));
}

// Inicio y duración en segundos. Posición y desplazamiento en fracciones del área de Inicio.
const meteorTracks = [
  { start: 4.25, duration: 1.32, x: 0.7, y: 0.17, dx: -0.254, dy: 0.177, intensity: 1 },
  { start: 15.5, duration: 1.1, x: 0.99, y: 0.14, dx: -0.182, dy: 0.14, intensity: 0.67 },
  { start: 28.75, duration: 1.52, x: 0.662, y: 0.115, dx: -0.213, dy: 0.187, intensity: 0.92 },
  { start: 39.7, duration: 0.97, x: 0.485, y: 0.146, dx: 0.166, dy: 0.085, intensity: 0.58 },
  { start: 55.05, duration: 1.29, x: 0.965, y: 0.62, dx: -0.21, dy: 0.196, intensity: 0.94 },
];

/** Devuelve el meteorito activo (i = índice, f = fracción de vuelo) o null entre vuelos. */
export function meteorAt(seconds) {
  const cycleTime = ((seconds % 64) + 64) % 64;
  for (let index = 0; index < meteorTracks.length; index++) {
    const { start, duration, x, y, dx, dy, intensity } = meteorTracks[index];
    const progress = (cycleTime - start) / duration;
    if (progress < 0 || progress > 1) continue;
    // La velocidad cae levemente al final. El brillo máximo ocurre a mitad del vuelo.
    const distance = 1.1 * progress - 0.1 * progress * progress;
    return {
      i: index,
      f: progress,
      x: x + distance * dx,
      y: y + distance * dy,
      dx,
      dy,
      power: intensity * Math.sin(PI * progress) ** 1.7,
    };
  }
  return null;
}

/**
 * Escala el paisaje original de 1350 × 355 y coloca el planeta en el espacio libre.
 * La altura del pico se mide desde la base. En móvil, también importa dónde termina
 * el texto real para que el planeta quepa entre los botones y la montaña.
 * @param {number} width Ancho de Inicio en píxeles CSS.
 * @param {number} height Alto de Inicio en píxeles CSS.
 * @param {number} pitchBottom Borde inferior del bloque de texto respecto de Inicio.
 * @param {boolean} compact Indica si se aplica la composición vertical.
 */
export function heroGeometry(width, height, pitchBottom, compact) {
  const landscapeWidth = compact ? clamp(width * 1.91, 688, 1670) : width * 1.088;
  const unitX = landscapeWidth / 1350;
  const unitY = compact
    ? Math.min(unitX * 1.01, ((height - pitchBottom) * 0.411) / 258)
    : clamp(unitX * 1.02, (height * 0.218) / 258, (height * 0.296) / 258);
  const valleyX = (compact ? 0.535 : 0.67) * width - 871 * unitX;
  const valleyY = height - 355 * unitY + 1;
  const peak = height - 258 * unitY;

  let radius, centerX, centerY;
  if (compact) {
    const availableHeight = peak - pitchBottom;
    radius = Math.min(availableHeight * 0.424, width * 0.279);
    centerX = 0.5 * width;
    centerY = pitchBottom + 0.54 * availableHeight;
  } else {
    const narrow = width < 1120;
    radius = Math.min((narrow ? 0.159 : 0.1738) * width, 0.27 * height, 362);
    centerX = width > 1840
      ? width / 2 + Math.min(width * 0.245, 606)
      : (narrow ? 0.766 : 0.742) * width;
    centerY = Math.min(height * 0.435, peak - radius - 12);
  }

  return { unitX, unitY, valleyX, valleyY, rad: Math.max(61, radius), ox: centerX, oy: centerY, peak };
}

// Se mantiene el nombre original para quien importa la función desde geometry.js.
export { easeBetween as smoothRange };

/** Cada canal se mueve de 0 a 1 o se desvanece de 1 a 0. El reloj se expresa en segundos. */
export function introTimeline(time) {
  return {
    time,
    word: 1 - easeBetween(time, 1.04, 1.46),
    camera: easeBetween(time, 1.1, 2.7),
    tools: 1 - easeBetween(time, 1.44, 1.84),
    page: easeBetween(time, 1.67, 2.27),
    heading: easeBetween(time, 1.58, 2.2),
    city: easeBetween(time, 0.75, 2.34),
    sky: easeBetween(time, 0.92, 2.49),
    end: time >= 2.7,
  };
}

/**
 * Interpola el centro, radio, inclinación y profundidad desde la O hasta la portada.
 * El arco seno desaparece en ambos extremos para que no haya un salto al cambiar de cámara.
 */
export function introCamera(timeline, origin, destination, compact) {
  const progress = timeline.camera;
  const arc = Math.sin(PI * progress);
  const blend = (from, to) => from * (1 - progress) + to * progress;
  const initialTilt = -0.331 - 0.072 * easeBetween(timeline.time, 0, 1.4);
  return {
    cx: blend(origin.x, destination.cx) + arc * (compact ? 0.07 : 0.21) * destination.r,
    cy: blend(origin.y, destination.cy) - arc * (compact ? 0.145 : 0.185) * destination.r,
    r: blend(origin.r, destination.r),
    a: blend(initialTilt, destination.a) - 0.097 * arc,
    depth: blend(0.263, destination.depth) - 0.048 * arc,
  };
}

// Perfil del Cerro de la Silla en coordenadas de la ilustración, ordenado de izquierda a derecha.
export const ridgePoints = [
  [-494, 423],
  [-425, 433],
  [-390, 444],
  [-350, 439],
  [-320, 448],
  [-260, 465],
  [-230, 453],
  [-184, 461],
  [-152, 458],
  [-139, 466],
  [-106, 459],
  [-74, 469],
  [-30, 455],
  [0, 444],
  [21, 432],
  [43, 423],
  [58, 413],
  [70, 406],
  [96, 392],
  [102, 383],
  [120, 370],
  [129, 366],
  [145, 364],
  [153, 361],
  [166, 353],
  [182, 352],
  [201, 344],
  [220, 340],
  [227, 340],
  [237, 343],
  [255, 354],
  [266, 357],
  [280, 365],
  [293, 371],
  [305, 372],
  [310, 370],
  [321, 367],
  [347, 355],
  [356, 350],
  [369, 340],
  [376.5, 335.4],
  [378.1, 335.5],
  [379.7, 341],
  [381.4, 356],
  [384, 358.2],
  [391, 361.8],
  [396.1, 363.4],
  [401, 363.1],
  [404.5, 360.6],
  [407.8, 351.6],
  [410.2, 345.8],
  [413.5, 343.3],
  [417.7, 342.7],
  [420.7, 344.3],
  [421.5, 348.7],
  [424.6, 351.6],
  [426.8, 351.4],
  [428.8, 354.2],
  [433, 357.5],
  [437.8, 361.8],
  [446, 365.8],
  [451, 366.5],
  [460, 361.9],
  [468.5, 359],
  [473.2, 360],
  [484.4, 366],
  [498, 369],
  [513, 375],
  [523, 379],
  [536, 388],
  [551, 394],
  [569, 406],
  [592, 415],
  [607, 423],
  [630, 436],
  [653, 440],
  [667, 445],
  [682, 455],
  [690, 456],
  [701, 464],
  [709, 465],
  [745, 472],
  [773, 461],
  [790, 465],
  [830, 444],
  [856, 435],
];

/** Busca por bisección los dos puntos vecinos e interpola la altura de la cresta. */
export function ridgeHeight(x) {
  let left = 0;
  let right = ridgePoints.length - 1;
  while (left + 1 < right) {
    const middle = Math.floor((left + right) / 2);
    if (ridgePoints[middle][0] <= x) left = middle;
    else right = middle;
  }
  const [x1, y1] = ridgePoints[left];
  const [x2, y2] = ridgePoints[right];
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
}
