import assert from 'node:assert/strict';
import test from 'node:test';

import { limpiar } from './escribir';

test('cada recuadro acepta solo letras o números, según el dato', () => {
  assert.equal(limpiar('letras', 'José Ñuñez 3 @#!'), 'José Ñuñez  ');
  assert.equal(limpiar('numeros', '+51 987-654 321a'), '51987654321');
  assert.equal(limpiar('texto', 'ortiz cast@@ 40000001='), 'ortiz cast 40000001');
  assert.equal(limpiar('texto', 'Puerta azul #2, <b>'), 'Puerta azul 2 b');
});

test('los signos entran solo donde el dato los necesita', () => {
  assert.equal(limpiar('direccion', 'Av. Perú 123-B, S/N $%&'), 'Av. Perú 123-B, S/N ');
  assert.equal(limpiar('correo', 'compras@mi-empresa.com;'), 'compras@mi-empresa.com');
  assert.equal(limpiar('hora', '4:22 p. m.!'), '4:22 p. m.');
});
