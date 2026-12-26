import assert from 'node:assert/strict';
import { test } from 'node:test';

import { distanciaM } from './distancia';

test('mide en metros', () => {
  const lima = { latitude: -12.0464, longitude: -77.0428 };
  assert.equal(distanciaM(lima, lima), 0);
  // Una milésima de grado de latitud son unos 111 m
  assert.equal(distanciaM(lima, { ...lima, latitude: -12.0474 }), 111);
});
