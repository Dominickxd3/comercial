import type { Lugar } from './lugar-google';
import { clave, lugarOficial } from './lugares-peru';

/** `cruza`: el marcador pasó a otro distrito y no se sabe a cuál. */
export interface DireccionCercana { direccion: string; lugar: Lugar; cruza?: boolean }
/** Metros al este y al norte del marcador, que siempre está en el origen. */
export type Metros = readonly [number, number];
export interface Alrededores {
  calles: { nombre: string; linea: Metros[] }[];
  numeros: { numero: string; en: Metros }[];
  /** Nombres de distritos y ciudades, escritos dentro de cada uno. */
  zonas: { nombre: string; en: Metros }[];
  /** Límites entre distritos. */
  limites: Metros[][];
}
/** De dónde partió el marcador: ahí el distrito ya se sabe. */
export interface Partida extends Lugar { en: Metros }

const CALLE_M = 80;
const PUERTA_M = 25;
const PARTIDA_M = 6_000;
const SIN_LUGAR: Lugar = { departamento: null, provincia: null, distrito: null };

const largo = ([x, y]: Metros): number => Math.hypot(x, y);

/** Del punto al tramo más próximo de la línea. */
export function distancia([px, py]: Metros, linea: readonly Metros[]): number {
  let menor = Infinity;
  for (let i = 1; i < linea.length; i++) {
    const [[ax, ay], [bx, by]] = [linea[i - 1]!, linea[i]!];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    menor = Math.min(menor, Math.hypot(ax + t * dx - px, ay + t * dy - py));
  }
  return menor;
}

const lado = (a: Metros, b: Metros, c: Metros): boolean => (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]);
/** Si para ir del marcador a ese lugar no se pasa ningún límite, los dos están en el mismo distrito. */
function mismoDistrito(hasta: Metros, limites: readonly Metros[][]): boolean {
  const aqui: Metros = [0, 0];
  return !limites.some((linea) => linea.some((b, i) => {
    const a = linea[i - 1];
    return a !== undefined && lado(aqui, a, b) !== lado(hasta, a, b) && lado(aqui, hasta, a) !== lado(aqui, hasta, b);
  }));
}

/** Nombre oficial de una zona. Hay distritos que se llaman igual: vale el de la misma provincia, o el de al lado entre Lima y Callao. */
function oficial(distrito: string, cerca: Lugar): Lugar | null {
  const vecina = cerca.provincia === 'Lima' ? 'Callao' : cerca.provincia === 'Callao' ? 'Lima' : null;
  const intentos: Lugar[] = [{ ...cerca, distrito }, ...(vecina ? [{ departamento: vecina, provincia: vecina, distrito }] : []), { departamento: cerca.departamento, provincia: null, distrito }];
  for (const intento of intentos) { const lugar = lugarOficial(intento); if (lugar.distrito) return lugar; }
  return null;
}

function distritoDe({ zonas, limites }: Alrededores, partida: Partida | null): { lugar: Lugar; cruza: boolean } {
  const conocida = partida?.distrito ? partida : null;
  const comprobable = conocida !== null && largo(conocida.en) < PARTIDA_M;
  if (comprobable && mismoDistrito(conocida.en, limites)) return { lugar: { departamento: conocida.departamento, provincia: conocida.provincia, distrito: conocida.distrito }, cruza: false };
  const ordenadas = [...zonas].sort((a, b) => largo(a.en) - largo(b.en));
  // Sin partida, la provincia sale de la zona más cercana cuyo nombre no se repite en el Perú
  const cerca = partida?.provincia ? partida : ordenadas.map(({ nombre }) => lugarOficial({ ...SIN_LUGAR, distrito: nombre })).find(({ distrito }) => distrito) ?? SIN_LUGAR;
  for (const { nombre, en } of ordenadas) {
    if (!mismoDistrito(en, limites)) continue;
    const lugar = oficial(nombre, { departamento: cerca.departamento, provincia: cerca.provincia, distrito: null });
    if (lugar) return { lugar, cruza: false };
  }
  return { lugar: SIN_LUGAR, cruza: conocida !== null };
}

/** La calle más próxima al marcador y su distrito. El número es el de una puerta vecina, por eso se escribe «cerca del». */
export function direccionCercana(alrededores: Alrededores, partida: Partida | null): DireccionCercana | null {
  const masCerca = (en: Metros) => alrededores.calles.reduce<{ nombre: string; metros: number } | null>((mejor, { nombre, linea }) => {
    const metros = distancia(en, linea);
    return metros <= CALLE_M && (!mejor || metros < mejor.metros) ? { nombre, metros } : mejor;
  }, null);
  const calle = masCerca([0, 0]);
  if (!calle) return null;
  const numero = alrededores.numeros.filter(({ numero: texto, en }) => /^\d+$/.test(texto) && largo(en) <= PUERTA_M)
    .sort((a, b) => largo(a.en) - largo(b.en)).find(({ en }) => clave(masCerca(en)?.nombre) === clave(calle.nombre))?.numero;
  const { lugar, cruza } = distritoDe(alrededores, partida);
  return { direccion: [calle.nombre, numero && `cerca del ${numero}`, lugar.distrito].filter(Boolean).join(', ').slice(0, 250), lugar, cruza };
}
