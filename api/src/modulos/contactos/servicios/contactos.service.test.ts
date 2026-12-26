import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';

import type { Contexto } from '../../auditoria/tipos/registro';
import type { DatosContacto } from '../tipos/contacto';
import { ContactosService } from './contactos.service';

async function crear(rol: 'VENDEDOR' | 'SUPERVISOR', apartados: string[], guardados: object[]): Promise<number> {
  const punto = { id: 1, principal: true, estado: apartados.length ? 'OBSERVADO' : 'CONFIRMADO', apartados, fotos: 1 };
  const servicio = new ContactosService({ exigirEdicion: async () => undefined } as never, { listar: async () => [punto] } as never,
    { deCliente: async () => guardados, crear: async () => 9 } as never);
  return servicio.crear({ yo: { rol } } as Contexto, 7, { puntoId: null, nombre: 'Ana' } as DatosContacto);
}

test('el servidor no acepta otro contacto del vendedor, salvo que se lo pidan corregir', async () => {
  const guardado = [{ id: 3, puntoId: null }];
  assert.equal(await crear('VENDEDOR', [], []), 9);
  await assert.rejects(crear('VENDEDOR', [], guardado), /ya está guardado/);
  await assert.rejects(crear('VENDEDOR', ['fotografias'], guardado), /ya está guardado/);
  assert.equal(await crear('VENDEDOR', ['contactos'], guardado), 9);
  assert.equal(await crear('SUPERVISOR', [], guardado), 9);
});
