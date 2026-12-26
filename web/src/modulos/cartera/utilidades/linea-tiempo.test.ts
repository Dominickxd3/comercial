import assert from 'node:assert/strict';
import test from 'node:test';

import { porDia, tituloDe } from './linea-tiempo';

test('dice qué pasó en pocas palabras y con el género correcto', () => {
  assert.equal(tituloDe({ operacion: 'CREAR', sobre: 'CONTACTO' }), 'Contacto registrado');
  assert.equal(tituloDe({ operacion: 'RETIRAR', sobre: 'FOTO' }), 'Foto anulada');
  assert.equal(tituloDe({ operacion: 'OBSERVAR', sobre: 'PUNTO' }), 'Corrección solicitada');
});

test('agrupa por día sin cambiar el orden', () => {
  const en = (dia: number, hora: number) => ({ fecha: new Date(2026, 11, dia, hora).toISOString() });
  const grupos = porDia([en(26, 9), en(26, 8), en(25, 23), en(20, 10)], new Date(2026, 11, 26, 12));
  assert.deepEqual(grupos.map(({ cambios }) => cambios.length), [2, 1, 1]);
  assert.deepEqual(grupos.slice(0, 2).map(({ dia }) => dia), ['Hoy', 'Ayer']);
  assert.match(grupos[2]!.dia, /20 de diciembre/);
});
