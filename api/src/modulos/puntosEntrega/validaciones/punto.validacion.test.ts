import assert from 'node:assert/strict';
import test from 'node:test';

import { parsePunto, parseRevision } from './punto.validacion';

const COMPLETO = { nombre: 'Local', direccion: 'Av. Uno', departamento: 'Lima', provincia: 'Lima', distrito: 'Ate', referencia: 'Portón azul', punto: { latitude: -12, longitude: -77 } };

test('no se guarda con un dato vacío, pero sí se puede comprobar a medio llenar', () => {
  for (const campo of Object.keys(COMPLETO)) assert.throws(() => parsePunto({ ...COMPLETO, [campo]: null }));
  assert.equal(parsePunto({ nombre: 'Local', direccion: 'Av. Uno' }, false).distrito, null);
});

test('punto: limpia el nombre y revisa las coordenadas', () => {
  const punto = parsePunto({ ...COMPLETO, nombre: ' Puesto  45 ' });
  assert.equal(punto.nombre, 'Puesto 45');
  assert.deepEqual(punto.punto, COMPLETO.punto);
  assert.throws(() => parsePunto({ ...COMPLETO, direccion: '' }), /dirección/);
  assert.throws(() => parsePunto({ ...COMPLETO, punto: { latitude: 95, longitude: 0 } }), /coordenadas/);
});

test('observar pide explicar qué corregir; validar no', () => {
  assert.throws(() => parseRevision({ valida: false }), /observación/);
  assert.deepEqual(parseRevision({ valida: true, observacion: 'x' }), { valida: true, observacion: null });
});
