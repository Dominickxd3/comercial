import assert from 'node:assert/strict';
import test from 'node:test';

import { parseReporte } from './reporte.validacion';

const dia = (fecha: Date) => fecha.toISOString().slice(0, 10);

test('los períodos se cortan en la hora de Lima', () => {
  // 1 de enero, 02:00 UTC: en Lima todavía es 31 de diciembre (jueves)
  const ahora = new Date('2027-01-01T02:00:00Z');
  const [hoy, semana, mes] = (['dia', 'semana', 'mes'] as const).map((periodo) => parseReporte({ periodo }, ahora));
  assert.deepEqual([dia(hoy!.desde), dia(hoy!.hasta), dia(hoy!.inicio)], ['2026-12-31', '2027-01-01', '2026-12-18']);
  assert.deepEqual([dia(semana!.desde), dia(semana!.hasta)], ['2026-12-28', '2027-01-04']);
  assert.deepEqual([dia(mes!.desde), dia(mes!.hasta), dia(mes!.inicio)], ['2026-12-01', '2027-01-01', '2026-01-01']);
});
test('una fecha elegida cae en su período y una imposible se rechaza', () => {
  assert.equal(dia(parseReporte({ periodo: 'semana', fecha: '2026-12-27' }).desde), '2026-12-21');
  assert.throws(() => parseReporte({ fecha: '2026-02-31' }));
  assert.throws(() => parseReporte({ fecha: "2026-01-01' OR 1=1" }));
});
