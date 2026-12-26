import assert from 'node:assert/strict';
import test from 'node:test';

import { trabajadorDe } from './trabajador-de-cuenta';

const vigentes = ['PEÑA RÍOS ANA LUCÍA', 'SOTO VERA CARLOS', 'SOTO VERA JOSE LUIS', 'SOTO VERA JOSE MARIA'].map((nombre, id) => ({ id, nombre }));
const de = (cuenta: string) => trabajadorDe(cuenta, vigentes)?.id ?? null;

test('enlaza la cuenta con su trabajador vigente, sin tildes ni orden', () => {
  assert.equal(de('Pena Rios, Ana'), 0);
  assert.equal(de('Ana Lucia Peña'), 0);
  assert.equal(de('Soto Vera, Carlos Alberto'), 1);
});

test('no enlaza a quien ya no está, a cuentas genéricas ni si hay duda', () => {
  assert.equal(de('Soto Vera, Miguel'), null);
  assert.equal(de('Usuario de facturacion'), null);
  assert.equal(de('Soto Vera, Jose'), null);
  assert.equal(de(''), null);
});
