import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluarUbicacion } from './evaluar-ubicacion';

const google = { latitude: -12, longitude: -77 };
const base = { direccion: 'Jr. las Margaritas 555, San Juan de Lurigancho', distrito: 'San Juan de Lurigancho', google, punto: google, marcador: null };
const a = (metros: number) => ({ latitude: -12 + metros / 111_195, longitude: -77 });

test('mover el marcador a la puerta no levanta aviso', () => {
  assert.equal(evaluarUbicacion(base).estado, 'COINCIDE');
  assert.equal(evaluarUbicacion({ ...base, punto: a(30), marcador: { direccion: 'Jirón Citrinos', distrito: 'San Juan De Lurigancho' } }).estado, 'COINCIDE');
  assert.equal(evaluarUbicacion({ ...base, punto: a(100), marcador: { direccion: 'Jirón Las Margaritas, cerca del 540', distrito: null } }).estado, 'COINCIDE');
});

test('avisa si quedó lejos, en otra calle o en otro distrito', () => {
  assert.match(evaluarUbicacion({ ...base, punto: a(320) }).motivos.join(), /320 m/);
  assert.match(evaluarUbicacion({ ...base, punto: a(90), marcador: { direccion: 'Jirón Citrinos, cerca del 10', distrito: null } }).motivos.join(), /Jirón Citrinos/);
  const otro = evaluarUbicacion({ ...base, marcador: { direccion: null, distrito: 'Ate' } });
  assert.equal(otro.estado, 'REVISAR');
  assert.match(otro.motivos.join(), /está en Ate/);
});

test('avisa si se escribió otra dirección sin mover el marcador; el número no cuenta', () => {
  const buscado = { direccion: 'Jr. las Margaritas 555, San Juan de Lurigancho', distrito: 'San Juan de Lurigancho' };
  assert.equal(evaluarUbicacion({ ...base, marcador: buscado }).estado, 'COINCIDE');
  assert.equal(evaluarUbicacion({ ...base, direccion: 'Jr. las Margaritas 557', marcador: buscado }).estado, 'COINCIDE');
  assert.equal(evaluarUbicacion({ ...base, direccion: 'Av. Próceres 100', marcador: buscado }).estado, 'REVISAR');
});

test('sin búsqueda en Google compara con la calle del marcador, y sin nada no opina', () => {
  assert.equal(evaluarUbicacion({ ...base, google: null, marcador: { direccion: 'Avenida Wiesse', distrito: null } }).estado, 'REVISAR');
  assert.equal(evaluarUbicacion({ ...base, google: null }).estado, 'SIN_COMPARAR');
  assert.equal(evaluarUbicacion({ ...base, punto: null }).estado, 'SIN_COMPARAR');
});
