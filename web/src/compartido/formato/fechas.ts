const DIA = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
const HORA = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });

/** «hoy, 10:35», «ayer, 18:02» o «03 dic. 2026, 09:10». */
export function fechaHora(valor: string | null, ahora = new Date()): string {
  if (!valor) return 'Nunca';
  const fecha = new Date(valor);
  const dias = Math.round((new Date(ahora).setHours(0, 0, 0, 0) - new Date(fecha).setHours(0, 0, 0, 0)) / 86_400_000);
  const dia = dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : DIA.format(fecha);
  return `${dia}, ${HORA.format(fecha)}`;
}

export const cuenta = (n: number, uno: string, varios: string): string => `${n.toLocaleString('es-PE')} ${n === 1 ? uno : varios}`;
