import assert from 'node:assert/strict';
import test from 'node:test';

import { parsePermisos } from '../validaciones/permisos.validacion';
import { describirCambio, excepcionesDe } from './cambios';

test('solo se guarda lo que difiere del rol', () => {
  const guardado = Object.fromEntries(excepcionesDe('VENDEDOR', ['MAPA', 'UBI_CREAR', 'UBI_CAMBIAR', 'UBI_QUITAR', 'FOTO_AGREGAR', 'FOTO_QUITAR', 'CONT_QUITAR', 'CLASIFICAR', 'XLS_CLIENTES', 'EN_VIVO', 'REPORTES']));
  assert.deepEqual(Object.entries(guardado).filter(([, valor]) => valor !== null), [['REPORTES', true], ['CONT_CREAR', false], ['CONT_CAMBIAR', false], ['AVISOS', false]]);
});

test('la auditoría dice qué se dio y qué se quitó', () => {
  assert.equal(describirCambio('VENDEDOR', ['MAPA', 'CLASIFICAR'], ['MAPA', 'REPORTES']), 'Se dio: Reportes. Se quitó: Tipo de cliente');
  assert.equal(describirCambio('VENDEDOR', ['MAPA'], ['MAPA', 'APROBAR']), null);
});

test('no se aceptan permisos inventados', () => {
  assert.throws(() => parsePermisos({ permisos: ['TODO'] }));
  assert.throws(() => parsePermisos({}));
  assert.deepEqual(parsePermisos({ permisos: ['MAPA', 'MAPA'] }), ['MAPA']);
});
