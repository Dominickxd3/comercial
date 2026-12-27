import assert from 'node:assert/strict';
import test from 'node:test';

import { alcance, enCartera, veVersiones } from './alcance';

test('el vendedor y el supervisor solo ven sus carteras vigentes', () => {
  assert.match(alcance('VENDEDOR', 'c'), /hasta_utc IS NULL AND uc\.cod_cartera = c\.cod_vendedor/);
  assert.equal(alcance('SUPERVISOR', 'c'), alcance('VENDEDOR', 'c'));
  assert.equal(alcance('ADMIN', 'c'), '1 = 1');
});

test('la cartera pedida va como parámetro, nunca como texto', () => {
  assert.equal(enCartera(null, 'v'), '1 = 1');
  assert.equal(enCartera('017', 'v'), 'v.cod_vendedor = @cartera');
  assert.equal(enCartera('sin', 'v'), 'v.cod_vendedor IS NULL');
});

test('las fotos reemplazadas no las ve el vendedor', () => {
  assert.equal(veVersiones('VENDEDOR'), false);
  assert.equal(veVersiones('DISTRIBUCION'), true);
});
