import assert from 'node:assert/strict';
import test from 'node:test';

import { type Columna, libroExcel } from './libro';

interface Fila { nombre: string; cuantos: number; cuando: Date | null }
const COLUMNAS: Columna<Fila>[] = [['Cliente', 20, (f) => f.nombre], ['Cuántos', 10, (f) => f.cuantos], ['Cuándo', 18, (f) => f.cuando]];

test('arma un Excel con texto, números y fechas, y también sin filas', async () => {
  const lleno = await libroExcel('Prueba', COLUMNAS, [{ nombre: '=1+1', cuantos: 1_500, cuando: new Date('2026-12-26T14:00:00Z') }, { nombre: 'B', cuantos: 0, cuando: null }]);
  const vacio = await libroExcel('Prueba', COLUMNAS, []);
  // Un .xlsx es un zip: empieza con «PK»
  assert.deepEqual([lleno, vacio].map((libro) => libro.subarray(0, 2).toString()), ['PK', 'PK']);
});
