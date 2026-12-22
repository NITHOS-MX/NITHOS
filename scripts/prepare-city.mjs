// Ejecutar sólo al cambiar el arte original. El navegador recibe un único WebP.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const image = (name) => fileURLToPath(new URL(`../public/images/${name}.webp`, import.meta.url));
const {
  data,
  info: { width, height, channels },
} = await sharp(image('scene-2')).raw().toBuffer({ resolveWithObject: true });
const luma = Buffer.alloc(width * height);
for (let p = 0; p < luma.length; p++) {
  const i = p * channels;
  luma[p] = Math.round(0.213 * data[i] + 0.715 * data[i + 1] + 0.072 * data[i + 2]);
}
const local = await sharp(luma, { raw: { width, height, channels: 1 } })
  .blur(2.2)
  .greyscale()
  .raw()
  .toBuffer();
const ramp = (lo, hi, v) => {
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
// Ámbitos de las torres que sobresalen por encima del tejido urbano.
const towers = [
  [0.18, 0.21, 0.615],
  [0.409, 0.422, 0.665],
  [0.5, 0.514, 0.678],
  [0.662, 0.676, 0.68],
  [0.719, 0.735, 0.573],
  [0.771, 0.786, 0.65],
];
for (let y = Math.floor(height * 0.55); y < height; y++) {
  const v = y / height;
  for (let x = 0; x < width; x++) {
    const u = x / width,
      p = y * width + x,
      i = p * channels;
    let region = ramp(0.7, 0.79, v);
    for (const [a, b, top] of towers) {
      if (u >= a && u <= b)
        region = Math.max(
          region,
          ramp(a, a + 0.002, u) * (1 - ramp(b - 0.002, b, u)) * ramp(top - 0.008, top + 0.003, v),
        );
    }
    region *= 1 - ramp(0.9, 0.96, v);
    if (!region) continue;
    const contrast = luma[p] - local[p];
    const lamp = ramp(4, 26, contrast) * ramp(15, 56, luma[p]);
    // Luminancia local para los cantos; luz cálida sólo donde la fuente ya es cálida.
    const warm = ramp(-5, 15, data[i] - data[i + 2]);
    const detail = Math.max(-4, Math.min(16, contrast * 0.63));
    const lift = region * (detail + ramp(6, 29, luma[p]) * 3 + lamp * 18);
    for (let c = 0; c < 3; c++) {
      const tint = c === 0 ? 9 * warm : c === 2 ? -7 * warm : 0;
      data[i + c] = Math.round(Math.max(0, Math.min(255, data[i + c] + lift + region * lamp * tint)));
    }
  }
}
await sharp(data, { raw: { width, height, channels } })
  .webp({ quality: 94, alphaQuality: 100, effort: 6 })
  .toFile(image('monterrey-noche'));
