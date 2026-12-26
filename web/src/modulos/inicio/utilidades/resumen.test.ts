import assert from 'node:assert/strict';
import test from 'node:test';

import { arcos, describirMovimiento, porcentajeExacto, prioridadDe, saludo } from './resumen';

const conteos = { todos: 100, pendientes: 40, observados: 0, incompletos: 0 };

test('el avance del equipo muestra decimales sin redondear a favor', () => {
  assert.deepEqual([porcentajeExacto(1, 140), porcentajeExacto(0, 9), porcentajeExacto(1, 20_000), porcentajeExacto(99_999, 100_000), porcentajeExacto(5, 5)], ['0.71 %', '0 %', '< 0.01 %', '99.99 %', '100 %']);
});

test('cada movimiento se lee como una acción', () => {
  assert.deepEqual([describirMovimiento('CREAR', 'FOTO'), describirMovimiento('CONFIRMAR', 'PUNTO'), describirMovimiento('MODIFICAR', 'CONTACTO'), describirMovimiento('VALIDAR', 'PUNTO')],
    ['Registró fotografía', 'Confirmó ubicación', 'Actualizó contacto', 'Aprobó el registro']);
});

test('la dona se completa, y un solo cliente también se ve', () => {
  const tramos = arcos([1, 0, 2831]);
  assert.ok(tramos[0]!.largo >= 1.5);
  assert.equal(tramos[1]!.largo, 0);
  assert.ok(Math.abs(tramos[2]!.inicio + tramos[2]!.largo + 0.6 - 100) < 0.001);
  assert.deepEqual(arcos([0, 5]), [{ inicio: 0, largo: 0 }, { inicio: 0, largo: 100 }]);
});

test('cada arco mide lo que dice su porcentaje', () => {
  const [directos, , terceros] = arcos([1989, 217, 388, 1, 237]);
  assert.ok(Math.abs(directos!.largo - 70.23) < 4);
  assert.ok(Math.abs(directos!.largo / terceros!.largo - 1989 / 388) < 0.001);
});

test('saluda con la hora de Lima', () => {
  assert.deepEqual(['T13:00:00Z', 'T17:10:00Z', 'T05:00:00Z'].map((hora) => saludo(new Date(`2026-12-26${hora}`))), ['Buenos días', 'Buenas tardes', 'Buenos días']);
  assert.equal(saludo(new Date('2026-12-27T01:00:00Z')), 'Buenas noches');
});

test('al vendedor primero se le pide corregir, luego terminar y luego registrar', () => {
  const titulo = (cambios: object, siguiente?: number) => prioridadDe(true, { ...conteos, ...cambios }, undefined, siguiente);
  assert.equal(titulo({ observados: 2, incompletos: 3 }).titulo, 'Corrige 2 clientes');
  assert.equal(titulo({ incompletos: 1 }).titulo, 'Termina 1 cliente');
  assert.equal(titulo({}, 7).a, '/clientes/7');
  assert.equal(titulo({ pendientes: 0 }).titulo, 'Todos los clientes están completos');
});

test('a quien revisa, primero lo ya corregido', () => {
  assert.equal(prioridadDe(false, conteos, { PENDIENTE: 5, CORREGIDO: 1 }, undefined).titulo, 'Revisa 1 corrección');
  assert.equal(prioridadDe(false, conteos, { PENDIENTE: 1, CORREGIDO: 0 }, undefined).titulo, 'Revisa 1 dirección');
  assert.equal(prioridadDe(false, conteos, { PENDIENTE: 0, CORREGIDO: 0 }, undefined).titulo, 'No tienes nada por revisar');
});
