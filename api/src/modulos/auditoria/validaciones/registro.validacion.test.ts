import assert from 'node:assert/strict';
import test from 'node:test';

import { parseEquipo } from './registro.validacion';

test('equipo: nunca impide guardar y anota por qué no hay punto', () => {
  assert.deepEqual(parseEquipo({ equipo: { latitude: -12, longitude: -77, accuracy: 8.4 } }),
    { estado: 'OBTENIDA', punto: { latitude: -12, longitude: -77 }, precisionM: 8 });
  assert.equal(parseEquipo({ equipo: { motivo: 'BLOQUEADA' } }).estado, 'DENEGADA');
  assert.equal(parseEquipo({ equipo: { motivo: 'TIEMPO' } }).estado, 'NO_DISPONIBLE');
  assert.equal(parseEquipo(null).estado, 'NO_DISPONIBLE');
});
