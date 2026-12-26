import assert from 'node:assert/strict';
import test from 'node:test';

import type { Punto } from '../tipos/cliente';
import { contactoCerrado, fotosCompletas, nombresDe, pedidosDe, puntosSinContacto, registrado, ubicacionCerrada } from './correccion';

const punto = (cambio: Partial<Punto>) => ({ id: 1, estado: 'CONFIRMADO', apartados: [], latitude: -12, ...cambio }) as Punto;

test('la ubicación guardada se cierra y se abre solo si la piden', () => {
  assert.equal(ubicacionCerrada(null), false);
  assert.equal(ubicacionCerrada(punto({ latitude: null, estado: 'BORRADOR' })), false);
  assert.equal(ubicacionCerrada(punto({})), true);
  assert.equal(ubicacionCerrada(punto({ porSubir: true })), false);
  assert.equal(ubicacionCerrada(punto({ estado: 'OBSERVADO', apartados: ['fotografias'] })), true);
  assert.equal(ubicacionCerrada(punto({ estado: 'OBSERVADO', apartados: ['ubicacion'] })), false);
});

test('las fotos se cierran cuando el registro está completo', () => {
  const general = [{ puntoId: null }];
  const local = (cambio: Partial<Punto> = {}) => punto({ principal: true, ...cambio });
  const dos = [local(), punto({ id: 2, principal: false })];
  assert.equal(fotosCompletas(null, dos, 0, []), false);
  assert.equal(fotosCompletas(local(), dos, 2, []), false);
  assert.equal(fotosCompletas(local({ latitude: null, estado: 'BORRADOR' }), dos, 1, general), false);
  assert.equal(fotosCompletas(local(), dos, 1, general), true);
  assert.equal(fotosCompletas(local({ estado: 'OBSERVADO', apartados: ['fotografias'] }), dos, 1, general), false);
  assert.equal(fotosCompletas(punto({ id: 2, principal: false }), dos, 1, general), false);
});

test('otro contacto solo se agrega si lo piden o si es el primero de otro punto', () => {
  const general = [{ puntoId: null }];
  const [uno, otro] = [punto({ principal: true }), punto({ id: 2, principal: false })];
  assert.equal(puntosSinContacto([uno], []), null);
  assert.deepEqual(puntosSinContacto([uno], general), []);
  assert.deepEqual(puntosSinContacto([uno, otro], general), [otro]);
  assert.equal(puntosSinContacto([punto({ principal: true, estado: 'OBSERVADO', apartados: ['contactos'] })], general), null);
});

test('un contacto se abre con la corrección de su punto', () => {
  const puntos = [punto({ estado: 'OBSERVADO', apartados: ['contactos'] }), punto({ id: 2 })];
  assert.equal(contactoCerrado({ puntoId: null }, puntos), false);
  assert.equal(contactoCerrado({ puntoId: 1 }, puntos), false);
  assert.equal(contactoCerrado({ puntoId: 2 }, puntos), true);
  assert.equal(contactoCerrado({ puntoId: 2, porSubir: true }, puntos), false);
});

test('sin detalle se piden los tres apartados', () => {
  assert.equal(pedidosDe(punto({ estado: 'OBSERVADO', apartados: undefined })).length, 3);
  assert.equal(nombresDe(['contactos', 'ubicacion', 'fotografias']), 'Ubicación, Fotografías y Contactos');
});

test('la clasificación se cierra con un punto registrado y su contacto', () => {
  assert.equal(registrado([punto({})], []), false);
  assert.equal(registrado([punto({ estado: 'BORRADOR' })], [{}]), false);
  assert.equal(registrado([punto({ estado: 'OBSERVADO' }), punto({ estado: 'BORRADOR' })], [{}]), true);
});
