import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aplanar, armarMenu, estaEn, iniciales } from './menu';

test('iniciales toma el primer apellido y el primer nombre', () => {
  assert.equal(iniciales('Orozco Campos, Diego Samuel'), 'OD');
  assert.equal(iniciales('  álvarez '), 'Á');
  assert.equal(iniciales(''), '');
});

test('sin módulos de otros roles, el menú es el común', () => {
  const rutas = (...extras: Parameters<typeof armarMenu>[0]) => armarMenu(extras).flatMap((s) => s.opciones.map((o) => o.a));
  assert.deepEqual(rutas(), ['/', '/carteras', '/clientes']);
  const opcion = (a: string) => ({ a, icono: '', texto: a });
  assert.deepEqual(rutas({ trabajo: [opcion('/x')] }, { equipo: opcion('/equipo'), administracion: [opcion('/y')] }), ['/', '/equipo', '/clientes', '/x', '/y']);
});

test('seguridad es un apartado propio y en el celular se ve sin niveles', () => {
  const menu = armarMenu([{ seguridad: [{ a: '/u', icono: '', texto: 'U', hijas: [{ a: '/s', icono: '', texto: 'S' }] }] }]);
  assert.deepEqual(menu.map(({ titulo }) => titulo), ['Espacio de trabajo', 'Seguridad']);
  assert.deepEqual(aplanar(menu).map(({ a }) => a).slice(-2), ['/u', '/s']);
});

test('la ficha de un cliente mantiene marcado Clientes', () => {
  assert.equal(estaEn('/clientes/19', '/clientes'), true);
  assert.equal(estaEn('/avance', '/'), false);
  assert.equal(estaEn('/carteras', '/'), false);
  assert.equal(estaEn('/carteras', '/equipo'), true);
});
