import assert from 'node:assert/strict';
import test from 'node:test';

import { motivoCamara, usaCamaraDelSistema } from './camara';

test('solo el celular y la tableta usan la cámara del sistema', () => {
  const es = (userAgent: string, maxTouchPoints = 0) => usaCamaraDelSistema({ userAgent, maxTouchPoints });
  assert.equal(es('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140 Mobile', 5), true);
  assert.equal(es('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), true);
  assert.equal(es('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), true, 'el iPad se presenta como Mac');
  assert.equal(es('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), false);
  assert.equal(es('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140', 10), false);
});

test('cada falla de la cámara dice qué hacer', () => {
  assert.match(motivoCamara('NotAllowedError'), /bloqueada/);
  assert.match(motivoCamara('NotFoundError'), /no tiene una cámara/);
  assert.match(motivoCamara('NotReadableError'), /Otro programa/);
  assert.match(motivoCamara('Otra'), /No se pudo abrir/);
});
