import assert from 'node:assert/strict';
import test from 'node:test';

import { diferenciasDe } from './diferencias';

const lugar = { latAntes: null, lonAntes: null, latNueva: null, lonNueva: null };

test('muestra solo lo que cambió, con el valor anterior', () => {
  assert.deepEqual(diferenciasDe({ ...lugar, operacion: 'MODIFICAR',
    anteriores: '{"nombre":"Local","direccion":"Av. Uno","referencia":null}', nuevos: '{"nombre":"Local","direccion":"Av. Dos","referencia":"","principal":true}' }),
  [{ campo: 'Dirección', antes: 'Av. Uno', despues: 'Av. Dos' }]);
  assert.deepEqual(diferenciasDe({ ...lugar, operacion: 'MODIFICAR', anteriores: '{"clasificacion":"DIRECTO"}', nuevos: '{"clasificacion":"PRINCIPAL"}' }),
    [{ campo: 'Clasificación', antes: 'DIRECTO', despues: 'PRINCIPAL' }]);
});

test('dice cuánto se movió el marcador y no falla con datos dañados', () => {
  assert.match(diferenciasDe({ operacion: 'MODIFICAR', anteriores: 'x', nuevos: null, latAntes: -12, lonAntes: -77, latNueva: -12.001, lonNueva: -77 })[0]!.despues!, /111 m/);
  assert.deepEqual(diferenciasDe({ ...lugar, operacion: 'RETIRAR', anteriores: '{"nombre":"A"}', nuevos: null }), []);
});
