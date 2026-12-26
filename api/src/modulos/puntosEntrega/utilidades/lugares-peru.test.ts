import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import lugares from '../datos/lugares-peru.json';
import { problemaLugar } from './lugares-peru';

test('listado del Perú: 25 departamentos con el Callao, 196 provincias y 1893 distritos, sin repetir', () => {
  const provincias = Object.values(lugares).flatMap((lista) => Object.values(lista) as string[][]);
  assert.deepEqual([Object.keys(lugares).length, provincias.length, provincias.flat().length], [25, 196, 1893]);
  assert.ok(provincias.every((distritos) => distritos.length > 0 && new Set(distritos).size === distritos.length));
});

test('la web y el servidor usan el mismo listado', () => {
  const web = join(__dirname, '../../../../../web/src/modulos/puntosEntrega/datos/lugares-peru.json');
  assert.deepEqual(JSON.parse(readFileSync(web, 'utf8')), lugares);
});

test('un lugar tiene que existir y corresponder; incompleto se admite', () => {
  assert.equal(problemaLugar({ departamento: 'Lima', provincia: 'Lima', distrito: 'Lurigancho' }), null);
  assert.equal(problemaLugar({ departamento: 'Callao', provincia: 'Callao', distrito: 'Mi Perú' }), null);
  assert.equal(problemaLugar({ departamento: null, provincia: null, distrito: null }), null);
  assert.equal(problemaLugar({ departamento: 'Lima', provincia: null, distrito: null }), null);
  assert.match(problemaLugar({ departamento: 'Lima', provincia: 'Lima', distrito: 'Ventanilla' })!, /no es un distrito de Lima/);
  assert.match(problemaLugar({ departamento: 'constructor', provincia: null, distrito: null })!, /no es un departamento/);
  assert.match(problemaLugar({ departamento: null, provincia: null, distrito: 'Ate' })!, /departamento/);
});
