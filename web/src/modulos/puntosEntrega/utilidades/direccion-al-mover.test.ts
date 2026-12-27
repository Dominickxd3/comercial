import assert from 'node:assert/strict';
import test from 'node:test';

import { type Base, direccionAlMover } from './direccion-al-mover';

const base: Base = { direccion: 'Jr. Uno 100, Ate', departamento: 'Lima', provincia: 'Lima', distrito: 'Ate', google: null, punto: { latitude: -12, longitude: -77 }, fija: false };
const lugar = { departamento: 'Lima', provincia: 'Lima', distrito: 'Santa Anita' };
const en = (latitude: number) => ({ punto: { latitude, longitude: -77 }, distrito: 'Ate' });
const LEJOS = -12.001;

test('al llevar el marcador a otra calle cambian la dirección y el distrito', () => {
  const cambio = direccionAlMover(base, en(LEJOS), 'Jr. Dos, cerca del 50, Santa Anita', lugar);
  assert.deepEqual([cambio.direccion, cambio.distrito], ['Jr. Dos, cerca del 50, Santa Anita', 'Santa Anita']);
});

test('en la puerta de al lado, o al volver, queda la dirección exacta', () => {
  assert.equal(direccionAlMover(base, en(-12.0001), 'Jr. Uno, cerca del 104, Ate', lugar).direccion, 'Jr. Uno 100, Ate');
});

test('no pisa lo escrito a mano, la dirección de la guía ni usa un código en vez de la calle', () => {
  assert.deepEqual(direccionAlMover({ ...base, fija: true }, en(LEJOS), 'Jr. Dos, Ate', lugar), {});
  assert.deepEqual(direccionAlMover({ ...base, punto: null }, en(LEJOS), 'Jr. Dos, Ate', lugar), {});
  assert.deepEqual(direccionAlMover(base, en(LEJOS), '3R7W+2G, Ate', lugar), {});
  assert.equal(direccionAlMover({ ...base, punto: null, direccion: '' }, en(LEJOS), 'Jr. Dos, Ate', lugar).direccion, 'Jr. Dos, Ate');
});

test('si pasó a otro distrito y no se sabe cuál, queda por elegir', () => {
  const nada = { departamento: null, provincia: null, distrito: null };
  assert.equal(direccionAlMover(base, en(LEJOS), 'Jr. Dos', nada, true).distrito, null);
  assert.equal('distrito' in direccionAlMover(base, en(LEJOS), 'Jr. Dos', nada), false);
});
