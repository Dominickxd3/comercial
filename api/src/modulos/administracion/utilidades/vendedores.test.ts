import assert from 'node:assert/strict';
import test from 'node:test';

import type { UsuarioPortal } from '../tipos/usuario';
import { esCargoComercial, vendedoresDe } from './vendedores';

const usuario = (cuenta: string, cambio: Partial<UsuarioPortal> = {}): UsuarioPortal =>
  ({ id: 1, cuenta, nombre: cuenta, rol: 'VENDEDOR', activo: true, estado: 'HABILITADO', trabajadorId: 1, cargo: null, erpActivo: true, trabajadorVigente: true, carteras: [], ...cambio });
const cuenta = (nombre: string, cargo: string | null) => ({ cuenta: nombre, nombre, carteras: 1, trabajadorId: cargo ? 1 : null, cargo });
const marcadas = new Map(['a', 'b', 'c', 'd', 'e'].map((nombre) => [nombre, ['017']]));

test('distingue los cargos comerciales', () => {
  for (const cargo of ['Ejecutivo Comercial', 'ASESOR COMERCIAL', 'Ejecutiva de Ventas', 'Vendedora']) assert.equal(esCargoComercial(cargo), true, cargo);
  for (const cargo of ['Analista Cobranzas', 'Digitador', '', null]) assert.equal(esCargoComercial(cargo), false, String(cargo));
});

test('lista a quien vende y sigue en la empresa', () => {
  const lista = vendedoresDe(
    [usuario('b'), usuario('admin', { rol: 'ADMIN', cargo: 'Gerente Comercial' }), usuario('cesado', { trabajadorVigente: false }),
      usuario('inactivo', { erpActivo: false }), usuario('g@x.pe', { erpActivo: null, trabajadorVigente: null, carteras: ['S62'] })],
    [cuenta('a', 'Ejecutivo Comercial'), cuenta('c', 'Digitador'), cuenta('d', null), cuenta('vacio', 'Asesor Comercial')], marcadas, new Map());
  assert.deepEqual(lista.map(({ cuenta: quien, acceso, carteras }) => [quien, acceso, carteras]),
    [['a', false, ['017']], ['b', true, ['017']], ['g@x.pe', true, ['S62']]]);
});

test('a quien se le quitó el acceso se le ve sin acceso si su cargo es comercial', () => {
  const lista = vendedoresDe([usuario('a', { activo: false, cargo: 'Ejecutivo Comercial' }), usuario('e', { activo: false })], [], marcadas, new Map());
  assert.deepEqual(lista.map(({ cuenta: quien, acceso }) => [quien, acceso]), [['a', false]]);
});

test('lo registrado es de cada persona, aunque compartan cartera', () => {
  const lista = vendedoresDe([usuario('a', { id: 7 }), usuario('b', { id: 8 })], [cuenta('c', 'Asesor Comercial')], marcadas, new Map([[7, 5]]));
  assert.deepEqual(lista.map(({ cuenta: quien, registrados }) => [quien, registrados]), [['a', 5], ['b', 0], ['c', 0]]);
});
