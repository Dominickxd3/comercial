import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';

import { normalizarFoto } from './normalizar-foto';

test('reduce la foto y le quita los datos ocultos', async () => {
  const original = await sharp({ create: { width: 3_000, height: 1_500, channels: 3, background: '#888888' } })
    .withExif({ IFD0: { Make: 'Celular' } }).jpeg().toBuffer();
  const datos = await sharp((await normalizarFoto(original))!).metadata();
  assert.deepEqual([datos.format, datos.width, datos.height, datos.exif], ['webp', 1_280, 640, undefined]);
});

test('una foto con mucho detalle queda en unos 150 KB, aun en el peor caso', async () => {
  const ruido = await sharp({ create: { width: 500, height: 375, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 40 } } })
    .resize(4_000, 3_000).jpeg({ quality: 95 }).toBuffer();
  const salida = (await normalizarFoto(ruido))!;
  assert.ok(salida.length < 180 * 1_024 && salida.length < ruido.length / 10, `${ruido.length} -> ${salida.length}`);
});

test('rechaza lo que no es una foto', async () => {
  assert.equal(await normalizarFoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')), null);
  assert.equal(await normalizarFoto(Buffer.from([0xff, 0xd8, 0, 1, 2])), null);
});
