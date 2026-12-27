import assert from 'node:assert/strict';
import test from 'node:test';

import { explicar, resumirCopia } from './cambio-erp';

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
