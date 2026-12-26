import assert from 'node:assert/strict';
import test from 'node:test';

import { parseReporte } from './reporte.validacion';

const dia = (fecha: Date) => fecha.toISOString().slice(0, 10);

test('sin fechas va lo del mes, en la hora de Lima', () => {
  // 1 de enero, 02:00 UTC: en Lima todavía es 31 de diciembre
  const { desde, hasta, periodo } = parseReporte({}, new Date('2027-01-01T02:00:00Z'));
  assert.deepEqual([dia(desde), dia(hasta), periodo], ['2026-12-01', '2027-01-01', 'dia']);
});

test('el último día elegido se incluye y el gráfico se ajusta al largo', () => {
  const de = (desde: string, hasta: string) => parseReporte({ desde, hasta });
  assert.equal(dia(de('2026-12-21', '2026-12-21').hasta), '2026-12-22');
  assert.equal(de('2026-12-01', '2026-12-31').periodo, 'dia');
  assert.equal(de('2026-10-01', '2026-12-31').periodo, 'semana');
  assert.equal(de('2026-01-01', '2026-12-31').periodo, 'mes');
});

test('rechaza fechas imposibles, al revés o de más de dos años', () => {
  assert.throws(() => parseReporte({ desde: '2026-02-31' }));
  assert.throws(() => parseReporte({ desde: "2026-01-01' OR 1=1" }));
  assert.throws(() => parseReporte({ desde: '2026-12-02', hasta: '2026-12-01' }), /anterior/);
  assert.throws(() => parseReporte({ desde: '2020-01-01', hasta: '2026-12-01' }), /dos años/);
});

test('acota a un supervisor y a una cartera', () => {
  const { vendedor, cartera } = parseReporte({ vendedor: 'VGutierrez', cartera: 'S63' });
  assert.deepEqual([vendedor, cartera], ['vgutierrez', 'S63']);
  assert.throws(() => parseReporte({ cartera: "S'6" }));
});
