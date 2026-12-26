import assert from 'node:assert/strict';
import test from 'node:test';

import { nombreCorto } from './nombre';

test('deja el primer apellido y el primer nombre', () => {
  assert.equal(nombreCorto('Paredes Huamán, Carlos José'), 'Paredes, Carlos');
  assert.equal(nombreCorto('DE LA CRUZ PÉREZ, ANA MARÍA'), 'DE LA CRUZ, ANA');
  assert.equal(nombreCorto('ventas lima'), 'ventas lima');
  assert.equal(nombreCorto('Orozco Campos,'), 'Orozco Campos,');
  assert.equal(nombreCorto(''), '');
});
