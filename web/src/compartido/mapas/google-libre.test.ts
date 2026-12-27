import assert from 'node:assert/strict';
import test from 'node:test';

import { acercarHacia, agrupar, desdeElCentro, direccionMapa, encuadre, lugarEn } from './google-libre';

const LIMA = { latitude: -12.0464, longitude: -77.03 };

test('el mapa insertado lleva solo las coordenadas y ninguna clave', () => {
  const { origin, searchParams } = new URL(direccionMapa({ latitude: -12.05, longitude: -77.0428001, zoom: 17, satelite: false }));
  assert.equal(origin, 'https://www.google.com');
  assert.deepEqual(Object.fromEntries(searchParams), { ll: '-12.050000,-77.042800', z: '17', t: 'm', hl: 'es', output: 'embed' });
});

test('al arrastrar el mapa, el letrero queda sobre el mismo lugar', () => {
  for (const zoom of [11, 17, 20]) {
    const centro = lugarEn(LIMA, 120, -75, zoom);
    const { x, y } = desdeElCentro(LIMA, centro, zoom);
    assert.ok(Math.abs(x + 120) < 0.01 && Math.abs(y - 75) < 0.01);
  }
});

test('el encuadre deja a todos los clientes a la vista', () => {
  const lugares = [LIMA, { latitude: -11.95, longitude: -77.12 }, { latitude: -12.2, longitude: -76.95 }];
  const centro = encuadre(lugares, 900, 600);
  for (const lugar of lugares) {
    const { x, y } = desdeElCentro(lugar, centro, centro.zoom);
    assert.ok(Math.abs(x) <= 450 && Math.abs(y) <= 300);
  }
  assert.equal(encuadre([LIMA], 900, 600).zoom, 17);
});

test('se acerca hacia el puntero', () => {
  const vista = { ...LIMA, zoom: 14, satelite: false };
  const antes = lugarEn(vista, 200, 90, 14);
  const { x, y } = desdeElCentro(antes, acercarHacia(vista, 15, 200, 90), 15);
  assert.ok(Math.abs(x - 200) < 0.01 && Math.abs(y - 90) < 0.01);
});

test('los que se tapan van juntos, el elegido va aparte y lo que no se ve no se dibuja', () => {
  const marcas = [{ id: 'a', ...LIMA }, { id: 'b', ...LIMA }, { id: 'c', ...LIMA }, { id: 'lejos', latitude: -5, longitude: -80 }];
  const vista = { ...LIMA, zoom: 12, satelite: false };
  assert.deepEqual(agrupar(marcas, vista, 800, 600, null).map((uno) => uno.marcas.length), [3]);
  assert.deepEqual(agrupar(marcas, vista, 800, 600, 'b').map((uno) => uno.marcas.length), [2, 1]);
  assert.equal(agrupar(marcas, { ...vista, zoom: 19 }, 800, 600, null).length, 3);
});
