import type { EstadoPunto } from '../tipos/punto';

/** Qué le falta a un punto para confirmarlo, o null si está listo. */
export function faltaParaConfirmar(enMapa: boolean, fotos: number): string | null {
  if (!enMapa) return 'Marca el punto exacto en el mapa antes de confirmarlo.';
  if (fotos === 0) return 'Agrega al menos una foto del lugar antes de confirmarlo.';
  return null;
}

/** Al editar un punto ya listo queda confirmado de nuevo, también si estaba validado: hay que revisarlo otra vez. */
export const estadoAlGuardar = (enMapa: boolean, fotos: number): EstadoPunto =>
  (faltaParaConfirmar(enMapa, fotos) ? 'BORRADOR' : 'CONFIRMADO');
