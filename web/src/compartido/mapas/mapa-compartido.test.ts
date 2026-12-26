import assert from 'node:assert/strict';
import test from 'node:test';

import { crearReserva } from './mapa-compartido';

test('el mapa se crea una vez y se reutiliza; otro solo si el primero está en uso', () => {
  let creados = 0;
  const { tomar, dejar } = crearReserva(() => ({ numero: ++creados }));
  const primero = tomar();
  dejar(primero);
  dejar(primero);
  assert.equal(tomar(), primero);
  assert.equal(tomar().numero, 2);
  assert.equal(creados, 2);
});
