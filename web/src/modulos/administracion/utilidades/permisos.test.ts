import assert from 'node:assert/strict';
import test from 'node:test';

import type { Permiso } from '../../acceso/contexto/SesionContext';
import { cambiar, gruposDe, personalizado, type PersonaPermisos, resumenDe } from './permisos';

const persona = (activos: Permiso[]): PersonaPermisos => ({ id: 1, cuenta: 'a', nombre: 'A', rol: 'VENDEDOR',
  permisos: (['MAPA', 'REPORTES', 'CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR', 'CLASIFICAR'] as Permiso[]).map((id) => ({ id, activo: activos.includes(id), delRol: id !== 'REPORTES' })) });

test('la lista dice todo, una parte o no', () => {
  const de = (activos: Permiso[]) => Object.fromEntries(resumenDe(persona(activos)).map(({ titulo, texto }) => [titulo, texto]));
  const suyo = de(['MAPA', 'CONT_CREAR', 'CONT_CAMBIAR', 'CLASIFICAR']);
  assert.deepEqual([suyo.Pantallas, suyo.Contactos, suyo['Tipo de cliente'], suyo['Aprobación']], ['Mapa', 'Agregar, cambiar', 'Sí', 'No']);
  assert.equal(de(['CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR']).Contactos, 'Todo');
});

test('no muestra grupos que no se le pueden dar', () => {
  assert.equal(gruposDe(persona([])).some(({ titulo }) => titulo === 'Aprobación'), false);
});

test('al quitar una pantalla se quita lo que la necesita', () => {
  assert.deepEqual(cambiar(['REPORTES', 'XLS_REPORTES', 'MAPA'], ['REPORTES'], false), ['MAPA']);
  assert.deepEqual(cambiar(['MAPA'], ['XLS_CLIENTES', 'XLS_REPORTES'], true), ['MAPA', 'XLS_CLIENTES']);
});

test('reconoce a quien no tiene lo mismo que su rol', () => {
  assert.equal(personalizado(persona(['MAPA', 'CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR', 'CLASIFICAR'])), false);
  assert.equal(personalizado(persona(['MAPA'])), true);
});
