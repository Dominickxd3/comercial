import { api } from '../api/api';

export type ServicioMapa = 'MAPA' | 'SUGERENCIAS' | 'DETALLE' | 'TEXTO' | 'CERCANAS';

export const NOMBRE_SERVICIO: Record<ServicioMapa, string> = { MAPA: 'Mapas', SUGERENCIAS: 'Buscar dirección', DETALLE: 'Elegir dirección', TEXTO: 'Búsqueda ampliada', CERCANAS: 'Mover el marcador' };

/** Anota la consulta para «Consumo de mapas». Si no se puede anotar, no pasa nada: el mapa sigue. */
export function contar(servicio: ServicioMapa, rechazada = false): void {
  api('/consumo-mapas', { metodo: 'POST', cuerpo: { servicio, rechazada }, automatica: true }).catch(() => undefined);
}

export function esCuotaAgotada(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  return /RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|OVER_DAILY_LIMIT|quota/i.test(`${String(code)} ${String(message)}`);
}

/** Cuenta la consulta cuando Google responde; si la rechaza por cuota, queda como rechazada. */
export async function contando<T>(servicio: ServicioMapa, consulta: Promise<T>): Promise<T> {
  try {
    const respuesta = await consulta;
    contar(servicio);
    return respuesta;
  } catch (error) {
    if (esCuotaAgotada(error)) contar(servicio, true);
    throw error;
  }
}
