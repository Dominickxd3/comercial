import assert from 'node:assert/strict';
import { test } from 'node:test';

import { primerNombre } from './nombre';

test('saluda con el primer nombre, venga con apellidos delante o no', () => {
  assert.equal(primerNombre('PAREDES LUNA, CARLOS JOSÉ'), 'Carlos');
  assert.equal(primerNombre('Orozco Campos, Ángel'), 'Ángel');
  assert.equal(primerNombre('ventas lima'), 'Ventas');
  assert.equal(primerNombre('Orozco Campos,'), 'Orozco');
  assert.equal(primerNombre(''), '');
});
