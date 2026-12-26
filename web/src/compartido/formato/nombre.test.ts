import assert from 'node:assert/strict';
import test from 'node:test';

import { nombreCorto, nombreEntre } from './nombre';

test('deja el primer apellido y el primer nombre', () => {
  assert.equal(nombreCorto('Paredes Huamán, Carlos José'), 'Paredes, Carlos');
  assert.equal(nombreCorto('DE LA CRUZ PÉREZ, ANA MARÍA'), 'DE LA CRUZ, ANA');
  assert.equal(nombreCorto('ventas lima'), 'ventas lima');
  assert.equal(nombreCorto('Orozco Campos,'), 'Orozco Campos,');
  assert.equal(nombreCorto(''), '');
});

test('en una lista no deja dos personas iguales', () => {
  const todos = [{ nombre: 'Paredes Huamán, Carlos' }, { nombre: 'Paredes Pinto, Carlos' }, { nombre: 'Paz Soto, Ana' }];
  assert.deepEqual(todos.map(({ nombre }) => nombreEntre(nombre, todos)), ['Paredes Huamán, Carlos', 'Paredes Pinto, Carlos', 'Paz, Ana']);
});
