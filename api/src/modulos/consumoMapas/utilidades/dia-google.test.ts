import assert from 'node:assert/strict';
import test from 'node:test';

import { diaGoogle, renuevaEn } from './dia-google';

test('el día de Google cambia a las 3 a. m. de Lima, y a las 2 en su horario de verano', () => {
  assert.equal(diaGoogle(new Date('2026-12-26T07:59:00Z')), '2026-12-25');
  assert.equal(diaGoogle(new Date('2026-12-26T08:00:00Z')), '2026-12-26');
  assert.equal(renuevaEn(new Date('2026-12-26T23:35:00Z')).toISOString(), '2026-12-27T08:00:00.000Z');
  assert.equal(renuevaEn(new Date('2026-07-10T12:00:00Z')).toISOString(), '2026-07-11T07:00:00.000Z');
});
