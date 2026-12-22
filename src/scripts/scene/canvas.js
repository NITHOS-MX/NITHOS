/** Primitivas compartidas por la portada, la intro y los ejemplos interactivos. */
import { PI, TAU } from '../math.js';

/**
 * El búfer interno puede tener más píxeles que el tamaño visible del lienzo.
 * setTransform permite seguir dibujando en las coordenadas CSS de la página.
 * Cambiar width o height borra el lienzo y reinicia el contexto.
 * @param {HTMLCanvasElement} canvas
 * @param {number} width Ancho en píxeles CSS.
 * @param {number} height Alto en píxeles CSS.
 * @param {number} pixelRatio Densidad elegida según el coste del efecto.
 * @returns {CanvasRenderingContext2D}
 */
export function resizeCanvas(canvas, width, height, pixelRatio) {
  canvas.width = Math.ceil(width * pixelRatio);
  canvas.height = Math.ceil(height * pixelRatio);
  const context = canvas.getContext('2d');
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  return context;
}

export function fitCanvas(canvas, pixelRatio) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width < 2 || height < 2) return;
  if (canvas.width !== Math.ceil(width * pixelRatio) || canvas.height !== Math.ceil(height * pixelRatio)) {
    resizeCanvas(canvas, width, height, pixelRatio);
  }
}

/** El color central es #RRGGBBAA. El halo conserva el tono al perder opacidad. */
export function glow(context, x, y, radius, color, falloff = 0.35) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  const rgb = color.slice(0, 7);
  gradient.addColorStop(0, color);
  gradient.addColorStop(falloff, rgb + '30');
  gradient.addColorStop(1, rgb + '00');
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

/** Cuatro puntas curvas y un destello aditivo. El aro marca los puntos de interés. */
export function star(context, x, y, size, outlined = false) {
  context.save();
  context.globalCompositeOperation = 'lighter';
  glow(context, x, y, 4.8 * size, outlined ? '#407bffcf' : '#488bffa0', 0.45);
  glow(context, x, y, 1.8 * size, '#98e1ffde', 0.52);
  context.translate(x, y);
  context.fillStyle = '#effaff';
  context.beginPath();
  for (let tip = 0; tip < 4; tip++) {
    context.lineTo(tip % 2 ? size : size * 1.7, 0);
    context.quadraticCurveTo(size * 0.13, size * 0.11, 0, (tip % 2 ? 1.7 : 1) * size);
    context.rotate(PI / 2);
  }
  context.fill();
  context.beginPath();
  context.arc(0, 0, size * 0.255, 0, TAU);
  context.fill();
  if (outlined) {
    context.strokeStyle = '#9bcaffb0';
    context.lineWidth = 0.9;
    context.beginPath();
    context.arc(0, 0, size * 1.65, 0, TAU);
    context.stroke();
  }
  context.restore();
}
