import assert from 'node:assert/strict';
import test from 'node:test';

import { parsePunto, parsePuntoNuevo, parseRevision } from './punto.validacion';

const COMPLETO = { nombre: 'Local', direccion: 'Av. Uno', departamento: 'Lima', provincia: 'Lima', distrito: 'Ate', referencia: 'Portón azul', horario: 'Lunes, de 8:00 a. m. a 11:00 a. m.', punto: { latitude: -12, longitude: -77 } };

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
  assert.deepEqual(parseRevision({ valida: true, observacion: 'x' }), { valida: true, observacion: null, apartados: [] });
});

test('una corrección dice qué apartados son; sin indicarlo, son los tres', () => {
  assert.deepEqual(parseRevision({ valida: false, observacion: 'Mal', apartados: ['contactos', 'ubicacion'] }).apartados, ['ubicacion', 'contactos']);
  assert.equal(parseRevision({ valida: false, observacion: 'Mal' }).apartados.length, 3);
  for (const apartados of [[], ['otro'], 'ubicacion']) assert.throws(() => parseRevision({ valida: false, observacion: 'Mal', apartados }), /apartado/);
});

test('una foto puede ir antes que la ubicación, pero ese punto no lleva marcador y no se confirma', () => {
  const punto = parsePuntoNuevo({ soloFoto: true, nombre: 'Local', direccion: 'Av. Uno', punto: { latitude: -12, longitude: -77 } });
  assert.deepEqual([punto.punto, punto.distrito], [null, null]);
  assert.throws(() => parsePuntoNuevo({ nombre: 'Local', direccion: 'Av. Uno' }), /departamento/);
});
