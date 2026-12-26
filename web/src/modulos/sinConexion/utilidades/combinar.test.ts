import assert from 'node:assert/strict';
import test from 'node:test';

import type { Punto } from '../../cartera/tipos/cliente';
import type { Pendiente } from '../servicios/cola';
import { mismoContacto, mismoPunto } from './comparar';
import { conPendientes } from './combinar';

const datos = { nombre: 'Local', direccion: 'Av. Uno 1', departamento: null, provincia: null, distrito: 'Lima', referencia: '', horario: '', notas: '', principal: true, punto: { latitude: -12.05, longitude: -77 }, google: null, marcador: null, diferenciaAceptada: false };
const comun = { cuenta: 'a', creado: 0, error: null, ruta: '/clientes/1', clienteId: 1, cliente: 'X', equipo: { motivo: 'TIEMPO' as const } };
const punto: Pendiente = { ...comun, id: 5, tipo: 'PUNTO', puntoId: null, version: '', datos };
const foto: Pendiente = { ...comun, id: 4, tipo: 'FOTO', puntoId: null, clave: 'k', muestra: 'FACHADA', origen: 'CAMARA', imagen: new Blob(), borrador: datos, reemplaza: null };

test('lo pendiente se ve en la ficha, y la foto previa va con su punto', () => {
  const ficha = conPendientes({ puntos: [], contactos: [], fotos: [] }, [foto, punto], () => 'blob:1');
  assert.deepEqual([ficha.puntos[0]!.id, ficha.puntos[0]!.latitude, ficha.fotos[0]!.puntoId, ficha.fotos[0]!.url], [-5, -12.05, -5, 'blob:1']);
});
test('una corrección reemplaza al punto del servidor sin perder su estado', () => {
  const previo = { ...datos, id: 9, estado: 'OBSERVADO', fotos: 2, observacion: 'Mal', modificadoPor: 'Ana' } as unknown as Punto;
  const { puntos } = conPendientes({ puntos: [previo], contactos: [], fotos: [] }, [{ ...punto, puntoId: 9 } as Pendiente], () => '');
  assert.deepEqual([puntos.length, puntos[0]!.estado, puntos[0]!.fotos, puntos[0]!.porSubir], [1, 'OBSERVADO', 2, true]);
});
test('reconoce lo que ya había llegado al servidor', () => {
  const guardado = { ...datos, latitude: -12.05, longitude: -77, referencia: null, horario: null, notas: null } as unknown as Punto;
  assert.equal(mismoPunto(guardado, datos), true);
  assert.equal(mismoPunto({ ...guardado, longitude: -77.1 }, datos), false);
  const contacto = { id: 1, puntoId: null, nombre: 'Ana', cargo: null, telefono: '999', whatsapp: null, correo: null };
  assert.equal(mismoContacto(contacto, { nombre: 'ana ', cargo: '', telefono: '999', whatsapp: '', correo: '', puntoId: null }), true);
});
