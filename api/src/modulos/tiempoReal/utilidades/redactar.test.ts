import assert from 'node:assert/strict';
import test from 'node:test';

import type { FilaNovedad } from '../tipos/novedad';
import { leToca, redactar } from './redactar';

const fila = (x: Partial<FilaNovedad>): FilaNovedad => ({
  origen: 'CLIENTE', id: '7', fecha: new Date(), accion: 'CREAR', sobre: 'PUNTO', autorId: 1, persona: 'Ana', clienteId: 5, cliente: 'Bodega', cartera: '010', detalle: null, ...x,
});

test('redacta el aviso y reconoce lo propio', () => {
  const aviso = redactar(fila({}), 1, 'ADMIN');
  assert.deepEqual([aviso.id, aviso.titulo, aviso.texto, aviso.propia], ['H7', 'Ubicación registrada', 'Bodega · Ana', true]);
  assert.equal(redactar(fila({ sobre: 'CONTACTO', accion: 'MODIFICAR' }), 2, 'ADMIN').titulo, 'Contacto actualizado');
  assert.match(redactar(fila({ accion: 'OBSERVAR', detalle: 'La foto está borrosa' }), 2, 'ADMIN').texto, /borrosa/);
  assert.equal(redactar(fila({ origen: 'ACCESO', accion: 'SALIDA' }), 2, 'ADMIN').alerta, false);
});

test('una solicitud de acceso dice quién es y avisa', () => {
  const aviso = redactar(fila({ origen: 'ACCESO', accion: 'ACCESO_SOLICITADO', persona: 'aruiz', autorId: null, detalle: 'Ana', clienteId: null }), 1, 'ADMIN');
  assert.deepEqual([aviso.texto, aviso.persona, aviso.alerta, aviso.propia], ['Ana · aruiz', 'aruiz', true, false]);
});

test('los clientes que llegan del ERP van en un solo aviso, para su cartera', () => {
  const varios = fila({ origen: 'ERP', id: '40', clienteId: null, cliente: null, accion: 'ASIGNADOS', detalle: '3|MINO CHOSICA' });
  assert.deepEqual([redactar(varios, 1, 'ADMIN').id, redactar(varios, 1, 'ADMIN').titulo, redactar(varios, 1, 'ADMIN').texto], ['E40', '3 clientes nuevos asignados', 'MINO CHOSICA']);
  assert.equal(leToca(varios, 'VENDEDOR', new Set(['011'])), false);
});

test('cada persona recibe solo lo suyo', () => {
  assert.equal(leToca(fila({}), 'VENDEDOR', new Set(['010'])), true);
  assert.equal(leToca(fila({}), 'VENDEDOR', new Set(['011'])), false);
  assert.equal(leToca(fila({ cartera: null }), 'SUPERVISOR', new Set(['010'])), false);
  assert.equal(leToca(fila({ origen: 'ACCESO' }), 'SUPERVISOR', new Set(['010'])), false);
  assert.equal(leToca(fila({ origen: 'ACCESO' }), 'ADMIN', undefined), true);
});

test('un cliente inactivado interrumpe a quien supervisa y al vendedor solo le queda en la campana', () => {
  const sale = fila({ origen: 'ERP', accion: 'INACTIVADOS', detalle: '1|MINO CHOSICA' });
  const [admin, supervisor, vendedor, distribucion] = ['ADMIN', 'SUPERVISOR', 'VENDEDOR', 'DISTRIBUCION'].map((rol) => redactar(sale, 1, rol));
  assert.deepEqual([admin!.titulo, admin!.texto, admin!.clienteId], ['Cliente inactivado', 'Bodega · MINO CHOSICA', null]);
  assert.deepEqual([admin!.alerta, supervisor!.alerta, vendedor!.alerta, distribucion!.alerta], [true, true, false, false]);
  const vuelve = redactar(fila({ origen: 'ERP', accion: 'REACTIVADOS', detalle: '1|MINO CHOSICA' }), 1, 'VENDEDOR');
  assert.deepEqual([vuelve.titulo, vuelve.alerta, vuelve.clienteId], ['Cliente reactivado', true, 5]);
});
