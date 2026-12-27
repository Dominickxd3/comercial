import assert from 'node:assert/strict';
import test from 'node:test';

import { type Alrededores, direccionCercana, distancia, type Metros } from './direccion-cercana';

const lima = { departamento: 'Lima', provincia: 'Lima' };
// Una calle pasa a 10 m al norte y otra a 30 m al este; el límite entre distritos corre a 500 m al este
const base: Alrededores = {
  calles: [{ nombre: 'Jirón Uno', linea: [[-300, 10], [300, 10]] }, { nombre: 'Avenida Dos', linea: [[30, -300], [30, 300]] }],
  numeros: [{ numero: '88', en: [22, 0] }, { numero: '120', en: [-15, 15] }, { numero: 'S/N', en: [0, 1] }],
  zonas: [{ nombre: 'Santa Anita', en: [900, 0] }, { nombre: 'Ate Vitarte', en: [-2000, 0] }],
  limites: [[[500, -5000], [500, 5000]]],
};
const mover = (x: number): Alrededores => { const p = ([a, b]: Metros): Metros => [a - x, b]; return { calles: [{ nombre: 'Jirón Uno', linea: [[-90, 10], [90, 10]] }], numeros: [], zonas: base.zonas.map((z) => ({ ...z, en: p(z.en) })), limites: base.limites.map((l) => l.map(p)) }; };

test('mide hasta el tramo más próximo', () => {
  assert.equal(distancia([0, 0], [[-5, 3], [5, 3]]), 3);
  assert.equal(distancia([0, 0], [[3, 4], [30, 4]]), 5);
  assert.equal(distancia([0, 0], [[3, 4]]), Infinity);
});

test('da la calle más próxima y el número de una puerta de esa misma calle', () => {
  assert.equal(direccionCercana(base, { ...lima, distrito: 'Ate', en: [-100, 0] })?.direccion, 'Jirón Uno, cerca del 120, Ate');
});

test('sin una calle cerca no inventa', () => {
  assert.equal(direccionCercana({ ...base, calles: [{ nombre: 'Lejos', linea: [[-300, 200], [300, 200]] }] }, null), null);
});

test('al cruzar el límite cambia al distrito cuyo nombre está de ese lado', () => {
  const hallada = direccionCercana(mover(700), { ...lima, distrito: 'Ate', en: [-700, 0] });
  assert.deepEqual([hallada?.lugar.distrito, hallada?.cruza], ['Santa Anita', false]);
});

test('si cruza y no se sabe a cuál, lo deja por elegir', () => {
  const hallada = direccionCercana({ ...mover(700), zonas: [] }, { ...lima, distrito: 'Ate', en: [-700, 0] });
  assert.deepEqual([hallada?.lugar.distrito, hallada?.cruza], [null, true]);
});

test('sin partida toma la zona sin límites de por medio, con su nombre oficial', () => {
  assert.deepEqual(direccionCercana(base, null)?.lugar, { ...lima, distrito: 'Ate' });
});
