/**
 * Planeta en Canvas 2D para equipos con detalle reducido o sin WebGL 2.
 * El relieve y las nubes usan el canal rojo de la misma textura que la versión de GPU.
 */
import { clamp, PI, TAU } from './math.js';

// ImageData almacena bytes RGBA. Al escribir de cuatro en cuatro necesitamos
// ajustar el orden para que los mismos bytes lleguen al lienzo en ambas arquitecturas.
const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
function packColor(red, green, blue) {
  return littleEndian
    ? (255 << 24) | (blue << 16) | (green << 8) | red
    : (red << 24) | (green << 16) | (blue << 8) | 255;
}

/** Calcula una vez las 256 intensidades de luz × 256 niveles de relieve. */
function createPalette() {
  const colors = new Uint32Array(256 * 256);
  for (let shade = 0; shade < 256; shade++) {
    for (let terrain = 0; terrain < 256; terrain++) {
      const height = terrain / 255;
      const reflectance = 0.104 + 1.46 * height * height + 0.408 * height;
      const light = (shade / 255) * reflectance;
      const highlight = Math.max(0, light - 0.56);
      colors[shade * 256 + terrain] = packColor(
        Math.min(255, 3 + 92 * light + 105 * highlight),
        Math.min(255, 10 + 167 * light + 54 * highlight),
        Math.min(255, 26 + 247 * Math.pow(light, 0.78)),
      );
    }
  }
  return colors;
}

function addAtmosphere(color, strength) {
  if (strength < 2) return color;
  const red = littleEndian ? color & 255 : color >>> 24;
  const green = (color >>> (littleEndian ? 8 : 16)) & 255;
  const blue = (color >>> (littleEndian ? 16 : 8)) & 255;
  return packColor(
    Math.min(255, red + strength * 0.32 + Math.max(0, strength - 175)),
    Math.min(255, green + strength * 0.65),
    Math.min(255, blue + strength * 1.45),
  );
}

/**
 * Precalcula los datos que dependen del tamaño, pero no del giro. Cada píxel
 * guarda un índice de textura con fracción horizontal para interpolar al girar.
 */
function projectSphere(context, size, textureWidth, textureHeight) {
  const frame = context.createImageData(size, size);
  const uv = new Float32Array(size * size);
  const shade = new Uint8Array(size * size);
  const atmosphere = new Uint8Array(size * size);

  let index = 0;
  for (let row = 0; row < size; row++) {
    const y = ((row + 0.5) * 2) / size - 1;
    for (let column = 0; column < size; column++, index++) {
      const x = ((column + 0.5) * 2) / size - 1;
      const depthSquared = 1 - x * x - y * y;
      if (depthSquared < 0) {
        uv[index] = -1; // Fuera del disco, el fondo permanece transparente.
        continue;
      }

      const z = Math.sqrt(depthSquared);
      const axisX = 0.9199 * x - 0.3922 * y;
      const axisY = 0.3922 * x + 0.9199 * y;
      const longitude = (Math.atan2(axisX, z) / TAU + 0.5) * textureWidth;
      const latitude = (Math.asin(clamp(axisY, -1, 1)) / PI + 0.5) * textureHeight;
      uv[index] = Math.min(textureHeight - 1, Math.floor(latitude)) * textureWidth + longitude;

      // El producto punto con la dirección del sol separa la cara diurna de la nocturna.
      const direct = -0.732 * x - 0.678 * y - 0.065 * z;
      const light = clamp((direct + 0.205) * 0.91);
      const rim = 1 - z;
      shade[index] = clamp(0.028 + 0.94 * light ** 1.26 + 0.074 * rim ** 3) * 255;
      atmosphere[index] = 255 * clamp(
        (rim ** 5 * 0.42 + rim ** 17 * 0.87) * (0.15 + 1.69 * clamp(direct + 0.16)),
      );
    }
  }
  return { size, frame, uv, shade, atmosphere, pixels: new Uint32Array(frame.data.buffer) };
}

export function createCanvasSurface(sphere) {
  const context = sphere.getContext('2d', { alpha: true });
  let texturePixels, textureWidth, textureHeight;
  let palette, projection;
  let lastTime, lastRotation;

  /** Extrae sólo el relieve y deja que el navegador libere el lienzo temporal. */
  function readTexture(texture) {
    const canvas = document.createElement('canvas');
    textureWidth = canvas.width = texture.width;
    textureHeight = canvas.height = texture.height;
    const reader = canvas.getContext('2d', { willReadFrequently: true });
    reader.drawImage(texture, 0, 0);
    const rgba = reader.getImageData(0, 0, textureWidth, textureHeight).data;
    texturePixels = new Uint8Array(textureWidth * textureHeight);
    for (let index = 0; index < texturePixels.length; index++) {
      texturePixels[index] = rgba[index * 4];
    }
    canvas.width = canvas.height = 1;
    projection = null;
  }

  /**
   * Actualiza únicamente las muestras de textura que cambian con el tiempo.
   * La posición CSS del planeta se aplica después, independientemente de estos píxeles.
   * @param {number} planetRadius Radio de referencia en píxeles CSS.
   * @param {boolean} lowDetail Reduce la resolución máxima de 576 a 384.
   * @param {number} pixelRatio Escala del dispositivo.
   * @param {number} orbitTime Segundos del reloj de la escena.
   * @param {number} rotation Giro acumulado en radianes.
   */
  function paintSurface(planetRadius, lowDetail, pixelRatio, orbitTime, rotation) {
    if (!texturePixels || !context) return;
    const scale = lowDetail ? 0.85 : Math.min(1, pixelRatio);
    const size = Math.round(clamp(2 * planetRadius * scale, 224, lowDetail ? 384 : 576));

    if (projection?.size !== size) {
      sphere.width = sphere.height = size;
      palette ??= createPalette();
      projection = projectSphere(context, size, textureWidth, textureHeight);
    } else if (lastTime === orbitTime && lastRotation === rotation) {
      return;
    }

    const { frame, uv, shade, atmosphere, pixels } = projection;
    const offset = ((((rotation / TAU) % 1) + 1) % 1) * textureWidth;
    const wind = Math.floor((0.413 - orbitTime * 0.00232) * textureWidth);
    const cloudOffset = (wind % textureWidth) + textureWidth;
    const lastColumn = textureWidth - 1;

    for (let index = 0; index < uv.length; index++) {
      const sample = uv[index];
      if (sample < 0) continue;
      const base = Math.floor(sample);
      const column = base % textureWidth;
      const rowStart = base - column;
      let shifted = column + (sample - base) - offset;
      if (shifted < 0) shifted += textureWidth;

      // La última columna y la primera son vecinas sobre una esfera.
      const left = Math.floor(shifted);
      const fraction = shifted - left;
      const right = left === lastColumn ? 0 : left + 1;
      const terrain = texturePixels[rowStart + left] * (1 - fraction)
        + fraction * texturePixels[rowStart + right];
      const shear = (index % size) >> 4;
      const clouds = texturePixels[rowStart + ((left + cloudOffset + shear) % textureWidth)];
      const relief = Math.min(255, terrain + Math.max(0, clouds - 122) * 0.38);
      const color = palette[(shade[index] << 8) + Math.floor(relief)];
      pixels[index] = addAtmosphere(color, atmosphere[index]);
    }

    context.putImageData(frame, 0, 0);
    lastTime = orbitTime;
    lastRotation = rotation;
  }

  return { readTexture, paintSurface };
}
