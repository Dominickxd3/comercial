import assert from 'node:assert/strict';
import test from 'node:test';

import { parseContacto } from './contacto.validacion';

const COMPLETO = { nombre: 'Ana', cargo: 'Compras', telefono: '+51 999-999 999', whatsapp: '999999999', correo: 'ana@empresa.com' };

test('contacto: limpia el número y no acepta datos vacíos', () => {
  assert.equal(parseContacto(COMPLETO).telefono, '51999999999');
  for (const campo of Object.keys(COMPLETO)) assert.throws(() => parseContacto({ ...COMPLETO, [campo]: '  ' }));
  assert.throws(() => parseContacto({ ...COMPLETO, correo: 'x' }), /correo/);
  assert.throws(() => parseContacto({ ...COMPLETO, nombre: 'Ana <3' }), /solo letras/);
  assert.throws(() => parseContacto({ ...COMPLETO, telefono: '99999999a' }), /solo números/);
});
