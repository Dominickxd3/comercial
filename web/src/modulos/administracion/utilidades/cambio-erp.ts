export interface CambioErp { id: string; fecha: string; tipo: string; clienteId: number; cliente: string; activo: boolean; antes: string | null; despues: string | null; /** Cuántos clientes tuvieron este mismo cambio en la misma copia. */ juntos: number }
export interface Copia { nuevos: number | null; modificados: number | null; reasignados: number; retirados: number | null }

/** Desde aquí un cambio masivo se cuenta en una sola fila. La API usa el mismo número. */
export const MASIVO = 5;
/** Códigos del ERP: a nadie le dicen nada. */
const CLASE: Record<string, string> = { 210001: 'Directo', 210002: 'Tercero', 210003: 'Principal', 210004: 'Otros', 210000: 'Sin clasificar' };
const clase = (codigo: string | null): string => (codigo ? CLASE[codigo] ?? codigo : 'Sin clasificar');
const deA = (antes: string | null, despues: string | null, nada: string): string => `De ${antes ?? nada} a ${despues ?? nada}`;

/** Qué cambió, en una frase. */
export function explicar({ tipo, antes, despues }: Pick<CambioErp, 'tipo' | 'antes' | 'despues'>): string {
  switch (tipo) {
    case 'NUEVO': return despues ? `Entró a la cartera ${despues}` : 'Llegó sin cartera asignada';
    case 'CARTERA': return deA(antes, despues, 'sin cartera');
    case 'SUPERVISOR': return deA(antes, despues, 'sin supervisor');
    case 'CLASIFICACION': return `De ${clase(antes)} a ${clase(despues)}`;
    case 'RETIRADO': return 'Sin compras en 24 meses, o anulado en el ERP';
    case 'REACTIVADO': return 'Volvió a tener movimiento en el ERP';
    default: return antes && despues ? `De ${antes} a ${despues}` : despues ? `Ahora: ${despues}` : antes ? `Se quitó: ${antes}` : 'Sin detalle';
  }
}

/** «3 clientes nuevos · 1 con datos actualizados». Lo que está en cero no se dice. */
export function resumirCopia({ nuevos, modificados, reasignados, retirados }: Copia): string {
  const n = (valor: number) => valor.toLocaleString('es-PE');
  return [
    nuevos ? `${n(nuevos)} ${nuevos === 1 ? 'cliente nuevo' : 'clientes nuevos'}` : null, modificados ? `${n(modificados)} con datos actualizados` : null,
    reasignados ? `${n(reasignados)} ${reasignados === 1 ? 'cambió' : 'cambiaron'} de cartera` : null, retirados ? `${n(retirados)} ${retirados === 1 ? 'inactivado' : 'inactivados'}` : null,
  ].filter(Boolean).join(' · ') || 'No trajo cambios';
}
