import assert from 'node:assert/strict';
import test from 'node:test';

import { atajos, barrasDe, diasDe, rangoDe, tituloDia, tituloRango, ultimosDias } from './periodos';

test('el gráfico tiene todas las barras de lo elegido, también las vacías', () => {
  assert.deepEqual(barrasDe('dia', { desde: '2026-12-30', hasta: '2027-01-02' }), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  // El 1 de octubre de 2026 es jueves: su semana empezó el lunes 28
  const semanas = barrasDe('semana', { desde: '2026-10-01', hasta: '2026-12-27' });
  assert.deepEqual([semanas[0], semanas.at(-1)], ['2026-09-28', '2026-12-21']);
  assert.equal(barrasDe('mes', { desde: '2026-01-15', hasta: '2026-12-31' }).length, 12);
});

test('tocar una barra no sale de lo elegido', () => {
  const rango = { desde: '2026-10-01', hasta: '2026-12-24' };
  assert.deepEqual(rangoDe('semana', '2026-09-28', rango), { desde: '2026-10-01', hasta: '2026-10-04' });
  assert.deepEqual(rangoDe('mes', '2026-12-01', rango), { desde: '2026-12-01', hasta: '2026-12-24' });
});

test('los últimos días incluyen hoy y pasan de mes', () => {
  assert.deepEqual(ultimosDias(14, new Date('2027-01-05T15:00:00Z')), { desde: '2026-12-23', hasta: '2027-01-05' });
});

test('los atajos cuentan desde hoy en Lima', () => {
  // 1 de enero, 02:00 UTC: en Lima todavía es jueves 31 de diciembre
  const [hoy, semana, mes, pasado] = atajos(new Date('2027-01-01T02:00:00Z')).map(({ rango }) => `${rango.desde} ${rango.hasta}`);
  assert.deepEqual([hoy, semana, mes, pasado], ['2026-12-31 2026-12-31', '2026-12-28 2026-12-31', '2026-12-01 2026-12-31', '2026-11-01 2026-11-30']);
});

test('el título dice qué fechas son', () => {
  assert.match(tituloRango({ desde: '2026-12-01', hasta: '2026-12-26' }), /^Del 1 .* al 26 .*2026$/);
  assert.match(tituloRango({ desde: '2026-12-26', hasta: '2026-12-26' }), /^Sábado/);
});

test('la semana va de lunes a domingo y cada día dice su nombre y su fecha', () => {
  const dias = diasDe('2026-12-28');
  assert.deepEqual([dias.length, dias[0], dias[6]], [7, '2026-12-28', '2027-01-03']);
  assert.deepEqual(tituloDia('2026-12-25'), ['Viernes', '25 dic']);
});
