export interface CambioErp { id: string; fecha: string; tipo: string; clienteId: number; cliente: string; cartera: string | null; activo: boolean; antes: string | null; despues: string | null; /** Cuántos clientes tuvieron este mismo cambio en la misma copia. */ juntos: number }
export interface Copia { nuevos: number | null; modificados: number | null; reasignados: number; retirados: number | null }

/** Desde aquí un cambio masivo se cuenta en una sola fila. La API usa el mismo número. */
export const MASIVO = 5;
/** Códigos del ERP: a nadie le dicen nada. */
const CLASE: Record<string, string> = { 210001: 'Directo', 210002: 'Tercero', 210003: 'Principal', 210004: 'Otros', 210000: 'Sin clasificar' };
const clase = (codigo: string | null): string => (codigo ? CLASE[codigo] ?? codigo : 'Sin clasificar');
const deA = (antes: string | null, despues: string | null, nada: string): string => `De ${antes ?? nada} a ${despues ?? nada}`;

const DIA = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
/** «Hoy», «Ayer» o «Viernes, 25 de diciembre»: los cambios seguidos del mismo día van juntos. */
export function porDia<T extends { fecha: string }>(cambios: T[], ahora = new Date()): [string, T[]][] {
  const grupos: [string, T[]][] = [];
  cambios.forEach((cambio) => {
    const fecha = new Date(cambio.fecha);
    const dias = Math.round((new Date(ahora).setHours(0, 0, 0, 0) - new Date(fecha).setHours(0, 0, 0, 0)) / 86_400_000);
    const texto = dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : DIA.format(fecha);
    const dia = texto.charAt(0).toUpperCase() + texto.slice(1);
    if (grupos.at(-1)?.[0] === dia) grupos.at(-1)![1].push(cambio); else grupos.push([dia, [cambio]]);
  });
  return grupos;
}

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
