import assert from 'node:assert/strict';
import test from 'node:test';

import { porAgregar, repartir } from './tipos-foto';

test('primero se ofrece la del cliente, y lo que ya tiene foto deja de ofrecerse', () => {
  assert.equal(porAgregar([])[0]?.tipo, 'CLIENTE');
  assert.deepEqual(porAgregar([{ tipo: 'CLIENTE' }, { tipo: 'FACHADA' }, { tipo: 'REFERENCIA' }]).map(({ tipo }) => tipo), ['ACCESO', 'OTRA']);
  assert.deepEqual(porAgregar([{ tipo: 'CLIENTE' }, { tipo: 'FACHADA' }, { tipo: 'ACCESO' }, { tipo: 'REFERENCIA' }, { tipo: 'OTRA' }]).map(({ tipo }) => tipo), ['OTRA']);
});

test('cada recuadro pide una foto distinta, y solo la adicional se repite', () => {
  const tipos = (fotos: Parameters<typeof repartir>[0], elegidos: Parameters<typeof repartir>[1]) => repartir(fotos, elegidos).map(({ actual }) => actual.tipo);
  assert.deepEqual(tipos([], [null, null]), ['CLIENTE', 'FACHADA']);
  assert.deepEqual(tipos([], [null, 'FACHADA']), ['CLIENTE', 'FACHADA']);
  assert.deepEqual(tipos([{ tipo: 'FACHADA' }], ['FACHADA', null]), ['CLIENTE', 'ACCESO']);
  assert.deepEqual(tipos([], [null, null, null, null, null, null]), ['CLIENTE', 'FACHADA', 'ACCESO', 'REFERENCIA', 'OTRA', 'OTRA']);
  assert.deepEqual(repartir([], [null, null])[0]!.opciones.map(({ tipo }) => tipo), ['CLIENTE', 'ACCESO', 'REFERENCIA', 'OTRA']);
});
