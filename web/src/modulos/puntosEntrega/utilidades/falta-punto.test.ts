import assert from 'node:assert/strict';
import test from 'node:test';

import { faltaPunto } from './falta-punto';

const COMPLETO = { nombre: 'Local', direccion: 'Jr. Uno 123', departamento: 'Lima', provincia: 'Lima', distrito: 'Ate', referencia: 'Portón azul', punto: {} };

test('avisa cada dato vacío y nada si está completo', () => {
  assert.deepEqual(faltaPunto(COMPLETO), {});
  assert.deepEqual(Object.keys(faltaPunto({ ...COMPLETO, referencia: '   ', distrito: null })), ['distrito', 'referencia']);
  assert.equal(Object.keys(faltaPunto({ nombre: '', direccion: '', departamento: null, provincia: null, distrito: null, referencia: '', punto: null })).length, 7);
});
