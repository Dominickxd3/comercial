import assert from 'node:assert/strict';
import test from 'node:test';

import { filtrar } from '../../../compartido/formulario/filtrar';
import { escribirHorario, horaEscrita, horas, leerHorario, SIN_HORARIO } from './horario';

test('el horario se guarda como una frase y se vuelve a leer igual', () => {
  const casos: [string, Parameters<typeof escribirHorario>[0]][] = [
    ['Lunes a sábado, de 6:00 a. m. a 11:00 a. m.', { dias: [0, 1, 2, 3, 4, 5], desde: '06:00', hasta: '11:00' }],
    ['Todos los días, de 10:00 p. m. a 4:30 a. m. del día siguiente', { dias: [0, 1, 2, 3, 4, 5, 6], desde: '22:00', hasta: '04:30' }],
    ['Lunes, miércoles y viernes', { dias: [0, 2, 4], desde: '', hasta: '' }],
    ['Sábado y domingo, hasta las 12:00 p. m.', { dias: [5, 6], desde: '', hasta: '12:00' }],
    ['Martes, desde las 12:30 a. m.', { dias: [1], desde: '00:30', hasta: '' }],
    ['De 8:00 a. m. a 5:00 p. m.', { dias: [], desde: '08:00', hasta: '17:00' }],
    ['', SIN_HORARIO],
  ];
  for (const [texto, horario] of casos) {
    assert.equal(escribirHorario(horario), texto);
    assert.deepEqual(leerHorario(texto), horario);
  }
});

test('las horas van de media en media; el cierre empieza después de la apertura', () => {
  assert.equal(horas().length, 48);
  assert.equal(horas()[12]!.label, '6:00 a. m.');
  assert.equal(horas('08:00')[0]!.value, '08:30');
  assert.equal(horas('08:00').length, 48);
  assert.equal(horas('23:30')[0]!.value, '00:00');
  assert.deepEqual(filtrar(horas(), '6pm').map(({ value }) => value), ['18:00', '18:30']);
  assert.deepEqual(filtrar(horas(), '18:30').map(({ value }) => value), ['18:30']);
});

test('se puede escribir cualquier hora', () => {
  const de = (texto: string, despuesDe?: string) => horaEscrita(texto, despuesDe).map(({ value }) => value);
  assert.deepEqual(de('4:22'), ['04:22', '16:22']);
  assert.deepEqual(de('422'), ['04:22', '16:22']);
  assert.deepEqual(de('4:22', '06:15'), ['16:22', '04:22']);
  assert.deepEqual([de('16:22'), de('1622'), de('4.22 pm'), de('4:22 p. m.'), de('4pm'), de('0:05')].flat(), ['16:22', '16:22', '16:22', '16:22', '16:00', '00:05']);
  assert.deepEqual(de('12:10'), ['12:10', '00:10']);
  assert.deepEqual([...de('4:2'), ...de('25:00'), ...de('4:75'), ...de('16 pm'), ...de('hola')], []);
  assert.equal(horas('', '04:22').length, 49);
  assert.equal(leerHorario('De 4:22 a. m. a 11:07 a. m.')?.desde, '04:22');
});

test('lo escrito a mano de otra forma se respeta', () => {
  assert.equal(leerHorario('lunes a sábado, 6 a 11, tocar el timbre'), null);
});
