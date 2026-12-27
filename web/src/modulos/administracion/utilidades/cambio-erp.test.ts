import assert from 'node:assert/strict';
import test from 'node:test';

import { explicar, porDia, resumirCopia } from './cambio-erp';

test('los cambios se leen sin códigos del ERP', () => {
  assert.equal(explicar({ tipo: 'CLASIFICACION', antes: '210004', despues: '210001' }), 'De Otros a Directo');
  assert.equal(explicar({ tipo: 'CLASIFICACION', antes: null, despues: '210002' }), 'De Sin clasificar a Tercero');
  assert.equal(explicar({ tipo: 'NUEVO', antes: null, despues: 'NORTE' }), 'Entró a la cartera NORTE');
  assert.equal(explicar({ tipo: 'NUEVO', antes: null, despues: null }), 'Llegó sin cartera asignada');
  assert.equal(explicar({ tipo: 'CARTERA', antes: 'NORTE', despues: null }), 'De NORTE a sin cartera');
});

test('una copia dice solo lo que trajo', () => {
  assert.equal(resumirCopia({ nuevos: 1, modificados: 0, reasignados: 2, retirados: 534 }), '1 cliente nuevo · 2 cambiaron de cartera · 534 inactivados');
  assert.equal(resumirCopia({ nuevos: null, modificados: null, reasignados: 0, retirados: null }), 'No trajo cambios');
});

test('los cambios se agrupan por día, el más reciente primero', () => {
  const de = (dia: number, hora: number) => ({ fecha: new Date(2026, 11, dia, hora).toISOString() });
  const grupos = porDia([de(27, 18), de(27, 9), de(26, 23), de(25, 7)], new Date(2026, 11, 27, 20));
  assert.deepEqual(grupos.map(([dia, suyos]) => [dia, suyos.length]), [['Hoy', 2], ['Ayer', 1], ['Viernes, 25 de diciembre', 1]]);
});
