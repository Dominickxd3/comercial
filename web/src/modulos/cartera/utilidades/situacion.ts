import type { Cliente, Punto } from '../tipos/cliente';

/** Situación del cliente en una palabra: manda lo que exige una acción. */
export function situacion(cliente: Pick<Cliente, 'completo'>, puntos: Pick<Punto, 'estado'>[], revisor: boolean): { texto: string; tono: string } {
  if (puntos.some(({ estado }) => estado === 'OBSERVADO')) return { texto: 'Observado', tono: 'observado' };
  if (puntos.some(({ estado }) => estado === 'CONFIRMADO')) return { texto: revisor ? 'Por revisar' : 'Por validar', tono: 'revision' };
  if (!cliente.completo) return { texto: 'Pendiente', tono: 'pendiente' };
  return { texto: 'Aprobado', tono: 'listo' };
}
