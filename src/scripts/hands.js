/** Proyección y luz de las manos de Contacto. La geometría se prepara por separado. */
import { easeBetween, PI, cos, sin, clamp, TAU } from './math.js';
import { createHandBuilder } from './hand-geometry.js';

const LEFT_COLORS = [
  [54, 60, 212],
  [95, 107, 248],
  [129, 159, 255],
  [177, 218, 255],
  [244, 252, 255],
];
const RIGHT_COLORS = [
  [40, 87, 197],
  [70, 125, 229],
  [103, 188, 255],
  [163, 218, 254],
  [229, 255, 255],
];

// De 95% a 30% de la altura de pantalla. Retroceder con la rueda invierte el gesto.
export function contactProgress(top, height) {
  return clamp((height * 0.95 - top) / (height * 0.65));
}

function prepareLayer(brush, width, height, previous) {
  const factor = Math.min(2, brush.canvas.width / width, Math.sqrt(1_050_000 / (width * height)));
  const columns = Math.ceil(width * factor);
  const rows = Math.ceil(height * factor);
  let buffer = previous;
  if (!buffer || buffer.width !== columns || buffer.height !== rows) {
    const layer =
      typeof document === 'undefined'
        ? new brush.canvas.constructor(columns, rows)
        : document.createElement('canvas');
    layer.width = columns;
    layer.height = rows;
    const context = layer.getContext('2d', { alpha: false });
    const frame = context.createImageData(columns, rows);
    buffer = {
      layer,
      context,
      frame,
      width: columns,
      height: rows,
      pixels: new Uint32Array(frame.data.buffer),
    };
  }
  // Este negro opaco no aporta luz al combinar la capa con "lighter".
  buffer.pixels.fill(0xff000000);
  buffer.factor = factor;
  return buffer;
}

function drawBackdrop(brush, scene, width, height, time, fade) {
  const gradient = brush.createRadialGradient(
    width * 0.5,
    height * 0.485,
    0,
    width * 0.5,
    height * 0.485,
    width * 0.52,
  );
  gradient.addColorStop(0, '#102958');
  gradient.addColorStop(0.34, '#0b1741');
  gradient.addColorStop(1, '#030814');
  brush.fillStyle = gradient;
  brush.globalAlpha = 0.76 * fade;
  brush.fillRect(0, 0, width, height);
  brush.globalCompositeOperation = 'lighter';
  for (let index = 0; index < Math.min(1150, width * 1.09); index++) {
    const [u, v, size, light, phase] = scene.particles[index];
    brush.globalAlpha = fade * (0.13 + 0.58 * light) * (0.78 + 0.22 * cos(3 * time + index));
    brush.fillStyle = size > 0.78 ? '#b8ddff' : '#5988da';
    const x = u * width + sin(time * 0.64 + size * 28) * phase * 5;
    const y = v * height;
    if (index % 90 === 0) scene.star(brush, x, y, 2 + phase * 1.5);
    else brush.fillRect(x, y, 1.2 * size + 0.5, 1.2 * size + 0.5);
  }
}

/** Distribuir la luz según el área cubierta en cada píxel reduce el parpadeo
 * al desplazar partículas más pequeñas que un píxel de la capa auxiliar. */
function addLight(buffer, x, y, size, color, intensity) {
  const right = x + size;
  const bottom = y + size;
  if (x < 0 || right >= buffer.width || y < 0 || bottom >= buffer.height) return false;
  const data = buffer.frame.data;
  for (let row = Math.floor(y); row < bottom; row++) {
    const line = intensity * (Math.min(row + 1, bottom) - Math.max(y, row));
    for (let column = Math.floor(x); column < right; column++) {
      const weight = line * (Math.min(column + 1, right) - Math.max(x, column));
      const offset = (row * buffer.width + column) * 4;
      data[offset] += color[0] * weight;
      data[offset + 1] += color[1] * weight;
      data[offset + 2] += color[2] * weight;
    }
  }
  return true;
}

function drawHand(brush, scene, points, side, buffer, pose) {
  const { centerX, centerY, time, scale, separation, scatter, fade, pointScale } = pose;
  const direction = side ? 1 : -1;
  const colors = side ? RIGHT_COLORS : LEFT_COLORS;
  const roll = (side ? 0.115 : -0.12) * separation + 0.009 * cos(time * 0.72 + side * 4);
  const pitch = 0.076 * sin(time * 0.69 + side * 4) + separation * (side ? 0.39 : -0.34);
  const cosRoll = cos(roll),
    sinRoll = sin(roll);
  const cosPitch = cos(pitch),
    sinPitch = sin(pitch);
  const originX = centerX + direction * (separation * scale * 130);
  const originY = centerY + direction * separation * scale * 62;
  const zoom = scale * buffer.factor;
  brush.save();
  brush.translate(originX, originY);
  brush.scale(direction * scale, scale);
  brush.globalAlpha = fade * 0.35;
  scene.glow(brush, 185, side ? 49 : -15, 164, side ? '#175ae179' : '#3848fd6d');
  brush.globalAlpha = fade * 0.62;
  scene.glow(brush, 61, side ? 10 : -13, 80, '#164ed3aa');

  for (let index = 0; index < points.length; index++) {
    const [x, y, z, part, opacity, brightness, phase] = points[index];
    const tipWeight = part === 0 ? 1 - clamp(x / 185) : 0;
    const tipBend = separation * tipWeight * (side ? 26 : -36);
    const tiltedY = y * cosPitch - z * sinPitch + tipBend;
    // Una cámara a 1520 unidades agranda los puntos más cercanos al observador.
    const perspective = 1520 / (1520 - (z * cosPitch + y * sinPitch));
    const projectedX =
      (x * cosRoll - tiltedY * sinRoll) * perspective + (brightness - 0.48) * scatter * 117;
    const projectedY = (x * sinRoll + tiltedY * cosRoll) * perspective + (phase - 0.5) * scatter * 174;
    const pulse = opacity * (0.85 + 0.15 * sin(index * 7.1 + time * 3));
    const tone =
      brightness > 0.977 ? 4 : opacity > 0.82 ? 3 : opacity > 0.48 ? 2 : opacity > 0.29 ? 1 : 0;
    const size = pointScale * (0.72 + phase * 0.93 + Math.pow(brightness, 7) * 1.16) * zoom;
    const pixelX = originX * buffer.factor + direction * zoom * projectedX;
    const pixelY = originY * buffer.factor + zoom * projectedY;
    if (!addLight(buffer, pixelX, pixelY, size, colors[tone], fade * pulse)) continue;
    if (brightness > 0.971 && phase > 0.89 && index % 3 === 0) {
      scene.star(brush, projectedX, projectedY, 1.9 + phase * 2.9);
    }
  }
  brush.restore();
}

function drawFlash(brush, scene, width, height, progress, pose) {
  const reveal = easeBetween(progress, 0.545, 0.671);
  if (!reveal) return;
  const { centerX, centerY, scale, time } = pose;
  const pulse = sin(easeBetween(progress, 0.569, 0.972) * PI);
  const intensity = reveal * (0.85 + 0.08 * sin(time * 3) + 0.73 * pulse);

  function beam(angle, length, thickness, alpha, color) {
    brush.save();
    brush.rotate(angle);
    brush.scale(length, thickness);
    const gradient = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.16, color + 'cb');
    gradient.addColorStop(0.53, color + '57');
    gradient.addColorStop(1, color + '00');
    brush.globalAlpha = clamp(alpha);
    brush.fillStyle = gradient;
    brush.fillRect(-1, -1, 2, 2);
    brush.restore();
  }
  brush.save();
  brush.translate(centerX, centerY);
  brush.globalAlpha = clamp(intensity);
  scene.glow(brush, 0, 0, scale * (119 + pulse * 83), '#145effca');
  scene.glow(brush, 0, 0, scale * (46 + pulse * 16), '#38caffec');
  beam(0, width * 0.54, scale * (3 + pulse * 4), intensity * 0.65, '#507fff');
  beam(0, width * 0.29, scale * 1.1, intensity, '#aae8ff');
  beam(PI / 2, height * 0.68, scale * 15, intensity * 0.66, '#1568ff');
  beam(PI / 2, height * 0.635, scale * 3.4, intensity, '#55caff');
  beam(PI / 2, height * 0.56, Math.max(1, scale * 0.94), intensity, '#d6faff');
  beam(-0.7, scale * 65, scale * 2, intensity * 0.8, '#dffaff');
  const spread = easeBetween(progress, 0.605, 1);
  for (let index = 0; index < 299; index++) {
    const [baseAngle, distance, size, brightness] = scene.particles[index];
    const angle = TAU * baseAngle + time * 0.26;
    const radius =
      scale * (9 + (37 + 192 * distance) * spread * (0.91 + 0.08 * sin(brightness * 20 + time)));
    brush.globalAlpha = reveal * (1 - spread * 0.81) * brightness;
    brush.fillStyle = '#b4eaff';
    brush.fillRect(radius * cos(angle), radius * sin(angle) * 0.84, 1.1 + size, 1.1 + size);
  }
  brush.globalAlpha = clamp(intensity);
  scene.glow(brush, 0, 0, scale * (22 + pulse * 9), '#f3fcffff', 0.51);
  scene.star(brush, 0, 0, scale * (11 + pulse * 9), true);
  brush.restore();
}

export function createHands(scene) {
  const clouds = [];
  let builder;
  let buffer;

  /** Liberamos los candidatos y el mapa de profundidad al completar cada mano. */
  function warmHands(deadline) {
    while (clouds.length < 2) {
      builder ??= createHandBuilder(clouds.length);
      if (!builder.paint(deadline)) return false;
      clouds.push(builder.particles);
      builder = null;
    }
    return true;
  }

  /** @param {number} progress Fracción de acercamiento, de 0 a 1.
   * @param {number} time Segundos acumulados mientras las manos están visibles. */
  function drawHands(brush, width, height, progress, time) {
    if (!width || !height) return;
    brush.clearRect(0, 0, width, height);
    if (progress <= 0) return;
    // Un enlace directo a #contacto puede llegar antes del primer turno ocioso.
    warmHands(Infinity);
    const pose = {
      centerX: width * 0.5,
      centerY: height * 0.485,
      scale: Math.min(width / (width < 720 ? 856 : 1050), height / 338),
      separation: 1 - easeBetween(progress, 0.015, 0.63),
      scatter: 1 - easeBetween(progress, 0.068, 0.46),
      pointScale: (width < 660 ? 1.41 : 1) * (width > 1880 ? 0.96 : 1),
      fade: easeBetween(progress, 0.005, 0.24),
      time,
    };
    brush.save();
    drawBackdrop(brush, scene, width, height, time, pose.fade);
    buffer = prepareLayer(brush, width, height, buffer);
    clouds.forEach((points, side) => drawHand(brush, scene, points, side, buffer, pose));
    buffer.context.putImageData(buffer.frame, 0, 0);
    brush.globalAlpha = 1;
    brush.drawImage(buffer.layer, 0, 0, width, height);
    drawFlash(brush, scene, width, height, progress, pose);
    brush.restore();
  }
  return { drawHands, warmHands };
}
