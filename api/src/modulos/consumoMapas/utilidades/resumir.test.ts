import assert from 'node:assert/strict';
import test from 'node:test';

import { resumir } from './resumir';

test('separa lo de hoy, lo del mes y el total de cada día', () => {
  const { servicios, dias } = resumir([
    { dia: '2026-12-02', servicio: 'MAPA', consultas: 4, rechazadas: 1 }, { dia: '2026-12-02', servicio: 'DETALLE', consultas: 2, rechazadas: 0 },
    { dia: '2026-12-01', servicio: 'MAPA', consultas: 10, rechazadas: 0 }, { dia: '2026-11-30', servicio: 'MAPA', consultas: 50, rechazadas: 3 },
  ], '2026-12-02');
  assert.deepEqual(servicios[0], { servicio: 'MAPA', hoy: 4, rechazadas: 1, mes: 14, gratisMes: 10_000 });
  assert.equal(servicios.length, 5);
  assert.deepEqual(dias.map(({ dia, consultas }) => [dia, consultas]), [['2026-12-02', 6], ['2026-12-01', 10], ['2026-11-30', 50]]);
});
