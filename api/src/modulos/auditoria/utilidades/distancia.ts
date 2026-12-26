import type { Coordenadas } from '../../../comun/tipos/persona';

const RADIO_TIERRA_M = 6_371_000;
const rad = (grados: number): number => (grados * Math.PI) / 180;

/** Metros en línea recta entre dos puntos. */
export function distanciaM(a: Coordenadas, b: Coordenadas): number {
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return Math.round(2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(h))));
}
