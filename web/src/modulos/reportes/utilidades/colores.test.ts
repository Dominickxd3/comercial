import assert from 'node:assert/strict';
import test from 'node:test';

import { coloresDe } from './colores';

test('cada persona tiene su color y lo conserva al filtrar', () => {
  const todos = coloresDe(['1', '2', '3', '4', '5', '6', '7']);
  assert.equal(new Set(todos.values()).size, 6);
  assert.equal(todos.has('7'), false);
  const filtrado = coloresDe(['3', '7'], todos);
  assert.equal(filtrado.get('3'), todos.get('3'));
  assert.notEqual(filtrado.get('7'), filtrado.get('3'));
});

test('dos personas en pantalla nunca comparten color', () => {
  const antes = new Map([['1', '#0d9488'], ['2', '#0d9488']]);
  assert.equal(new Set(coloresDe(['1', '2'], antes).values()).size, 2);
});
