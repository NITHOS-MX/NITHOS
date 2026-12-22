/**
 * Hologramas de Servicios. Cada motivo se dibuja alrededor del origen local.
 * Compartir las órbitas y la iluminación conserva la continuidad al cambiar la selección.
 */
import { TAU, sin, cos, lerp } from './math.js';

const automationNodes = [[-103, 1], [-12, -73], [102, -12], [14, 78]];
const columnHeights = [0, 42, 22, 90];
const compassTicks = Array.from({ length: 72 }, (_, index) => {
  const angle = index * TAU / 72;
  const major = index % 6 === 0;
  const radius = major ? 78 : 88;
  const inner = [radius * cos(angle), radius * sin(angle)];
  const outer = [96 * cos(angle), 96 * sin(angle)];
  return { points: [inner, outer], major };
});

function paintPath(brush, stroke, thickness, fill) {
  if (fill) {
    brush.fillStyle = fill;
    brush.fill();
  }
  if (stroke) {
    brush.strokeStyle = stroke;
    brush.lineWidth = thickness;
    brush.stroke();
  }
}

function pathLine(brush, points, stroke, thickness = 1, fill = '') {
  brush.beginPath();
  for (const [x, y] of points) brush.lineTo(x, y);
  if (fill) brush.closePath();
  paintPath(brush, stroke, thickness, fill);
}

function gradient(brush, start, end, colors) {
  const result = brush.createLinearGradient(...start, ...end);
  colors.forEach((color, index) => result.addColorStop(index / (colors.length - 1), color));
  return result;
}

function ellipse(brush, x, y, radiusX, radiusY, angle, stroke, thickness = 1, fill = '') {
  brush.beginPath();
  brush.ellipse(x, y, radiusX, radiusY, angle, 0, TAU);
  paintPath(brush, stroke, thickness, fill);
}

function drawParticles(brush, scene, seconds) {
  for (let index = 0; index < 171; index++) {
    const [u, v, size, brightness, tone] = scene.particles[index];
    brush.globalAlpha = 0.22 + brightness * 0.57;
    const x = (u - 0.5) * 533 + sin(seconds * 0.32 + size * 12) * 2;
    const y = (v - 0.5) * 248 + cos(seconds * 0.32 + brightness * 12) * 2;
    if (size > 0.78 && brightness > 0.6 && Math.abs(y) > 11) {
      scene.star(brush, x, y, 1.65 + tone);
    } else {
      brush.fillStyle = tone > 0.36 ? '#81b3ff' : '#f2f8ff';
      brush.fillRect(x, y, 0.55 + size * 1.18, 0.55 + size * 1.18);
    }
  }
  brush.globalAlpha = 1;
}

function drawOrbits(brush, scene, phase) {
  const tilt = -0.27;
  for (let index = 0; index < 3; index++) {
    const radiusX = 158 + 20 * index;
    const radiusY = 48 + 8 * index;
    const middle = index === 1;
    ellipse(brush, 0, 4, radiusX, radiusY, tilt, middle ? '#608dff7f' : '#4169e14f', 0.8);
    // Un punto en una elipse se rota por el mismo ángulo que el contorno.
    const angle = phase * (0.52 - 0.067 * index) + index * 2.7;
    const x = radiusX * cos(angle);
    const y = radiusY * sin(angle);
    scene.star(brush, x * cos(tilt) - y * sin(tilt), 4 + x * sin(tilt) + y * cos(tilt), middle ? 4 : 2.8);
  }
}

/** Prisma compartido por la pila de software, los nodos y las barras. */
function drawBlock({ brush, edge }, x, y, halfWidth, depth, height, fill) {
  const left = x - halfWidth;
  const right = x + halfWidth;
  const front = y + depth;
  const sides = [
    [left, y], [x, front], [right, y],
    [right, y + height], [x, front + height], [left, y + height],
  ];
  const sideColor = gradient(brush, [left, y], [right, y], ['#396de7', '#153fc5', '#081b54']);
  pathLine(brush, sides, '#437ffaae', 1.1, sideColor);
  pathLine(brush, [[x, front], [x, front + height]], '#8fc9ffbf');
  pathLine(brush, [[left, y], [x, y - depth], [right, y], [x, front]], edge, 1.65, fill);
}

function drawScreen({ brush, edge }, x, y, width, height, radius) {
  brush.beginPath();
  brush.roundRect(x, y, width, height, radius);
  brush.fillStyle = gradient(brush, [x, y], [x + width, y + height], ['#5587eeef', '#173c9dee', '#05143ff5']);
  brush.fill();
  brush.strokeStyle = edge;
  brush.lineWidth = 2;
  brush.stroke();
}

function drawWebsite(art) {
  const { brush, scene, seconds } = art;
  brush.save();
  brush.translate(-15, 4);
  brush.transform(0.995, -0.055 + 0.045 * sin(0.6 * seconds), 0.075, 0.985, 0, 0);
  drawScreen(art, -112, -75, 232, 142, 10);
  pathLine(brush, [[-112, -52], [120, -52]], '#c7e8ff9b');
  for (let index = 0; index < 3; index++) {
    ellipse(brush, -98 + index * 9, -64, 2, 2, 0, '#d7edff', 1, '#8ec0ff');
  }
  brush.fillStyle = '#0a2278aa';
  brush.fillRect(15, -35, 85, 82);
  pathLine(
    brush,
    [[15, 31], [49, -18], [71, 10], [85, -3], [100, 19], [100, 46], [15, 46]],
    '#bce5ff',
    1,
    gradient(brush, [55, -15], [55, 46], ['#75afff', '#17397b']),
  );
  scene.star(brush, 49, -18, 4.7);
  brush.fillStyle = '#b5dfff';
  brush.fillRect(-95, -27, 82, 7);
  brush.fillRect(-95, -16, 70, 7);
  brush.fillStyle = '#71a7ed';
  for (let row = 0; row < 3; row++) brush.fillRect(-95, 4 + row * 6, 81 - row * 7, 2);
  brush.fillStyle = '#578fff';
  brush.beginPath();
  brush.roundRect(-95, 29, 50, 14, 7);
  brush.fill();

  // El teléfono hereda la inclinación de la ventana y añade su propio balanceo.
  brush.translate(100, 40 + sin(seconds) * 3);
  brush.rotate(0.116);
  drawScreen(art, -24, -55, 55, 101, 8);
  brush.fillStyle = '#97cfff';
  brush.fillRect(-15, -39, 35, 32);
  brush.fillRect(-15, 2, 31, 3);
  brush.fillRect(-15, 10, 23, 2);
  brush.fillRect(-15, 18, 30, 2);
  brush.fillRect(-5, 38, 15, 2);
  scene.star(brush, 31, 41, 4);
  brush.restore();
}

function drawSoftware(art) {
  const { brush, scene, phase, face, progress } = art;
  for (let layer = 0; layer < 3; layer++) {
    const y = 53 - layer * (45 + 5 * sin(phase + 0.8)) + (1 - progress) * layer * 30;
    drawBlock(art, 0, y, 103, 49, 10, layer === 2 ? face : '#0c246cd0');
    for (let light = 1; light <= 3; light++) {
      ellipse(brush, -77 + light * 6, y + 19 + light * 2.8, 1.35, 1.35, 0, null, 1, '#caf4ff');
    }
    if (layer !== 2) continue;
    for (let line = 0; line < 3; line++) {
      pathLine(brush, [
        [-61 + line * 13, y + line * 6],
        [-9 + line * 13, y - 25 + line * 6],
      ], '#9ad0ff', 2);
    }
    pathLine(brush, [[8, y + 17], [40, y + 1], [58, y + 10], [26, y + 26]], '#d5edff', 1.5, '#5586fe');
    scene.star(brush, -9, y - 25, 6);
  }
}

function drawAutomation(art) {
  const { brush, scene, seconds, edge, face } = art;
  for (let index = 0; index < automationNodes.length; index++) {
    const [x, y] = automationNodes[index];
    const [nextX, nextY] = automationNodes[(index + 1) % automationNodes.length];
    const fraction = (seconds * 0.55 + index * 0.32) % 1;
    const path = [[x, y], [nextX, nextY]];
    pathLine(brush, path, '#296aff62', 4);
    pathLine(brush, path, '#8dbdffcc', 1.2);
    scene.star(brush, lerp(x, nextX, fraction), lerp(y, nextY, fraction), 3.1);
    drawBlock(art, x, y - 1, 24, 14, 8, face);
    ellipse(brush, x, y - 2, 6, 4, 0, 'white', 1.3, '#6199ff');
  }
  scene.glow(brush, 0, 0, 70, '#336fffce', 0.65);
  pathLine(brush, [[16, -49], [-31, 4], [-5, 4], [-18, 44], [30, -9], [4, -9]], '#d7f2ff', 2, edge);
  scene.star(brush, 15, -49, 5);
}

function drawIntegration(art) {
  const { brush, scene, phase, edge, progress } = art;
  drawBlock(art, 0, 48, 118, 53, 9, '#0c246cde');
  const line = [];
  for (let index = 0; index < columnHeights.length; index++) {
    const x = -65 + 43 * index;
    const base = 52 - index * 3;
    const height = (35 + columnHeights[index] + 6 * sin(phase * 1.68 + index)) * (0.3 + 0.7 * progress);
    drawBlock(art, x, base - height, 17, 9, height, edge);
    line.push([x, base - height - 16]);
  }
  pathLine(brush, line, '#acd2ff', 2.2);
  for (const [x, y] of line) scene.star(brush, x, y, 4.2);
}

function drawCompass({ brush, scene, phase, edge }) {
  for (let index = 0; index < 5; index++) {
    const radius = 102 - index * 7;
    ellipse(
      brush, 0, 0, radius, radius, 0,
      index === 3 ? '#a3ccff' : '#407dff9f',
      index === 3 ? 1.8 : 0.78,
      index === 0 ? '#061e62e0' : '',
    );
  }
  for (const { points, major } of compassTicks) {
    pathLine(brush, points, major ? '#bce5ff' : '#658ee7', major ? 2.2 : 0.8);
  }
  brush.rotate(0.57 + 0.11 * sin(phase * 1.35));
  pathLine(brush, [[0, -95], [-22, 0], [0, 95], [22, 0]], edge, 2, '#3066df');
  pathLine(brush, [[0, -95], [-22, 0], [0, 9], [22, 0]], '#d8f0ff', 1, edge);
  scene.star(brush, 0, -95, 6);
  scene.star(brush, 0, 0, 9, true);
}

// El tema identifica el motivo aunque se cambie el orden visual del catálogo.
const motifs = { web: drawWebsite, app: drawSoftware, auto: drawAutomation, link: drawIntegration, help: drawCompass };

export function createHologram(scene) {
  /** Adapta el espacio de diseño de 465 × 266 a la caja CSS sin deformar los motivos. */
  function drawHologram(brush, width, height, topic, seconds, progress = 1) {
    brush.clearRect(0, 0, width, height);
    brush.save();
    brush.translate(width * 0.5, height * 0.5);
    const scale = Math.min(width / 465, height / 266);
    brush.scale(scale, scale);
    brush.lineJoin = 'round';
    brush.lineCap = 'round';
    drawParticles(brush, scene, seconds);
    scene.glow(brush, 0, -2, 190, '#174edd6c', 0.53);
    const phase = seconds * 0.77;
    brush.translate(0, 4 * sin(phase));
    drawOrbits(brush, scene, phase);

    const edge = gradient(brush, [-90, -68], [85, 70], ['#639aff', '#e3f6ff', '#5e95fc', '#244cf4']);
    const face = gradient(brush, [-86, -47], [69, 52], ['#5586eaca', '#143fbbf0', '#091e63fa']);
    const drawMotif = motifs[topic] ?? drawCompass;
    drawMotif({ brush, scene, phase, seconds, progress, edge, face });
    brush.restore();
  }

  return { drawHologram };
}
