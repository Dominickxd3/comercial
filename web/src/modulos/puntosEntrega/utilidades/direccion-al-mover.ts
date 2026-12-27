import type { DatosPunto } from '../servicios/puntos.service';
import type { Lugar } from './lugar-google';

type Coordenadas = NonNullable<DatosPunto['punto']>;
type Direccion = Pick<DatosPunto, 'direccion' | 'departamento' | 'provincia' | 'distrito' | 'google'>;
/** La dirección buscada o guardada y dónde estaba. `fija`: la persona la escribió o pidió conservarla. */
export interface Base extends Direccion { punto: Coordenadas | null; fija: boolean }

/** Ajustar el marcador a la puerta no cambia la dirección: la del mapa es solo la más cercana. */
export const MISMO_LUGAR_M = 20;

export const baseDe = ({ direccion, departamento, provincia, distrito, google, punto }: DatosPunto): Base => ({ direccion, departamento, provincia, distrito, google, punto, fija: false });
export const direccionDe = ({ direccion, departamento, provincia, distrito, google }: Base): Direccion => ({ direccion, departamento, provincia, distrito, google });

/** Suficiente para distancias cortas. */
export function metrosEntre(a: Coordenadas, b: Coordenadas): number {
  const grado = 111_320;
  return Math.hypot((a.latitude - b.latitude) * grado, (a.longitude - b.longitude) * grado * Math.cos((a.latitude * Math.PI) / 180));
}

/** Qué cambia de la dirección cuando el marcador queda en `datos.punto` y el mapa dice que ahí está `cercana`. `cruza`: pasó a un distrito que no se sabe cuál es. */
export function direccionAlMover(base: Base, datos: Pick<DatosPunto, 'punto' | 'distrito'>, cercana: string | null, lugar: Lugar | null, cruza = false): Partial<Direccion> {
  const { punto } = datos;
  // Una dirección sin punto viene de la guía del cliente: no se pisa, solo se avisa si no cuadra
  const propia = base.fija || (base.punto === null && base.direccion.trim() !== '');
  if (!propia && punto && base.punto && metrosEntre(base.punto, punto) <= MISMO_LUGAR_M) return direccionDe(base);
  // Google da un código («3R7W+2G») donde no conoce la calle
  const sirve = cercana !== null && !cercana.split(',')[0]!.includes('+');
  if (propia || !sirve) return !datos.distrito && lugar?.distrito ? lugar : {};
  return { direccion: cercana, google: null, ...(lugar?.distrito ? lugar : cruza ? { distrito: null } : null) };
}
