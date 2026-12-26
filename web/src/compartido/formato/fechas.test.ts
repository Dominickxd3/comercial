import assert from 'node:assert/strict';
import test from 'node:test';

import { cuenta, fechaHora } from './fechas';

test('la fecha se lee como hoy, ayer o completa', () => {
  const ahora = new Date(2026, 11, 25, 8, 0);
  assert.match(fechaHora(new Date(2026, 11, 25, 1, 0).toISOString(), ahora), /^hoy, /);
  assert.match(fechaHora(new Date(2026, 11, 24, 23, 0).toISOString(), ahora), /^ayer, /);
  assert.match(fechaHora(new Date(2026, 11, 3).toISOString(), ahora), /2026/);
  assert.equal(fechaHora(null), 'Nunca');
});

test('concordancia', () => {
  assert.equal(cuenta(1, 'cliente', 'clientes'), '1 cliente');
  assert.equal(cuenta(3, 'cliente', 'clientes'), '3 clientes');
});
