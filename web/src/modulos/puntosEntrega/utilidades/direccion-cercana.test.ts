import assert from 'node:assert/strict';
import test from 'node:test';

import { direccionCercana } from './direccion-cercana';

const lugar = (calle: string | null, numero: string | null, distrito: string) => [
  { longText: calle, types: ['route'] }, { longText: numero, types: ['street_number'] }, { longText: distrito, types: ['locality'] }];

test('toma la calle más cercana y el distrito que más se repite', () => {
  assert.equal(direccionCercana([lugar(null, null, 'Ate'), lugar('Jirón Citrinos', null, 'Interior'), lugar('Jirón Citrinos', '120', 'Ate')])?.direccion,
    'Jirón Citrinos, cerca del 120, Ate');
  assert.equal(direccionCercana([lugar(null, null, 'Ate')]), null);
});
