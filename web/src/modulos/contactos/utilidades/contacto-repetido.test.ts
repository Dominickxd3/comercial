import assert from 'node:assert/strict';
import test from 'node:test';

import { contactoRepetido } from './contacto-repetido';

const ana = { id: 1, puntoId: null, nombre: 'Ana Pérez', cargo: 'Compras', telefono: '999888777', whatsapp: '999888777', correo: 'ana@empresa.com' };
const datos = { nombre: 'Ana Pérez', telefono: '999888777', whatsapp: '999888777', correo: 'ana@empresa.com' };

test('reconoce el mismo contacto aunque cambien tildes, mayúsculas o el 51', () => {
  assert.equal(contactoRepetido({ ...datos, nombre: ' ana  perez ', telefono: '+51 999 888 777', correo: 'ANA@empresa.com' }, [ana], null)?.igual, true);
});

test('dice qué coincide y no se compara consigo mismo', () => {
  const otro = { nombre: 'Luis', telefono: '999888777', whatsapp: '911222333', correo: 'luis@empresa.com' };
  const repetido = contactoRepetido(otro, [ana], null);
  assert.deepEqual([repetido?.igual, repetido?.coincide], [false, ['teléfono']]);
  assert.equal(contactoRepetido({ ...otro, telefono: '911222333' }, [ana], null), null);
  assert.equal(contactoRepetido(datos, [ana], 1), null);
});
