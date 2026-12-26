import assert from 'node:assert/strict';
import test from 'node:test';

import { dePaquete, type Paquete } from './paquete';

const cliente = (id: number, nombre: string, x = {}) => ({ id, nombre, codigo: `C${id}`, ruc: null, tipo: 'DIRECTO', carteraCodigo: '010', completo: false, ...x });
const paquete = { clientes: [cliente(1, 'Bodega Ñañez'), cliente(2, 'Pollería', { completo: true, carteraCodigo: null })], puntos: [{ id: 7, clienteId: 1 }], contactos: [], fotos: [] } as unknown as Paquete;

test('responde fichas y listas como la API', () => {
  assert.equal((dePaquete(paquete, '/clientes/1') as { nombre: string }).nombre, 'Bodega Ñañez');
  assert.deepEqual(dePaquete(paquete, '/clientes/1/puntos'), { puntos: [{ id: 7, clienteId: 1 }] });
  assert.equal(dePaquete(paquete, '/clientes/99'), null);
  assert.equal((dePaquete(paquete, '/clientes?q=nanez&filtro=pendientes') as { total: number }).total, 1);
  assert.equal((dePaquete(paquete, '/clientes?cartera=sin&filtro=todos') as { total: number }).total, 1);
  assert.equal(dePaquete(paquete, '/resumen?cartera='), null);
});
