import assert from 'node:assert/strict';
import test from 'node:test';

import { recortar } from './recortar';

const avisos = (...niveles: string[]) => niveles.map((nivel, id) => ({ id, nivel }));
const ids = (lista: { id: number }[]) => lista.map(({ id }) => id);

test('una alerta no se pierde porque lleguen avisos comunes', () => {
  assert.deepEqual(ids(recortar(avisos('error', 'info', 'info', 'success', 'info'), 4)), [0, 2, 3, 4]);
  assert.deepEqual(ids(recortar(avisos('info', 'info'), 4)), [0, 1]);
  assert.deepEqual(ids(recortar(avisos('warn', 'warn', 'error', 'warn', 'error'), 4)), [1, 2, 3, 4]);
});
