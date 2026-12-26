import assert from 'node:assert/strict';
import test from 'node:test';

import { apartadosDe, cerrado, contactosCompletos, fotosCompletas, textoCorreccion } from './correccion';

const punto = (estado: 'BORRADOR' | 'CONFIRMADO' | 'OBSERVADO' | 'VALIDADO', guardado: string | null = null) => ({ estado, apartados: apartadosDe(estado, guardado) });

test('solo un punto observado tiene apartados por corregir; sin detalle, son todos', () => {
  assert.deepEqual(apartadosDe('OBSERVADO', 'contactos,fotografias'), ['fotografias', 'contactos']);
  assert.equal(apartadosDe('OBSERVADO', null).length, 3);
  assert.deepEqual(apartadosDe('CONFIRMADO', 'fotografias'), []);
});

test('lo guardado se cierra para el vendedor y se abre solo lo que se pidió corregir', () => {
  assert.equal(cerrado('VENDEDOR', 'ubicacion', [punto('CONFIRMADO')]), true);
  assert.equal(cerrado('VENDEDOR', 'ubicacion', [punto('OBSERVADO', 'fotografias')]), true);
  assert.equal(cerrado('VENDEDOR', 'fotografias', [punto('OBSERVADO', 'fotografias')]), false);
  assert.equal(cerrado('SUPERVISOR', 'ubicacion', [punto('VALIDADO')]), false);
});

const local = (estado: Parameters<typeof punto>[0], guardado: string | null = null) => ({ ...punto(estado, guardado), id: 1, principal: true });
const otro = { ...punto('CONFIRMADO'), id: 2, principal: false };
const general = [{ puntoId: null }];

test('con el registro completo el vendedor ya no agrega fotos, salvo que se las pidan', () => {
  const completas = (rol: 'VENDEDOR' | 'SUPERVISOR', uno: ReturnType<typeof local>, contactos: { puntoId: number | null }[]) => fotosCompletas(rol, uno, [local('CONFIRMADO'), otro], contactos);
  assert.equal(completas('VENDEDOR', local('CONFIRMADO'), []), false);
  assert.equal(completas('VENDEDOR', local('BORRADOR'), general), false);
  assert.equal(completas('VENDEDOR', local('CONFIRMADO'), general), true);
  assert.equal(completas('VENDEDOR', local('OBSERVADO', 'contactos'), general), true);
  assert.equal(completas('VENDEDOR', local('OBSERVADO', 'fotografias'), general), false);
  assert.equal(completas('VENDEDOR', local('VALIDADO'), []), true);
  assert.equal(completas('SUPERVISOR', local('VALIDADO'), general), false);
  // Otro punto de entrega espera su propio contacto
  assert.equal(completas('VENDEDOR', otro, general), false);
  assert.equal(completas('VENDEDOR', otro, [{ puntoId: 2 }]), true);
  assert.equal(fotosCompletas('VENDEDOR', otro, [otro], general), true);
});

test('con el contacto guardado el vendedor ya no agrega otro, salvo que se lo pidan', () => {
  assert.equal(contactosCompletos('VENDEDOR', [local('CONFIRMADO')], [], null), false);
  assert.equal(contactosCompletos('VENDEDOR', [local('CONFIRMADO')], general, null), true);
  assert.equal(contactosCompletos('VENDEDOR', [local('CONFIRMADO')], general, 1), true);
  assert.equal(contactosCompletos('VENDEDOR', [local('OBSERVADO', 'fotografias')], general, null), true);
  assert.equal(contactosCompletos('VENDEDOR', [local('OBSERVADO', 'contactos')], general, null), false);
  assert.equal(contactosCompletos('ADMIN', [local('VALIDADO')], general, null), false);
  // El primero de otro punto de entrega sí se puede agregar
  assert.equal(contactosCompletos('VENDEDOR', [local('CONFIRMADO'), otro], general, 2), false);
  assert.equal(contactosCompletos('VENDEDOR', [local('CONFIRMADO'), otro], general, null), true);
});

test('el aviso dice qué apartado hay que corregir', () => {
  assert.equal(textoCorreccion(['fotografias', 'contactos'], 'la foto está oscura'), 'Fotografías, Contactos: la foto está oscura');
});
