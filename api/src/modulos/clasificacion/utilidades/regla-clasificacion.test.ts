import assert from 'node:assert/strict';
import test from 'node:test';

import { impedimento } from './regla-clasificacion';

const libre = { totalTerceros: 0 };

test('un tercero lleva un principal de verdad, o ninguno mientras no se sepa', () => {
  assert.equal(impedimento(1, { tipo: 'TERCERO', principalId: 2 }, libre, 'PRINCIPAL'), null);
  assert.equal(impedimento(1, { tipo: 'TERCERO', principalId: null }, libre, null), null);
  assert.match(impedimento(1, { tipo: 'TERCERO', principalId: 2 }, libre, 'DIRECTO') ?? '', /no es principal/);
  assert.match(impedimento(1, { tipo: 'TERCERO', principalId: 1 }, libre, 'PRINCIPAL') ?? '', /propio/);
  assert.match(impedimento(1, { tipo: 'DIRECTO', principalId: 2 }, libre, 'PRINCIPAL') ?? '', /Solo un tercero/);
});

test('un principal con terceros no cambia hasta moverlos', () => {
  assert.match(impedimento(1, { tipo: 'DIRECTO', principalId: null }, { totalTerceros: 3 }, null) ?? '', /3 terceros/);
  assert.equal(impedimento(1, { tipo: 'PRINCIPAL', principalId: null }, { totalTerceros: 3 }, null), null);
});
