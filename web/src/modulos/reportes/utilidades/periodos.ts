export type Periodo = 'dia' | 'semana' | 'mes';
const CUANTOS: Record<Periodo, number> = { dia: 14, semana: 12, mes: 12 };
const formato = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', ...opciones });
const DIA = formato({ day: 'numeric', month: 'short' });
const DIA_LARGO = formato({ weekday: 'long', day: 'numeric', month: 'long' });
const MES = formato({ month: 'short' });
const MES_LARGO = formato({ month: 'long', year: 'numeric' });

/** Todos los períodos del gráfico, también los que no tuvieron actividad. */
export function periodos(periodo: Periodo, inicio: string): string[] {
  const [anio, mes, dia] = inicio.slice(0, 10).split('-').map(Number) as [number, number, number];
  return Array.from({ length: CUANTOS[periodo] }, (_, i) => new Date(periodo === 'mes' ? Date.UTC(anio, mes - 1 + i, 1) : Date.UTC(anio, mes - 1, dia + i * (periodo === 'semana' ? 7 : 1))).toISOString().slice(0, 10));
}
const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
export function titulo(periodo: Periodo, inicio: string, corto = false): string {
  const fecha = new Date(`${inicio}T00:00:00Z`);
  if (corto) return (periodo === 'mes' ? MES : DIA).format(fecha).replace('.', '');
  if (periodo === 'semana') return `Semana del ${DIA.format(fecha)} al ${DIA.format(new Date(fecha.getTime() + 6 * 86_400_000))}`;
  return mayuscula((periodo === 'mes' ? MES_LARGO : DIA_LARGO).format(fecha));
}
