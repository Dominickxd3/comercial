import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';

import type { Contexto } from '../../auditoria/tipos/registro';
import { ClasificacionService } from './clasificacion.service';

/** Cambia a directo un cliente con esos datos; true = se guardó. */
async function cambiar(rol: 'VENDEDOR' | 'SUPERVISOR' | 'ADMIN', { tipo = 'PRINCIPAL', estados = ['CONFIRMADO'], contactos = 1 } = {}): Promise<boolean> {
  let guardado = false;
  const servicio = new ClasificacionService({ exigirEdicion: async () => undefined } as never, { listar: async () => estados.map((estado) => ({ estado })) } as never,
    { listar: async () => Array.from({ length: contactos }, () => ({})) } as never,
    { de: async () => ({ tipo, portal: true, principal: null, terceros: [], totalTerceros: 0 }), guardar: async () => { guardado = true; } } as never);
  await servicio.cambiar({ yo: { rol } } as Contexto, 7, { tipo: 'DIRECTO', principalId: null });
  return guardado;
}

test('con el registro completo el vendedor ya no cambia la clasificación; supervisor y administrador sí', async () => {
  await assert.rejects(cambiar('VENDEDOR'), /ya está guardada/);
  // Ni pedir una corrección ni crear otro punto la vuelven a abrir
  await assert.rejects(cambiar('VENDEDOR', { estados: ['OBSERVADO'] }), /ya está guardada/);
  await assert.rejects(cambiar('VENDEDOR', { estados: ['VALIDADO', 'BORRADOR'] }), /ya está guardada/);
  assert.equal(await cambiar('SUPERVISOR'), true);
  assert.equal(await cambiar('ADMIN'), true);
});

test('mientras falte algo del registro o de la clasificación, el vendedor la completa', async () => {
  assert.equal(await cambiar('VENDEDOR', { contactos: 0 }), true);
  assert.equal(await cambiar('VENDEDOR', { estados: ['BORRADOR'] }), true);
  assert.equal(await cambiar('VENDEDOR', { tipo: 'SIN_CLASIFICAR' }), true);
  assert.equal(await cambiar('VENDEDOR', { tipo: 'TERCERO' }), true);
});
