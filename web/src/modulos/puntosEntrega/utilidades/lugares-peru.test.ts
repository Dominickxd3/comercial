import assert from 'node:assert/strict';
import test from 'node:test';

import { filtrar } from '../../../compartido/formulario/filtrar';
import { cambiarLugar, lugarOficial, opcionesDe } from './lugares-peru';

const de = (departamento: string | null, provincia: string | null, distrito: string | null) => Object.values(lugarOficial({ departamento, provincia, distrito })).join('/');

test('lo que da Google se lleva al nombre del listado', () => {
  assert.equal(de('Lima', 'Lima', 'Lurigancho-Chosica'), 'Lima/Lima/Lurigancho');
  assert.equal(de('Provincia de Lima', 'Lima', 'Ate Vitarte'), 'Lima/Lima/Ate');
  assert.equal(de('Municipalidad Metropolitana de Lima', 'Lima', 'Cercado de Lima 15001'), 'Lima/Lima/Lima');
  assert.equal(de('Callao Region', null, 'Mi Peru'), 'Callao/Callao/Mi Perú');
  assert.equal(de('Cuzco', 'Cuzco', 'Wanchaq'), 'Cusco/Cusco/Wanchaq');
});

test('un nombre que se repite en el país no se adivina', () => {
  assert.equal(de(null, null, 'Miraflores'), '//');
  assert.equal(de('Arequipa', 'Arequipa', 'Miraflores'), 'Arequipa/Arequipa/Miraflores');
  assert.equal(de('Lima', 'Huarochirí', 'Surco'), 'Lima/Huarochirí/Surco');
  assert.equal(de('Lima', 'Lima', 'Surco'), 'Lima/Lima/Santiago de Surco');
  assert.equal(de('Lima', 'Lima', 'No existe'), 'Lima/Lima/');
});

test('al escribir se filtra, sin tildes y con el nombre que usa la gente', () => {
  const nombres = (lista: Parameters<typeof filtrar>[0], escrito: string) => filtrar(lista, escrito).map(({ value }) => value);
  const { departamento, distrito } = opcionesDe({ departamento: 'Lima', provincia: 'Lima', distrito: null });
  assert.deepEqual(nombres(departamento, 'a'), ['Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', ...nombres(departamento, 'a').slice(5)]);
  assert.deepEqual(nombres(departamento, 'JUNIN'), ['Junín']);
  assert.deepEqual(nombres(distrito, 'chosica'), ['Lurigancho']);
  assert.deepEqual(nombres(distrito, 'xyz'), []);
  assert.deepEqual(nombres(departamento, 'cuzco'), ['Cusco']);
  assert.equal(nombres(departamento, '').length, 25);
});

test('las listas dependen una de otra', () => {
  const lima = { departamento: 'Lima', provincia: 'Lima', distrito: 'Ate' };
  assert.equal(opcionesDe(lima).distrito.length, 43);
  assert.deepEqual(cambiarLugar(lima, 'departamento', 'Piura'), { departamento: 'Piura', provincia: null, distrito: null });
  assert.deepEqual(cambiarLugar(lima, 'departamento', 'Callao'), { departamento: 'Callao', provincia: 'Callao', distrito: null });
  assert.deepEqual(cambiarLugar(lima, 'provincia', 'Huaral'), { departamento: 'Lima', provincia: 'Huaral', distrito: null });
});
