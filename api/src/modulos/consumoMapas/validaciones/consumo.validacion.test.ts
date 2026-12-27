import assert from 'node:assert/strict';
import test from 'node:test';

import { parseClave, parseConsulta } from './consumo.validacion';

test('la clave se acepta completa y sin nada más', () => {
  const clave = 'Prueba_de-clave-1234567890-abcdefghijk';
  assert.equal(parseClave({ clave: ` ${clave}\n` }), clave);
  for (const mala of ['', 'corta', `${clave} x`, `${clave}';alert(1)`, 5, undefined]) assert.throws(() => parseClave({ clave: mala }), /no parece una clave/);
});

test('solo se cuentan servicios conocidos', () => {
  assert.deepEqual(parseConsulta({ servicio: 'MAPA', rechazada: 'sí' }), { servicio: 'MAPA', rechazada: false });
  assert.throws(() => parseConsulta({ servicio: 'OTRO' }));
});
