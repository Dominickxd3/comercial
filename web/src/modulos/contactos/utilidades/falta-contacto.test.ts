import assert from 'node:assert/strict';
import test from 'node:test';

import { faltaContacto } from './falta-contacto';

const COMPLETO = { nombre: 'Ana', cargo: 'Compras', telefono: '999 999 999', whatsapp: '+51 999-999-999', correo: 'ana@empresa.com' };

test('avisa lo vacío y lo mal escrito', () => {
  assert.deepEqual(faltaContacto(COMPLETO), {});
  assert.equal(Object.keys(faltaContacto({ nombre: ' ', cargo: '', telefono: '', whatsapp: '', correo: '' })).length, 5);
  assert.deepEqual(Object.keys(faltaContacto({ ...COMPLETO, telefono: 'abc', correo: 'ana@' })), ['telefono', 'correo']);
});
