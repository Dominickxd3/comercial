import assert from 'node:assert/strict';
import test from 'node:test';

import { describir, dispositivo, lejos, sinUbicacion, exactitud } from './eventos';

test('el dispositivo se lee en dos palabras', () => {
  assert.equal(dispositivo('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'), 'Android · Chrome');
  assert.equal(dispositivo('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36 Edg/140.0'), 'Windows · Edge');
  assert.equal(dispositivo('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1'), 'iPhone · Safari');
  assert.equal(dispositivo(null), 'Sin dato');
});
test('cada evento se describe con sus palabras', () => {
  assert.equal(describir({ evento: 'CREAR', sobre: 'FOTO' }).texto, 'Registró fotografía');
  assert.equal(describir({ evento: 'VALIDAR', sobre: 'PUNTO' }).texto, 'Aprobó la dirección');
  assert.equal(describir({ evento: 'INGRESO', sobre: null }).texto, 'Inició sesión');
});
test('sin ubicación dice el motivo, y la distancia descuenta el margen', () => {
  assert.match(sinUbicacion({ latitude: null, gps: 'DENEGADA', evento: 'CREAR', sobre: 'PUNTO' })!, /no permitió/);
  assert.equal(sinUbicacion({ latitude: -12, gps: 'OBTENIDA', evento: 'CREAR', sobre: 'PUNTO' }), null);
  assert.equal(lejos({ distanciaM: 400, precisionM: 200 }), false);
  assert.equal(lejos({ distanciaM: 400, precisionM: 20 }), true);
});

test('la exactitud del GPS se dice en palabras', () => {
  assert.equal(exactitud(113), 'Aproximada: la persona pudo estar hasta a 113 metros del punto marcado');
  assert.match(exactitud(8), /^Exacta: .* 8 metros/);
  assert.match(exactitud(4_200), /^Poco exacta: .* 4[.,]2 km/);
});
