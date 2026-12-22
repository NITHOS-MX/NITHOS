/**
 * Compara las vistas quietas y, con --clock, las capturas de la intro a tiempo fijo.
 * Ejemplo: node scripts/compare-views.mjs antes despues --clock
 */
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const [before, after, option] = process.argv.slice(2);
assert(
  before && after && resolve(before) !== resolve(after),
  'Indica dos carpetas distintas de capturas',
);
const measurements = async (folder) => JSON.parse(await readFile(join(folder, 'medidas.json'), 'utf8'));
const reference = await measurements(before);
const current = await measurements(after);
const expected = reference.map(({ viewport, id }) => `${viewport}-vista-${id}.png`);
if (option === '--clock') {
  for (const width of [390, 1366]) {
    for (const step of ['palabra', 'particulas', 'llegada']) expected.push(`${width}-reloj-${step}.png`);
  }
}
const readPixels = (file) => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
let different = 0;
for (const name of expected) {
  const original = await readPixels(join(before, name));
  const candidate = await readPixels(join(after, name));
  const { width, height, channels } = original.info;
  assert.equal(candidate.info.width, width, name);
  assert.equal(candidate.info.height, height, name);
  assert.equal(channels, 3);
  assert.equal(candidate.info.channels, channels);
  let changed = 0;
  let aboveThreshold = 0;
  for (let offset = 0; offset < original.data.length; offset += channels) {
    let difference = 0;
    for (let channel = offset; channel < offset + channels; channel++) {
      difference = Math.max(difference, Math.abs(original.data[channel] - candidate.data[channel]));
    }
    if (difference > 0) changed++;
    if (difference > 16) aboveThreshold++;
  }
  if (changed) {
    console.log(name, { changed, aboveThreshold, pixels: width * height });
    different++;
  }
}
console.log(`${expected.length - different}/${expected.length} capturas idénticas en RGB`);
// Un solo cambio de geometría merece investigación, aunque afecte pocos píxeles.
assert.deepEqual(current, reference, 'Cambió el tamaño o la posición de una sección');
console.log(`${current.length} medidas de sección sin cambios`);
