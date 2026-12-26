import assert from 'node:assert/strict';
import { test } from 'node:test';

import { armarMenu, estaEn, iniciales } from './menu';

test('iniciales toma el primer apellido y el primer nombre', () => {
  assert.equal(iniciales('Orozco Campos, Diego Samuel'), 'OD');
  assert.equal(iniciales('  álvarez '), 'Á');
  assert.equal(iniciales(''), '');
});

test('sin módulos de otros roles, el menú es el común', () => {
  const rutas = (...extras: Parameters<typeof armarMenu>[0]) => armarMenu(extras).flatMap((s) => s.opciones.map((o) => o.a));
  assert.deepEqual(rutas(), ['/', '/carteras', '/clientes', '/mapa']);
  const opcion = (a: string) => ({ a, icono: '', texto: a });
  assert.deepEqual(rutas({ trabajo: [opcion('/x')] }, { equipo: opcion('/equipo'), administracion: [opcion('/y')] }), ['/', '/equipo', '/clientes', '/mapa', '/x', '/y']);
});

test('la ficha de un cliente mantiene marcado Clientes', () => {
  assert.equal(estaEn('/clientes/19', '/clientes'), true);
  assert.equal(estaEn('/avance', '/'), false);
  assert.equal(estaEn('/carteras', '/'), false);
  assert.equal(estaEn('/carteras', '/equipo'), true);
});
