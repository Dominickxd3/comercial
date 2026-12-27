import assert from 'node:assert/strict';
import test from 'node:test';

import { type Movimiento, visitasDe } from './actividad';

const uno = (id: number, operacion: string, sobre: Movimiento['sobre'], cambios: Partial<Movimiento> = {}): Movimiento =>
  ({ id: String(id), fecha: '2026-12-26T17:38:00Z', operacion, sobre, persona: 'Paredes, Carlos', clienteId: 7, cliente: 'Uno', ...cambios });

test('lo que se hizo en un cliente es una sola fila, sin repetir', () => {
  const visitas = visitasDe([uno(6, 'CREAR', 'FOTO'), uno(5, 'CREAR', 'CONTACTO'), uno(4, 'CREAR', 'FOTO'), uno(3, 'CONFIRMAR', 'PUNTO'), uno(2, 'CREAR', 'PUNTO')], 6);
  assert.equal(visitas.length, 1);
  assert.equal(visitas[0]!.id, '6');
  assert.deepEqual(visitas[0]!.hechos.map(({ texto }) => texto), ['Confirmó ubicación', 'Registró 2 fotografías', 'Registró contacto']);
});

test('otra persona, otro cliente u otro día de Lima son otra fila', () => {
  const filas = [uno(5, 'CREAR', 'FOTO'), uno(4, 'VALIDAR', 'PUNTO', { persona: 'Paz, Ana' }), uno(3, 'CREAR', 'FOTO', { clienteId: 8 }), uno(2, 'CREAR', 'FOTO', { fecha: '2026-12-26T04:59:00Z' })];
  assert.deepEqual(visitasDe(filas, 6).map(({ id }) => id), ['5', '4', '3', '2']);
  assert.equal(visitasDe(filas, 2).length, 2);
  assert.equal(visitasDe(filas, 2)[1]!.hechos[0]!.tono, 'listo');
});

test('cada tema cae siempre en su casilla', () => {
  const textos = (lista: Movimiento[]) => visitasDe(lista, 1)[0]!.casillas.map((casilla) => casilla?.texto ?? null);
  assert.deepEqual(textos([uno(9, 'VALIDAR', 'PUNTO'), uno(8, 'RETIRAR', 'FOTO'), uno(7, 'CREAR', 'FOTO'), uno(6, 'CREAR', 'FOTO'), uno(5, 'CONFIRMAR', 'PUNTO'), uno(4, 'CREAR', 'PUNTO')]), ['Ubicación confirmada', '2 fotos', null, 'Aprobado']);
  assert.deepEqual(textos([uno(2, 'RETIRAR', 'CONTACTO')]), [null, null, 'Contacto retirado', null]);
  assert.deepEqual(textos([uno(3, 'OBSERVAR', 'PUNTO'), uno(2, 'VALIDAR', 'PUNTO')]), [null, null, null, 'Por corregir']);
  assert.deepEqual(textos([uno(1, 'MODIFICAR', 'CLASIFICACION')]), [null, null, null, 'Clasificado']);
});

test('guardar varias veces el mismo contacto no cuenta como varios', () => {
  assert.deepEqual(visitasDe([uno(2, 'MODIFICAR', 'CONTACTO'), uno(1, 'MODIFICAR', 'CONTACTO')], 6)[0]!.hechos.map(({ texto }) => texto), ['Actualizó contacto']);
});
