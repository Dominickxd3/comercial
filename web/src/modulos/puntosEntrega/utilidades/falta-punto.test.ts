import assert from 'node:assert/strict';
import test from 'node:test';

import { faltaPunto } from './falta-punto';

const COMPLETO = { nombre: 'Local', direccion: 'Jr. Uno 123', departamento: 'Lima', provincia: 'Lima', distrito: 'Ate', referencia: 'Portón azul', horario: 'Lunes a sábado, de 6:00 a. m. a 11:00 a. m.', punto: {} };

test('avisa cada dato vacío y nada si está completo', () => {
  assert.deepEqual(faltaPunto(COMPLETO), {});
  assert.deepEqual(Object.keys(faltaPunto({ ...COMPLETO, referencia: '   ', distrito: null })), ['distrito', 'referencia']);
  assert.equal(Object.keys(faltaPunto({ nombre: '', direccion: '', departamento: null, provincia: null, distrito: null, referencia: '', horario: '', punto: null })).length, 8);
});

test('el horario de visita lleva días y las dos horas', () => {
  const falta = (horario: string) => faltaPunto({ ...COMPLETO, horario }).horario;
  assert.match(falta('')!, /días y las horas/);
  assert.match(falta('De 6:00 a. m. a 11:00 a. m.')!, /un día/);
  assert.match(falta('Lunes, desde las 6:00 a. m.')!, /hasta qué hora/);
  assert.equal(falta('Solo previa cita'), undefined);
});
