import type { Coordenadas } from '../../../comun/tipos/persona';
import { distanciaM } from '../../auditoria/utilidades/distancia';
import type { DatosPunto } from '../tipos/punto';

/** Hasta aquí el marcador puede estar en la puerta de al lado o en el portón de atrás. */
const CERCA_M = 40;
const LEJOS_M = 150;

export interface Evaluacion {
  /** SIN_COMPARAR: no hay marcador, o se puso a mano y Google no dio una dirección. */
  estado: 'COINCIDE' | 'REVISAR' | 'SIN_COMPARAR';
  /** Entre el punto que dio Google para la dirección y el marcador. */
  metros: number | null;
  motivos: string[];
}
type Datos = Pick<DatosPunto, 'direccion' | 'distrito' | 'marcador'> & { punto: Coordenadas | null; google: Coordenadas | null };

const palabras = (texto: string): string[] => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const VIA = new Set(['avenida', 'av', 'jiron', 'jr', 'calle', 'ca', 'cl', 'pasaje', 'psj', 'pj', 'pje', 'carretera', 'carr', 'autopista', 'prolongacion', 'prol', 'de', 'del', 'la', 'las', 'los', 'el', 'y']);

/** La calle del marcador («Jirón Las Margaritas, cerca del 555, …») aparece en la dirección escrita. */
function mismaCalle(direccion: string, marcador: string): boolean {
  const via = marcador.split(',')[0]!;
  // Google da un código («3R7W+2G») donde no conoce la calle
  if (via.includes('+')) return true;
  const calle = palabras(via).filter((palabra) => !VIA.has(palabra));
  // El número de la puerta no cuenta, salvo que sea el nombre: «Calle 8»
  if (calle.length > 1 && /^\d+[a-z]?$/.test(calle.at(-1)!)) calle.pop();
  const escrita = new Set(palabras(direccion));
  return calle.length === 0 || calle.every((palabra) => escrita.has(palabra));
}

/** Compara dónde quedó el marcador con la dirección indicada. No decide por la persona: le dice qué no cuadra. */
export function evaluarUbicacion({ direccion, distrito, punto, google, marcador }: Datos): Evaluacion {
  if (!punto) return { estado: 'SIN_COMPARAR', metros: null, motivos: [] };
  const metros = google && distanciaM(google, punto);
  const motivos: string[] = [];
  if (metros !== null && metros > LEJOS_M) motivos.push(`El marcador quedó a ${metros.toLocaleString('es-PE')} m de la dirección buscada.`);
  const otroDistrito = distrito && marcador?.distrito && palabras(distrito).join() !== palabras(marcador.distrito).join();
  if (otroDistrito) motivos.push(`El marcador está en ${marcador.distrito}, no en ${distrito}.`);
  // Con metros = 0 el marcador sigue en lo que se buscó: solo difiere si después se escribió otra dirección
  if (marcador?.direccion && (!metros || metros > CERCA_M) && !mismaCalle(direccion, marcador.direccion)) {
    motivos.push(`La calle más cercana al marcador es ${marcador.direccion.split(',')[0]}.`);
  }
  if (motivos.length) return { estado: 'REVISAR', metros, motivos };
  return { estado: google || marcador ? 'COINCIDE' : 'SIN_COMPARAR', metros, motivos };
}
