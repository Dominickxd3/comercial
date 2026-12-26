import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';

import type { Contexto } from '../../auditoria/tipos/registro';
import type { DatosFoto } from '../tipos/foto';
import { FotosService } from './fotos.service';

/** Intenta subir un archivo que no es imagen: si llega a revisarlo, es que el registro estaba abierto. */
async function subir(rol: 'VENDEDOR' | 'ADMIN', apartados: string[], previa: object | null = null): Promise<string> {
  const punto = { id: 1, principal: true, estado: apartados.length ? 'OBSERVADO' : 'CONFIRMADO', apartados, fotos: 1 };
  const servicio = new FotosService({} as never, { editable: async () => punto, listar: async () => [punto] } as never, { listar: async () => [{ puntoId: null }] } as never,
    { foto: async () => previa } as never, {} as never, {} as never);
  return servicio.subir({ yo: { rol } } as Contexto, 7, 1, {} as DatosFoto, Buffer.from('no es una foto'), 'clave');
}

test('el servidor no acepta otra foto del vendedor en un registro completo', async () => {
  await assert.rejects(subir('VENDEDOR', []), /ya están guardadas/);
  await assert.rejects(subir('VENDEDOR', ['contactos']), /ya están guardadas/);
  await assert.rejects(subir('VENDEDOR', ['fotografias']), /No se pudo leer/);
  await assert.rejects(subir('ADMIN', []), /No se pudo leer/);
});

test('una foto que ya había subido se da por guardada aunque el registro se haya cerrado', async () => {
  assert.equal(await subir('VENDEDOR', [], { puntoId: 1 }), 'clave');
});
