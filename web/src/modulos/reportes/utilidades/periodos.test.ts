import assert from 'node:assert/strict';
import test from 'node:test';

import { periodos, titulo } from './periodos';

test('el gráfico tiene todos los períodos, también los vacíos', () => {
  const dias = periodos('dia', '2026-12-25T05:00:00.000Z');
  assert.deepEqual([dias.length, dias[0], dias[7]], [14, '2026-12-25', '2027-01-01']);
  assert.equal(periodos('mes', '2026-01-01')[11], '2026-12-01');
  assert.equal(periodos('semana', '2026-10-05')[11], '2026-12-21');
});
test('el título dice qué período es', () => {
  assert.match(titulo('semana', '2026-12-21'), /^Semana del 21 .* al 27 /);
  assert.match(titulo('mes', '2026-12-01'), /^Diciembre/);
});
