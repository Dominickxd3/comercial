import assert from 'node:assert/strict';
import test from 'node:test';

import { PERMISOS } from '../../../comun/tipos/persona';
import { aplicables, leerExcepciones, NOMBRE, permisosDe, puede } from './permisos';

test('cada persona empieza con lo de su rol', () => {
  const de = (rol: 'VENDEDOR' | 'DISTRIBUCION') => ({ permisos: permisosDe(rol, {}) });
  assert.deepEqual([puede(de('VENDEDOR'), 'CONT_CREAR'), puede(de('VENDEDOR'), 'CLASIFICAR'), puede(de('VENDEDOR'), 'REPORTES')], [true, true, false]);
  // Nadie aprueba lo suyo y distribución no registra
  assert.deepEqual([puede(de('VENDEDOR'), 'APROBAR'), puede(de('DISTRIBUCION'), 'APROBAR'), puede(de('DISTRIBUCION'), 'UBI_CREAR')], [false, true, false]);
});

test('se quita una sola cosa sin tocar las demás', () => {
  const suyos = permisosDe('VENDEDOR', leerExcepciones('CONT_CREAR-,CONT_CAMBIAR-,CLASIFICAR-,REPORTES+,'));
  assert.deepEqual(suyos, ['MAPA', 'REPORTES', 'UBI_CREAR', 'UBI_CAMBIAR', 'UBI_QUITAR', 'FOTO_AGREGAR', 'FOTO_QUITAR', 'CONT_QUITAR', 'XLS_CLIENTES', 'AVISOS', 'EN_VIVO']);
});

test('lo quitado con la lista corta sigue quitado, y lo nuevo manda', () => {
  const suyos = permisosDe('VENDEDOR', leerExcepciones('FOTO_AGREGAR+,EDITAR-,'));
  assert.deepEqual(suyos, ['MAPA', 'FOTO_AGREGAR', 'XLS_CLIENTES', 'AVISOS', 'EN_VIVO']);
});

test('el vendedor nunca aprueba y el administrador nunca pierde nada', () => {
  assert.equal(permisosDe('VENDEDOR', { APROBAR: true, CORREGIR: true, REVISION: true }).some((uno) => ['APROBAR', 'CORREGIR', 'REVISION'].includes(uno)), false);
  assert.equal(aplicables('VENDEDOR').includes('APROBAR'), false);
  assert.equal(permisosDe('ADMIN', { UBI_CREAR: false }).length, PERMISOS.length);
});

test('un permiso desconocido en la base no hace nada', () => {
  assert.deepEqual(leerExcepciones('OTRO+,MAPA-,'), { MAPA: false });
  assert.deepEqual(leerExcepciones(null), {});
});

test('todos los nombres caben en la auditoría', () => {
  assert.ok(`Se dio: . Se quitó: ${Object.values(NOMBRE).join(', ')}`.length <= 300);
});
