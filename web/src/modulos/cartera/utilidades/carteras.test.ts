import assert from 'node:assert/strict';
import test from 'node:test';

import { buscarCarteras, buscarVendedores, nombresCarteras } from './carteras';

const cartera = (codigo: string, nombre: string | null) => ({ codigo, nombre, clientes: 1, nuevos: 0, completos: 0 });
const todas = [cartera('017', 'MINO NORTE 02'), cartera('S62', 'Región Ica'), cartera('sin', null)];
const codigos = (texto: string) => buscarCarteras(todas, texto).map(({ codigo }) => codigo);

test('busca carteras por nombre o código, sin tildes', () => {
  assert.deepEqual(codigos(''), ['017', 'S62', 'sin']);
  assert.deepEqual(codigos('norte mino'), ['017']);
  assert.deepEqual(codigos('region'), ['S62']);
  assert.deepEqual(codigos('s62'), ['S62']);
  assert.deepEqual(codigos('sin cartera'), ['sin']);
});

test('busca vendedores por su nombre o por una de sus carteras', () => {
  const lista = [{ cuenta: 'apena', nombre: 'Peña, Ana', cargo: 'Asesor Comercial', suyas: [todas[0]!] }, { cuenta: 'jsoto', nombre: 'Soto, José', cargo: null, suyas: [todas[1]!] }];
  const cuentas = (texto: string) => buscarVendedores(lista, texto).map(({ cuenta }) => cuenta);
  assert.deepEqual(cuentas(''), ['apena', 'jsoto']);
  assert.deepEqual(cuentas('ana pena'), ['apena']);
  assert.deepEqual(cuentas('ica'), ['jsoto']);
  assert.deepEqual(cuentas('nadie'), []);
});

test('nombra las carteras y pone primero la que se busca', () => {
  assert.equal(nombresCarteras(todas), 'MINO NORTE 02, Región Ica, sin');
  assert.equal(nombresCarteras(todas, 'ica'), 'Región Ica, MINO NORTE 02, sin');
  assert.equal(nombresCarteras(todas, 'nadie'), 'MINO NORTE 02, Región Ica, sin');
  assert.equal(nombresCarteras([]), '');
});
