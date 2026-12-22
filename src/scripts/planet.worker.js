/**
 * El hilo principal transfiere el lienzo una vez. Tras "ready" sólo envía
 * [tamaño, segundos, giro, punteroX, punteroY] y espera "painted" para continuar.
 */
import { createPlanetRenderer } from './webgl.js';

let render;
let failed = false;

function fallback() {
  // La pérdida del contexto y un dibujo pendiente pueden fallar casi a la vez.
  if (failed) return;
  failed = true;
  self.postMessage('fallback');
}

async function initialize({ canvas, texture }) {
  // ImageBitmap no aplica UNPACK_FLIP_Y_WEBGL al subir la textura.
  const bitmap = await createImageBitmap(texture, { imageOrientation: 'flipY' });
  try {
    render = createPlanetRenderer(canvas, bitmap, fallback);
  } finally {
    bitmap.close();
  }
  if (!render) return fallback();
  self.postMessage('ready');
}

self.onmessage = async ({ data }) => {
  if (failed) return;
  try {
    if (data.canvas) {
      await initialize(data);
      return;
    }
    if (!render?.(...data)) return fallback();
    self.postMessage('painted');
  } catch {
    fallback();
  }
};
