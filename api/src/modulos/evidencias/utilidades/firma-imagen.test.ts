import assert from 'node:assert/strict';
import test from 'node:test';

import { esImagen } from './firma-imagen';

test('solo pasan JPG, PNG y WebP por su contenido', () => {
  assert.equal(esImagen(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(esImagen(Buffer.from('RIFF0000WEBPVP8 ', 'latin1')), true);
  assert.equal(esImagen(Buffer.from('MZ ejecutable')), false);
  assert.equal(esImagen(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), false);
  assert.equal(esImagen(Buffer.alloc(0)), false);
});
