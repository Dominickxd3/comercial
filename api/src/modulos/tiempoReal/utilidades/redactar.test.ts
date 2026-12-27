import assert from 'node:assert/strict';
import test from 'node:test';

import type { FilaNovedad } from '../tipos/novedad';
import { leToca, redactar } from './redactar';

const fila = (x: Partial<FilaNovedad>): FilaNovedad => ({
  origen: 'CLIENTE', id: '7', fecha: new Date(), accion: 'CREAR', sobre: 'PUNTO', autorId: 1, persona: 'Ana', clienteId: 5, cliente: 'Bodega', cartera: '010', detalle: null, ...x,
});

test('redacta el aviso y reconoce lo propio', () => {
  const aviso = redactar(fila({}), 1);
  assert.deepEqual([aviso.id, aviso.titulo, aviso.texto, aviso.propia], ['H7', 'Ubicación registrada', 'Bodega · Ana', true]);
  assert.equal(redactar(fila({ sobre: 'CONTACTO', accion: 'MODIFICAR' }), 2).titulo, 'Contacto actualizado');
  assert.match(redactar(fila({ accion: 'OBSERVAR', detalle: 'La foto está borrosa' }), 2).texto, /borrosa/);
  assert.equal(redactar(fila({ origen: 'ACCESO', accion: 'SALIDA' }), 2).alerta, false);
});

test('una solicitud de acceso dice quién es y avisa', () => {
  const aviso = redactar(fila({ origen: 'ACCESO', accion: 'ACCESO_SOLICITADO', persona: 'aruiz', autorId: null, detalle: 'Ana', clienteId: null }), 1);
  assert.deepEqual([aviso.texto, aviso.persona, aviso.alerta, aviso.propia], ['Ana · aruiz', 'aruiz', true, false]);
});

test('los clientes que llegan del ERP van en un solo aviso, para su cartera', () => {
  const varios = fila({ origen: 'ERP', id: '40', clienteId: null, cliente: null, detalle: '3|MINO CHOSICA' });
  assert.deepEqual([redactar(varios, 1).id, redactar(varios, 1).titulo, redactar(varios, 1).texto], ['E40', '3 clientes nuevos asignados', 'MINO CHOSICA']);
  assert.equal(leToca(varios, 'VENDEDOR', new Set(['011'])), false);
});

test('cada persona recibe solo lo suyo', () => {
  assert.equal(leToca(fila({}), 'VENDEDOR', new Set(['010'])), true);
  assert.equal(leToca(fila({}), 'VENDEDOR', new Set(['011'])), false);
  assert.equal(leToca(fila({ cartera: null }), 'SUPERVISOR', new Set(['010'])), false);
  assert.equal(leToca(fila({ origen: 'ACCESO' }), 'SUPERVISOR', new Set(['010'])), false);
  assert.equal(leToca(fila({ origen: 'ACCESO' }), 'ADMIN', undefined), true);
});
