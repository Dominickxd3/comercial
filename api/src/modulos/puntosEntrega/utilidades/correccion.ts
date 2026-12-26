import type { Rol } from '../../../comun/tipos/persona';
import type { EstadoPunto } from '../tipos/punto';

export const APARTADOS = ['ubicacion', 'fotografias', 'contactos'] as const;
export type Apartado = typeof APARTADOS[number];
const NOMBRE: Record<Apartado, string> = { ubicacion: 'Ubicación', fotografias: 'Fotografías', contactos: 'Contactos' };

interface Situacion { estado: EstadoPunto; apartados: Apartado[] }

/** Lo que se pidió corregir. Un punto observado sin detalle (anterior al script 012) tiene pedidos los tres. */
export function apartadosDe(estado: EstadoPunto, guardado: string | null): Apartado[] {
  if (estado !== 'OBSERVADO') return [];
  const pedidos = APARTADOS.filter((uno) => guardado?.split(',').includes(uno));
  return pedidos.length ? pedidos : [...APARTADOS];
}

/** «Fotografías, Contactos: la foto está oscura»: así se lee en el aviso y en el historial. */
export const textoCorreccion = (apartados: Apartado[], observacion: string): string =>
  `${apartados.map((uno) => NOMBRE[uno]).join(', ')}: ${observacion}`.slice(0, 300);

/** Lo que el vendedor ya guardó queda cerrado hasta que le pidan corregir ese apartado. A los demás roles no los limita. */
export const cerrado = (rol: Rol, apartado: Apartado, puntos: Situacion[]): boolean =>
  rol === 'VENDEDOR' && !puntos.some(({ apartados }) => apartados.includes(apartado));

interface Lugar { id: number; principal: boolean }
type ConPunto = { puntoId: number | null }[];

/** Un contacto general vale para el punto principal; otro punto de entrega espera el suyo. */
const conContacto = (punto: Lugar, puntos: Lugar[], contactos: ConPunto): boolean =>
  contactos.some(({ puntoId }) => puntoId === punto.id || (puntoId === null && (punto.principal || puntos.length === 1)));

/** Con la ubicación, la foto y el contacto guardados, el vendedor ya no agrega fotos salvo que se las pidan. */
export const fotosCompletas = (rol: Rol, punto: Situacion & Lugar, puntos: Lugar[], contactos: ConPunto): boolean =>
  cerrado(rol, 'fotografias', [punto]) && (punto.estado === 'VALIDADO' || (punto.estado !== 'BORRADOR' && conContacto(punto, puntos, contactos)));

/** Con el contacto guardado, el vendedor ya no agrega otro salvo que se lo pidan o que sea el primero de otro punto. */
export const contactosCompletos = (rol: Rol, puntos: (Situacion & Lugar)[], contactos: ConPunto, destino: number | null): boolean => {
  const suyos = puntos.filter(({ id }) => destino === null || id === destino);
  return contactos.length > 0 && cerrado(rol, 'contactos', suyos) && (destino === null || suyos.every((punto) => conContacto(punto, puntos, contactos)));
};
