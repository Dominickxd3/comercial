import assert from 'node:assert/strict';
import test from 'node:test';

import { esCuotaAgotada } from './consumo';

test('distingue la cuota agotada de otros errores', () => {
  assert.equal(esCuotaAgotada({ code: 'RESOURCE_EXHAUSTED', message: 'x' }), true);
  assert.equal(esCuotaAgotada(new Error('Quota exceeded for quota metric')), true);
  assert.equal(esCuotaAgotada(new Error('Failed to fetch')), false);
  assert.equal(esCuotaAgotada(undefined), false);
});
