import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';

import type { Rol } from '../../../comun/tipos/persona';
import { permisosDe } from '../../acceso/utilidades/permisos';
import type { Contexto } from '../../auditoria/tipos/registro';
import type { DatosPunto, PuntoGuardado } from '../tipos/punto';
import { type Apartado, apartadosDe } from '../utilidades/correccion';
import { PuntosService } from './puntos.service';

const datos = { nombre: 'Local', direccion: 'Av. Uno 1', distrito: 'Ate', punto: { latitude: -12, longitude: -77 }, google: null, marcador: null, diferenciaAceptada: false } as unknown as DatosPunto;

/** Guarda la ubicación con ese rol y devuelve el estado con que quedó. */
async function guardar(rol: 'VENDEDOR' | 'SUPERVISOR', antes: Partial<PuntoGuardado>): Promise<string> {
  let quedo = '';
  const guardado = { id: 1, clienteId: 7, direccion: 'Av. Uno 1', distrito: 'Ate', latitude: -12, longitude: -77, googleLatitude: null, googleLongitude: null, fotos: 1, apartados: [], ...antes };
  const cartera = { exigir: async () => ({}), exigirEdicion: async () => undefined };
  const repositorio = { deCliente: async () => [guardado], actualizar: async (...[, , , estado]: [number, Buffer, DatosPunto, string]) => { quedo = estado; return true; } };
  await new PuntosService(cartera as never, repositorio as never).actualizar({ yo: { rol } } as Contexto, 7, 1, Buffer.alloc(8), datos);
  return quedo;
}
const observado = (...pedidos: Apartado[]) => ({ estado: 'OBSERVADO' as const, apartados: apartadosDe('OBSERVADO', pedidos.join()) });

test('el vendedor no cambia una ubicación guardada, salvo que se la pidan', async () => {
  await assert.rejects(guardar('VENDEDOR', { estado: 'CONFIRMADO' }), /ya está guardada/);
  await assert.rejects(guardar('VENDEDOR', observado('fotografias')), /ya está guardada/);
  assert.equal(await guardar('VENDEDOR', observado('ubicacion')), 'CONFIRMADO');
  assert.equal(await guardar('SUPERVISOR', { estado: 'VALIDADO' }), 'CONFIRMADO');
});

test('completa el borrador que nació de una foto', async () => {
  assert.equal(await guardar('VENDEDOR', { estado: 'BORRADOR', latitude: null, longitude: null }), 'CONFIRMADO');
});

test('sin foto, la ubicación guardada queda en borrador y no llega a revisión', async () => {
  assert.equal(await guardar('VENDEDOR', { estado: 'BORRADOR', latitude: null, longitude: null, fotos: 0 }), 'BORRADOR');
  assert.equal(await guardar('SUPERVISOR', { estado: 'BORRADOR', fotos: 0 }), 'BORRADOR');
});

test('si falta corregir otro apartado, sigue observado', async () => {
  assert.equal(await guardar('VENDEDOR', observado('ubicacion', 'contactos')), 'OBSERVADO');
});

/** Servicio con un punto guardado; anota lo que llega a la base. */
function servicio(estado: string, apartados: Apartado[] = []) {
  const hecho: unknown[] = [];
  const guardado = { id: 1, clienteId: 7, direccion: 'Av. Uno 1', distrito: 'Ate', latitude: -12, longitude: -77, googleLatitude: null, googleLongitude: null, fotos: 1, version: '00', principal: true, estado, apartados };
  const repositorio = { deCliente: async () => [guardado], crear: async (nuevo: DatosPunto) => { hecho.push(nuevo.principal); return 2; },
    confirmar: async () => { hecho.push('confirmado'); return true; }, retirar: async () => { hecho.push('retirado'); return true; } };
  return { hecho, puntos: new PuntosService({ exigir: async () => ({}), exigirEdicion: async () => undefined } as never, repositorio as never) };
}
const como = (rol: Rol) => ({ yo: { rol, permisos: permisosDe(rol, {}) } }) as unknown as Contexto;

test('el vendedor no reenvía ni retira lo que ya envió, salvo que le pidan corregirlo', async () => {
  for (const estado of ['CONFIRMADO', 'VALIDADO']) {
    const { hecho, puntos } = servicio(estado);
    await assert.rejects(puntos.confirmar(como('VENDEDOR'), 7, 1, Buffer.alloc(8)), /ya fue enviado/);
    await assert.rejects(puntos.retirar(como('VENDEDOR'), 7, 1), /ya está guardada/);
    assert.deepEqual(hecho, []);
  }
  const { hecho, puntos } = servicio('OBSERVADO', ['fotografias']);
  await puntos.confirmar(como('VENDEDOR'), 7, 1, Buffer.alloc(8));
  assert.deepEqual(hecho, ['confirmado']);
  await assert.rejects(puntos.revisar(como('VENDEDOR'), 7, 1, Buffer.alloc(8), true, null, []), /No tienes este permiso: aprobar/);
});

test('otro punto del vendedor no reemplaza al principal', async () => {
  const { hecho, puntos } = servicio('CONFIRMADO');
  await puntos.crear(como('VENDEDOR'), 7, { ...datos, principal: true });
  await puntos.crear(como('SUPERVISOR'), 7, { ...datos, principal: true });
  assert.deepEqual(hecho, [false, true]);
});
