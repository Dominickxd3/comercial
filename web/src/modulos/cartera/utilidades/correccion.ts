import type { Apartado, Contacto, Punto } from '../tipos/cliente';

export const APARTADOS: { id: Apartado; texto: string; icono: string }[] = [
  { id: 'ubicacion', texto: 'Ubicación', icono: 'pi-map-marker' },
  { id: 'fotografias', texto: 'Fotografías', icono: 'pi-camera' },
  { id: 'contactos', texto: 'Contactos', icono: 'pi-user' },
];

type Situacion = Pick<Punto, 'estado' | 'apartados'>;

/** Lo que se pidió corregir. Una copia guardada antes de este cambio no lo dice: son los tres. */
export const pedidosDe = (punto: Situacion | null): Apartado[] =>
  (punto?.estado === 'OBSERVADO' ? punto.apartados ?? APARTADOS.map(({ id }) => id) : []);

/** «Fotografías y Contactos». */
export const nombresDe = (pedidos: Apartado[]): string => APARTADOS.filter(({ id }) => pedidos.includes(id)).map(({ texto }) => texto).join(', ').replace(/, ([^,]*)$/, ' y $1');

/** El vendedor ya la guardó: solo se mira. Lo que todavía no sube se puede corregir. */
export const ubicacionCerrada = (punto: Punto | null): boolean =>
  punto !== null && !punto.porSubir && punto.latitude !== null && !pedidosDe(punto).includes('ubicacion');

type ConPunto = Pick<Contacto, 'puntoId'>[];
/** Un contacto general vale para el punto principal; otro punto de entrega espera el suyo. */
const conContacto = (punto: Punto, puntos: Punto[], contactos: ConPunto): boolean =>
  contactos.some(({ puntoId }) => puntoId === punto.id || (puntoId === null && (punto.principal || puntos.length === 1)));

/** Con la ubicación, la foto y el contacto guardados ya no se agregan fotos, salvo que las pidan. Misma regla que en el servidor. */
export const fotosCompletas = (punto: Punto | null, puntos: Punto[], fotos: number, contactos: ConPunto): boolean =>
  punto !== null && !pedidosDe(punto).includes('fotografias') && (punto.estado === 'VALIDADO' || (punto.latitude !== null && fotos > 0 && conContacto(punto, puntos, contactos)));

/** Puntos a los que el vendedor todavía puede agregar un contacto; null = a cualquiera. Misma regla que en el servidor. */
export const puntosSinContacto = (puntos: Punto[], contactos: ConPunto): Punto[] | null =>
  (contactos.length === 0 || puntos.some((punto) => pedidosDe(punto).includes('contactos')) ? null : puntos.filter((punto) => !conContacto(punto, puntos, contactos)));

export const contactoCerrado = (contacto: Pick<Contacto, 'puntoId' | 'porSubir'>, puntos: (Situacion & Pick<Punto, 'id'>)[]): boolean =>
  !contacto.porSubir && !puntos.some((punto) => (contacto.puntoId === null || contacto.puntoId === punto.id) && pedidosDe(punto).includes('contactos'));

/** Un punto registrado y su contacto: el vendedor ya no cambia la clasificación. Misma regla que en el servidor. */
export const registrado = (puntos: Pick<Punto, 'estado'>[], contactos: unknown[]): boolean => contactos.length > 0 && puntos.some(({ estado }) => estado !== 'BORRADOR');
