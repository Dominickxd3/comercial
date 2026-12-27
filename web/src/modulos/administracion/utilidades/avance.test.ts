import assert from 'node:assert/strict';
import test from 'node:test';

import type { Cartera } from '../servicios/tipos';
import { avanceDe, avanceGeneral } from './avance';

const cartera = (codigo: string, clientes: number, conPunto: number, conFoto: number, cumplen: number): Cartera =>
  ({ codigo, nombre: codigo, activo: true, clientes, completos: 0, conPunto, conFoto, cumplen, nuevos: 0 });
const carteras = [cartera('A', 6, 4, 3, 2), cartera('B', 4, 1, 1, 1), cartera('C', 5, 5, 5, 5), cartera('D', 3, 0, 0, 0)];
const vendedor = (cuenta: string, suyas: string[], acceso = true) => ({ cuenta, nombre: cuenta, cargo: null, acceso, carteras: suyas, registrados: 0 });

test('suma las carteras de cada vendedor y pone primero a quien más cumple', () => {
  const filas = avanceDe([vendedor('ab', ['A', 'B']), vendedor('c', ['C']), vendedor('d', ['D']), vendedor('fuera', ['D'], false), vendedor('nada', [])], carteras);
  assert.deepEqual(filas.map(({ cuenta, clientes, conPunto, conFoto, cumplen, porcentaje, estado }) => [cuenta, clientes, conPunto, conFoto, cumplen, porcentaje, estado]), [
    ['c', 5, 5, 5, 5, 100, 'AL_DIA'], ['ab', 10, 5, 4, 3, 30, 'EN_PROCESO'], ['d', 3, 0, 0, 0, 0, 'SIN_EMPEZAR'],
    ['fuera', 3, 0, 0, 0, 0, 'SIN_ACCESO'], ['nada', 0, 0, 0, 0, 0, 'SIN_EMPEZAR'],
  ]);
});

test('con una cartera compartida ambos cumplen, pero cada uno conserva lo que registró', () => {
  const filas = avanceDe([{ ...vendedor('uno', ['C']), registrados: 5 }, vendedor('otro', ['C'])], carteras);
  assert.deepEqual(filas.map(({ cuenta, cumplen, registrados }) => [cuenta, cumplen, registrados]), [['uno', 5, 5], ['otro', 5, 0]]);
});

test('en el avance general una cartera compartida cuenta una vez', () => {
  assert.deepEqual(avanceGeneral([vendedor('a', ['A']), vendedor('b', ['A', 'B'])], carteras), { clientes: 10, cumplen: 3 });
  assert.deepEqual(avanceGeneral([], carteras), { clientes: 0, cumplen: 0 });
});
