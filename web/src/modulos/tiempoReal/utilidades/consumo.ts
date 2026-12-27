import { fechaHora } from '../../../compartido/formato/fechas';
import { NOMBRE_SERVICIO, type ServicioMapa } from '../../../compartido/mapas/consumo';

export interface Consumo { aviso: { nivel: 'DIA' | 'MES' | 'POCO' | 'POCO_MES'; servicio: ServicioMapa; usado: number; tope: number } | null; dia: string; renueva: string }

/** Título y detalle del aviso de Google Maps. */
export function textoConsumo({ aviso, renueva }: Consumo): { titulo: string; texto: string; agotado: boolean } | null {
  if (!aviso) return null;
  const uso = `${NOMBRE_SERVICIO[aviso.servicio]}: ${aviso.usado.toLocaleString('es-PE')} de ${aviso.tope.toLocaleString('es-PE')}`;
  if (aviso.nivel === 'MES') return { titulo: 'Se acabó lo gratis de Google este mes', texto: `${uso}. Desde ahora Google puede cobrar`, agotado: true };
  if (aviso.nivel === 'DIA') return { titulo: 'Se agotó el cupo diario de Google Maps', texto: `${uso}. Se renueva ${fechaHora(renueva)}`, agotado: true };
  return { titulo: aviso.nivel === 'POCO' ? 'Queda poco cupo de Google Maps hoy' : 'Queda poco gratis de Google este mes', texto: uso, agotado: false };
}
