/**
 * Fondo ilustrativo de la demo. Las rutas y las ciudades se trazaron en un
 * espacio de 760 × 344. Su sistema de coordenadas es independiente del tamaño
 * en pantalla y de la densidad de píxeles del dispositivo.
 */
import { createRandom } from './math.js';

export const mapWidth = 760;
export const mapHeight = 344;

// [nombre, x, y, desplazamiento horizontal y vertical de la etiqueta]
export const cities = [
  ['García', 80, 91, -4, -20],
  ['Escobedo', 335, 64, 0, -21],
  ['Apodaca', 539, 93, 0, -21],
  ['Pesquería', 690, 146, -19, 35],
  ['San Nicolás', 451, 159, 20, 31],
  ['Monterrey', 335, 235, 4, 40],
  ['Santa Catarina', 130, 256, 3, 40],
];

const cityBoundary = [
  [40, 67],
  [98, 57],
  [135, 80],
  [200, 66],
  [251, 36],
  [308, 33],
  [332, 19],
  [355, 45],
  [409, 49],
  [421, 72],
  [498, 44],
  [546, 60],
  [586, 82],
  [623, 78],
  [662, 114],
  [736, 101],
  [731, 171],
  [681, 192],
  [574, 175],
  [522, 218],
  [516, 265],
  [525, 303],
  [453, 266],
  [406, 241],
  [385, 282],
  [337, 263],
  [291, 287],
  [248, 258],
  [191, 290],
  [126, 275],
  [104, 295],
  [65, 253],
  [115, 212],
  [167, 197],
  [140, 159],
  [96, 154],
  [75, 121],
];

function drawPath(context, points, stroke, lineWidth = 1, fill = '') {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  if (fill) {
    context.closePath();
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.lineWidth = lineWidth;
    context.strokeStyle = stroke;
    context.stroke();
  }
}

/** Ondular círculos concéntricos y comprimir su eje vertical sugiere curvas de nivel. */
function drawContours(context) {
  const hills = [
    [16, 284, 50],
    [756, 20, 112],
    [548, 380, 105],
    [130, -55, 94],
    [778, 360, 162],
    [283, 347, 59],
  ];
  for (const [centerX, centerY, radius] of hills) {
    for (let level = 0; level < 24; level++) {
      const points = [];
      for (let sample = 0; sample <= 84; sample++) {
        const angle = (sample / 84) * 6.2832;
        const distance = (radius + level * 4) * (
          1 +
          0.13 * Math.cos(4 * angle + centerX) +
          0.043 * Math.sin(10 * angle + centerY) +
          0.026 * Math.sin(19 * angle + level * 0.08)
        );
        const x = distance * Math.cos(angle);
        const y = distance * Math.sin(angle);
        points.push([centerX + x * 1.34, centerY + y * 0.64 + x * 0.37]);
      }
      const minor = level % 4 !== 0;
      drawPath(context, points, minor ? '#20437957' : '#28579791', minor ? 0.6 : 1);
    }
  }
}

/** Las calles, luces y vías se recortan con el contorno de la ciudad. */
function drawCity(context) {
  // La misma semilla reconstruye los barrios en idénticas posiciones tras un resize.
  const random = createRandom(1515);
  context.save();
  drawPath(context, cityBoundary, '#245998bd', 1.3, '#0c1d3c');
  context.clip();

  for (let block = 0; block < 136; block++) {
    context.save();
    context.translate(random() * mapWidth, random() * 330);
    context.rotate(0.42 * (random() - 0.5) - 0.38 + random() * 0.91);
    const halfWidth = random() * 41 + 11;
    const halfHeight = random() * 39 + 12;
    const spacing = random() * 4.8 + 4.2;
    for (let x = -halfWidth; x < halfWidth; x += spacing) {
      drawPath(context, [[x, -halfHeight], [x, halfHeight]], '#2345769a', 0.65);
    }
    for (let y = -halfHeight; y < halfHeight; y += spacing * 1.67) {
      drawPath(context, [[-halfWidth, y], [halfWidth, y]], '#1f43758b', 0.8);
    }
    context.restore();
  }

  for (let light = 0; light < 5300; light++) {
    const x = random() * mapWidth;
    const y = random() * mapHeight;
    context.globalAlpha = random() * 0.44;
    context.fillStyle = random() > 0.6 ? '#a3d5ff' : '#548bfa';
    context.fillRect(x, y, random() * 1.5 + 0.45, random() * 1.43 + 0.49);
  }
  context.globalAlpha = 1;

  for (let road = 0; road < 29; road++) {
    let x = random() * mapWidth;
    let y = random() * mapHeight;
    const [, cityX, cityY] = cities[Math.floor(random() * cities.length)];
    const points = [[x, y]];
    for (let step = 0; step < 6; step++) {
      x += (cityX - x) * 0.32 + (random() - 0.5) * 54;
      y += (cityY - y) * 0.32 + (random() - 0.5) * 35;
      points.push([x, y]);
    }
    drawPath(context, points, '#41669b66', 1.24);
  }
  context.restore();
}

/** El resultado se guarda en un lienzo auxiliar y se reutiliza entre fotogramas. */
export function drawTerrain(context, width, height, routes) {
  context.save();
  context.scale(width / mapWidth, height / mapHeight);
  context.fillStyle = '#040f28';
  context.fillRect(0, 0, mapWidth, mapHeight);
  drawContours(context);
  drawCity(context);

  for (const path of routes) {
    drawPath(context, path, '#070d20', 4.2);
    drawPath(context, path, '#658bd067', 1.7);
  }

  const river = [];
  for (let x = 0; x < 765; x += 3) {
    const y = 262 + Math.sin(x * 0.039) * 4 + Math.sin(x * 0.11) * 1.9 -
      60 * Math.sin((x - 167) * 0.008) - 0.086 * (x - 350);
    river.push([x, y]);
  }
  drawPath(context, river, '#173463', 5);
  drawPath(context, river, '#36639c', 1.15);
  context.restore();
}
