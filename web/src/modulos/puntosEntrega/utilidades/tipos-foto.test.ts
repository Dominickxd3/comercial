import assert from 'node:assert/strict';
import test from 'node:test';

import { porAgregar } from './tipos-foto';

test('primero se ofrece la fachada, y lo que ya tiene foto deja de ofrecerse', () => {
  assert.equal(porAgregar([])[0]?.tipo, 'FACHADA');
  assert.deepEqual(porAgregar([{ tipo: 'FACHADA' }, { tipo: 'REFERENCIA' }]).map(({ tipo }) => tipo), ['ACCESO', 'OTRA']);
  assert.deepEqual(porAgregar([{ tipo: 'FACHADA' }, { tipo: 'ACCESO' }, { tipo: 'REFERENCIA' }, { tipo: 'OTRA' }]).map(({ tipo }) => tipo), ['OTRA']);
});
