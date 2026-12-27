import assert from 'node:assert/strict';
import test from 'node:test';

import { avisoDe } from './aviso';
import type { Fila } from './resumir';

const fila = (cambios: Partial<Fila>): Fila => ({ servicio: 'MAPA', hoy: 0, rechazadas: 0, mes: 0, gratisMes: 10_000, ...cambios });

test('avisa al 80 % del día y cuando se agota', () => {
  assert.equal(avisoDe([fila({ hoy: 79 })], 100), null);
  assert.equal(avisoDe([fila({ hoy: 80 })], 100)?.nivel, 'POCO');
  assert.equal(avisoDe([fila({ hoy: 100 })], 100)?.nivel, 'DIA');
  // Google ya rechazó: otro sistema con la misma clave gastó el resto
  assert.equal(avisoDe([fila({ hoy: 40, rechazadas: 1 })], 100)?.nivel, 'DIA');
});

test('pasar lo gratis del mes es lo más urgente, y dice de qué servicio', () => {
  assert.deepEqual(avisoDe([fila({ hoy: 100 }), fila({ servicio: 'TEXTO', mes: 5_000, gratisMes: 5_000 })], 100), { nivel: 'MES', servicio: 'TEXTO', usado: 5_000, tope: 5_000 });
  assert.equal(avisoDe([fila({ mes: 8_000 })], 100)?.nivel, 'POCO_MES');
});
