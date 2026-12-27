import assert from 'node:assert/strict';
import test from 'node:test';

import { escala } from './escala';

test('el eje va en números enteros y redondos', () => {
  assert.deepEqual(escala(0), [0, 1]);
  assert.deepEqual(escala(2), [0, 1, 2]);
  assert.deepEqual(escala(18), [0, 5, 10, 15, 20]);
  assert.deepEqual(escala(90), [0, 20, 40, 60, 80, 100]);
  assert.equal(escala(1234).at(-1), 1500);
});
