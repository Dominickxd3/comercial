import assert from 'node:assert/strict';
import test from 'node:test';

import { contorno } from './circulo';

test('el círculo se cierra y mide lo pedido en Lima', () => {
  const puntos = contorno({ latitude: -12.05, longitude: -77.04 }, 1_000);
  assert.deepEqual(puntos[0], puntos.at(-1));
  const norte = Math.max(...puntos.map(([, latitud]) => latitud));
  const este = Math.max(...puntos.map(([longitud]) => longitud));
  assert.ok(Math.abs((norte + 12.05) * 111_195 - 1_000) < 5);
  assert.ok(Math.abs((este + 77.04) * 111_195 * Math.cos((12.05 * Math.PI) / 180) - 1_000) < 5);
});
