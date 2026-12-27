import assert from 'node:assert/strict';
import test from 'node:test';

import { archivoFoto, carpetaDia, nombreCarpeta } from './ruta-archivo';

test('la carpeta sigue el día del Perú, no el de la hora universal', () => {
  assert.deepEqual(carpetaDia(new Date('2026-12-26T14:24:00Z')), ['2026', '12 Diciembre', '26']);
  assert.deepEqual(carpetaDia(new Date('2027-01-01T04:59:00Z')), ['2026', '12 Diciembre', '31']);
  assert.deepEqual(carpetaDia(new Date('2027-01-01T05:00:00Z')), ['2027', '01 Enero', '01']);
});

test('el nombre del cliente siempre sirve como carpeta y no puede salir de su sitio', () => {
  assert.equal(nombreCarpeta('AGRO "EL SOL" S.A.C.'), 'AGRO EL SOL S.A.C');
  assert.equal(nombreCarpeta('MUÑOZ PEÑA / HIJOS'), 'MUÑOZ PEÑA HIJOS');
  assert.equal(nombreCarpeta('..\\..\\otra'), '.. .. otra');
  assert.equal(nombreCarpeta('..'), 'SIN NOMBRE');
  assert.equal(nombreCarpeta('CON'), '_CON');
  assert.ok(nombreCarpeta('A'.repeat(200)).length <= 80);
});

test('el archivo dice qué muestra y no se repite', () => {
  assert.equal(archivoFoto({ id: '3F2504E0-4F89-41D3-9A0C-0305E82C3301', tipo: 'FACHADA' }), 'Fachada del negocio 0305e82c3301.webp');
});
