import assert from 'node:assert/strict';
import test from 'node:test';

import { solicitudesDe } from './solicitudes';

const fila = (cuenta: string) => ({ cuenta, nombre: 'Nombre escrito', fecha: new Date(), navegador: null });
const directorio = [{ cuenta: 'ANA', nombre: 'Ana Ruiz', carteras: 2, trabajadorId: 7, cargo: 'VENDEDOR' }, { cuenta: 'caja', nombre: 'Caja', carteras: 0, trabajadorId: null, cargo: null }];

test('solo un trabajador vigente del ERP se acepta con un toque', () => {
  const [ana, caja, google] = solicitudesDe([fila('ana'), fila('caja'), fila('x@gmail.com')], directorio);
  assert.deepEqual([ana!.directa, ana!.nombre, ana!.carteras], [true, 'Ana Ruiz', 2]);
  assert.equal(caja!.directa, false);
  assert.deepEqual([google!.directa, google!.google], [false, true]);
});

test('un usuario que ya no está activo en el ERP no aparece', () => {
  assert.deepEqual(solicitudesDe([fila('salio')], directorio), []);
});
