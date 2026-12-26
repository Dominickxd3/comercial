import assert from 'node:assert/strict';
import test from 'node:test';

import { documento } from './documento';

test('distingue el RUC del DNI por la cantidad de dígitos', () => {
  assert.equal(documento('20100000001'), 'RUC 20100000001');
  assert.equal(documento(' 40000001 '), 'DNI 40000001');
  assert.equal(documento('40000001='), 'DNI 40000001=');
  for (const simbolo of ['=', '*', '/', '-', '.', '+']) assert.equal(documento(`20100000001${simbolo}`), `RUC 20100000001${simbolo}`);
  assert.equal(documento('000123456'), 'Documento 000123456');
  assert.deepEqual([documento('00000000'), documento(''), documento(null)], [null, null, null]);
});
