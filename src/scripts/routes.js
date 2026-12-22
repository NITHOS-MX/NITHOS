/**
 * Geometría y dibujo de las rutas. map-base.js pinta el fondo fijo, mientras
 * que este módulo posiciona unidades y etiquetas en cada fotograma.
 */
import { clamp, routeProgress, TAU } from './math.js';
import { hasActiveAlert } from './shipments.js';
import { cities, drawTerrain, mapHeight, mapWidth } from './map-base.js';

/** Medir una sola vez las longitudes y orientaciones de los tramos rectos. */
function measureRoute(points) {
  let length = 0;
  const segments = points.slice(1).map(([endX, endY], index) => {
    const [x, y] = points[index];
    const dx = endX - x;
    const dy = endY - y;
    const size = Math.hypot(dx, dy);
    length += size;
    return { x, y, dx, dy, size, angle: Math.atan2(dy, dx) };
  });
  return { length, segments };
}

function drawCircle(context, x, y, radius, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawGlow(context, x, y, radius, color) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color + 'a6');
  gradient.addColorStop(0.38, color + '45');
  gradient.addColorStop(1, color + '00');
  drawCircle(context, x, y, radius, gradient);
}

function drawCities(context, width, scaleX, scaleY, size) {
  const fontSize = clamp(width * 0.022, 10.2, 16);
  for (const [name, mapX, mapY, offsetX, offsetY] of cities) {
    const x = mapX * scaleX;
    const y = mapY * scaleY;
    drawGlow(context, x, y, 12 * size, '#3c82ff');
    drawCircle(context, x, y, 4.1 * size, '#0a2552', '#87caff', 1.55);
    context.font = '700 ' + fontSize + 'px Exo,Arial,sans-serif';
    context.textBaseline = 'middle';
    context.textAlign = 'center';

    // Evitar que las etiquetas pegadas a los bordes se corten en móvil.
    const margin = context.measureText(name).width / 2 + 3;
    const labelX = clamp(x + offsetX * scaleX, margin, width - margin);
    const labelY = y + Math.sign(offsetY) * Math.max(14, Math.abs(offsetY) * scaleY * 0.84);
    context.strokeStyle = '#04112c';
    context.lineWidth = 4;
    context.strokeText(name, labelX, labelY);
    context.fillStyle = '#e1eaff';
    context.fillText(name, labelX, labelY);
  }
}

function drawUnit(context, position, size, selected, done, alert, pulse) {
  const [x, y, angle] = position;
  const color = alert ? '#ff9854' : done ? '#79b8d1' : '#347bff';
  drawGlow(context, x, y, (selected ? 38 : 21) * size, color);
  if (selected) {
    drawCircle(context, x, y, size * (16 + pulse), null, alert ? '#ffc599b3' : '#77bdffab', 1.3);
  }
  drawCircle(context, x, y, (selected ? 10.4 : 7.45) * size, color, '#f7feff', 1.55);

  context.save();
  context.translate(x, y);
  const scale = size * (selected ? 1.13 : 0.84);
  context.scale(scale, scale);
  context.lineCap = 'round';
  context.lineWidth = 1.8;
  context.strokeStyle = '#071532';
  if (done) {
    context.beginPath();
    context.moveTo(-3.8, 0);
    context.lineTo(-1, 2.5);
    context.lineTo(4, -3);
    context.stroke();
  } else {
    context.rotate(angle);
    context.beginPath();
    context.moveTo(5.5, 0);
    context.lineTo(-4, -4);
    context.lineTo(-2, 0);
    context.lineTo(-4, 4);
    context.closePath();
    context.fillStyle = '#fff';
    context.fill();
  }
  context.restore();
}

export function createRoutes() {
  // El índice enlaza cada pedido con su ruta normal y su desvío. Los pedidos
  // ya entregados reutilizan la misma geometría en ambas listas.
  const standardRoutes = [
    [
      [335, 235],
      [361, 202],
      [367, 170],
      [411, 124],
      [474, 116],
      [539, 93],
    ],
    [
      [335, 64],
      [298, 79],
      [233, 77],
      [198, 105],
      [154, 112],
      [120, 89],
      [80, 91],
    ],
    [
      [539, 93],
      [575, 120],
      [611, 120],
      [646, 148],
      [690, 146],
    ],
    [
      [335, 235],
      [302, 230],
      [260, 244],
      [201, 239],
      [176, 257],
      [130, 256],
    ],
    [
      [80, 91],
      [104, 124],
      [140, 142],
      [182, 182],
      [268, 195],
      [298, 219],
      [335, 235],
    ],
    [
      [539, 93],
      [527, 139],
      [485, 148],
      [451, 159],
    ],
  ];
  const alternateRoutes = [
    [
      [335, 235],
      [386, 225],
      [409, 194],
      [417, 147],
      [457, 131],
      [496, 102],
      [539, 93],
    ],
    [
      [335, 64],
      [309, 108],
      [284, 135],
      [223, 137],
      [187, 149],
      [148, 141],
      [119, 113],
      [80, 91],
    ],
    standardRoutes[2],
    [
      [335, 235],
      [308, 202],
      [277, 192],
      [244, 217],
      [184, 209],
      [149, 224],
      [130, 256],
    ],
    standardRoutes[4],
    [
      [539, 93],
      [501, 100],
      [493, 115],
      [458, 126],
      [451, 159],
    ],
  ];
  const allRoutes = [...standardRoutes, ...alternateRoutes];
  const geometry = new Map();
  for (const path of allRoutes) {
    if (!geometry.has(path)) geometry.set(path, measureRoute(path));
  }

  /**
   * @param {number[][]} points Recorrido del catálogo.
   * @param {number} progress Fracción de distancia total, entre 0 y 1.
   * @returns {number[]} Posición x, y y ángulo del tramo en radianes.
   */
  function pointOnRoute(points, progress) {
    const { length, segments } = geometry.get(points);
    let remaining = clamp(progress) * length;
    for (const segment of segments) {
      if (remaining <= segment.size) {
        const ratio = segment.size ? remaining / segment.size : 0;
        return [segment.x + segment.dx * ratio, segment.y + segment.dy * ratio, segment.angle];
      }
      remaining -= segment.size;
    }
    // El redondeo en coma flotante puede dejar un residuo al llegar al final.
    return [...points.at(-1), segments.at(-1)?.angle ?? 0];
  }

  function drawMapBase(context, width, height) {
    drawTerrain(context, width, height, allRoutes);
  }

  /**
   * Primero rutas, luego ciudades y al final unidades para no tapar los pedidos.
   * Devuelve las coordenadas en píxeles CSS de los botones accesibles superpuestos.
   */
  function paintRoutes(
    context, width, height, indexedShipments, selectedIndex, seconds,
    manualMode, threshold, reviewed, paused, hoveredIndex = -1,
  ) {
    const scaleX = width / mapWidth;
    const scaleY = height / mapHeight;
    const size = clamp(width / 625, 0.72, 1.35);
    const positions = [];

    function strokeRoute(points, color, lineWidth) {
      context.beginPath();
      for (const [x, y] of points) context.lineTo(x * scaleX, y * scaleY);
      context.lineWidth = lineWidth;
      context.strokeStyle = color;
      context.stroke();
    }

    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const [index, shipment] of indexedShipments) {
      const selected = index === selectedIndex;
      const path = shipment.alternate ? alternateRoutes[index] : standardRoutes[index];
      if (selected) strokeRoute(path, '#3875ff63', 12 * size);
      strokeRoute(path, selected ? '#588dff' : '#4d7bdd', (selected ? 5 : 1.6) * size);
      strokeRoute(path, selected ? '#e1f7ff' : '#7fc6ffb0', (selected ? 2 : 1.05) * size);

      if (!paused && !shipment.done && index !== hoveredIndex) {
        const phase = (seconds * 0.17 + index * 0.13) % 1;
        const [x, y] = pointOnRoute(path, phase);
        drawGlow(context, x * scaleX, y * scaleY, 7, '#47ccff');
        drawCircle(context, x * scaleX, y * scaleY, 1.6, '#eafcff');
      }
      const progress = routeProgress(index, shipment, seconds, paused, hoveredIndex);
      const [x, y, angle] = pointOnRoute(path, progress);
      positions[index] = [x * scaleX, y * scaleY, angle];
    }

    drawCities(context, width, scaleX, scaleY, size);
    const pulse = paused ? 0 : 2 * Math.sin(seconds * 2.1);
    for (const [index, shipment] of indexedShipments) {
      const alert = hasActiveAlert(shipment, threshold, manualMode, reviewed);
      drawUnit(context, positions[index], size, selectedIndex === index, shipment.done, alert, pulse);
    }
    context.restore();
    return positions;
  }

  return { standardRoutes, pointOnRoute, drawMapBase, paintRoutes };
}
