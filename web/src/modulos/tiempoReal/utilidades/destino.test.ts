import assert from 'node:assert/strict';
import test from 'node:test';

import { destinoDe } from './destino';

test('cada notificación lleva a donde se resuelve', () => {
  const de = (accion: string, clienteId: number | null = null) => destinoDe({ accion, clienteId, persona: 'Ana' });
  assert.equal(de('OBSERVAR', 5).a, '/clientes/5');
  assert.deepEqual(de('ASIGNADOS').filtros, { filtro: 'nuevos' });
  assert.deepEqual([de('USUARIO_CREADO').a, de('USUARIO_CREADO').filtros], ['/usuarios', { buscar: 'Ana' }]);
  assert.deepEqual([de('INGRESO_RECHAZADO').a, de('INGRESO_RECHAZADO').filtros], ['/auditoria', { grupo: 'RECHAZOS', buscar: 'Ana' }]);
  assert.equal(de('ACCESO_SOLICITADO').a, '/usuarios');
  // Solo el administrador entra a Sincronización
  assert.deepEqual([de('INACTIVADOS').a, destinoDe({ accion: 'INACTIVADOS', clienteId: null, persona: null }, true).a], ['/clientes', '/sincronizacion']);
  assert.equal(de('SESION_REEMPLAZADA').filtros?.grupo, 'INGRESOS');
});
