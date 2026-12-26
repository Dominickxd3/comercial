import assert from 'node:assert/strict';
import test from 'node:test';

import { mejores } from './mejores';

test('ordena por parte de la cartera completada y desempata por cantidad', () => {
  const lista = [{ nombre: 'Ana', clientes: 100, completos: 50 }, { nombre: 'Beto', clientes: 10, completos: 9 }, { nombre: 'Caro', clientes: 200, completos: 100 }, { nombre: 'Dani', clientes: 5, completos: 0 }];
  assert.deepEqual(mejores(lista, 3).map(({ nombre }) => nombre), ['Beto', 'Caro', 'Ana']);
  assert.equal(lista[0]!.nombre, 'Ana');
});
