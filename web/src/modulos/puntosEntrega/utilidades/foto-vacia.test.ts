import assert from 'node:assert/strict';
import test from 'node:test';

import { esVacia } from './foto-vacia';

/** Una imagen de 1000 puntos con la luz que diga la función. */
const imagen = (luz: (i: number) => number) => Array.from({ length: 1000 }, (_, i) => [luz(i), luz(i), luz(i), 255]).flat();

test('reconoce la cámara tapada, también con un ícono en el centro', () => {
  assert.equal(esVacia(imagen(() => 0)), true);
  assert.equal(esVacia(imagen((i) => (i % 50 === 0 ? 255 : 22))), true);
});

test('una foto con algo a la vista se acepta, aunque sea oscura', () => {
  assert.equal(esVacia(imagen((i) => i % 256)), false);
  assert.equal(esVacia(imagen((i) => (i % 5 === 0 ? 45 : 12))), false);
});
