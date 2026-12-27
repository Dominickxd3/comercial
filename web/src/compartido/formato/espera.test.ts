import assert from 'node:assert/strict';
import test from 'node:test';

import { nivelEspera, tiempoEspera } from './espera';

const AHORA = Date.parse('2026-12-26T20:00:00Z');
const hace = (minutos: number) => new Date(AHORA - minutos * 60_000).toISOString();

test('dice cuánto lleva en minutos, horas o días', () => {
  assert.deepEqual([0, 35, 60, 200, 1_440, 3_120].map((minutos) => tiempoEspera(hace(minutos), AHORA)), ['menos de 1 min', '35 min', '1 h', '3 h 20 min', '1 día', '2 días 4 h']);
});

test('avisa a la hora, a las 4 horas y cada día', () => {
  assert.deepEqual([59, 60, 239, 240, 1_439, 1_440, 2_880].map((minutos) => nivelEspera(hace(minutos), AHORA)), [0, 1, 1, 2, 2, 3, 4]);
});
