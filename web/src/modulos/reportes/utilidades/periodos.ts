export type Periodo = 'dia' | 'semana' | 'mes';
/** Días «2026-12-26», los dos incluidos. */
export interface Rango { desde: string; hasta: string }

const formato = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', ...opciones });
const DIA = formato({ day: 'numeric', month: 'short' });
const DIA_ANIO = formato({ day: 'numeric', month: 'short', year: 'numeric' });
const DIA_LARGO = formato({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const SEMANA = formato({ weekday: 'long' });
const MES = formato({ month: 'short', year: '2-digit' });
const HOY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' });

const partes = (dia: string) => dia.split('-').map(Number) as [number, number, number];
const crear = (anio: number, mes: number, dia: number): string => new Date(Date.UTC(anio, mes - 1, dia)).toISOString().slice(0, 10);
const fechaDe = (dia: string): Date => new Date(`${dia}T00:00:00Z`);

/** Los que más se piden, contados desde hoy en Lima. */
export function atajos(ahora = new Date()): { texto: string; rango: Rango }[] {
  const hoy = HOY.format(ahora);
  const [anio, mes, dia] = partes(hoy);
  const lunes = dia - (fechaDe(hoy).getUTCDay() + 6) % 7;
  return [
    { texto: 'Hoy', rango: { desde: hoy, hasta: hoy } },
    { texto: 'Esta semana', rango: { desde: crear(anio, mes, lunes), hasta: hoy } },
    { texto: 'Este mes', rango: { desde: crear(anio, mes, 1), hasta: hoy } },
    { texto: 'Mes pasado', rango: { desde: crear(anio, mes - 1, 1), hasta: crear(anio, mes, 0) } },
  ];
}
/** Los últimos días, contando hoy. */
export function ultimosDias(cuantos: number, ahora = new Date()): Rango {
  const hasta = HOY.format(ahora);
  const [anio, mes, dia] = partes(hasta);
  return { desde: crear(anio, mes, dia - cuantos + 1), hasta };
}
export const esteMes = (): Rango => atajos()[2]!.rango;

/** Primer día de cada barra del gráfico, también de las que no tuvieron actividad. La semana empieza el lunes. */
export function barrasDe(periodo: Periodo, { desde, hasta }: Rango): string[] {
  const [anio, mes, dia] = partes(desde);
  const inicio = periodo === 'mes' ? 1 : periodo === 'semana' ? dia - (fechaDe(desde).getUTCDay() + 6) % 7 : dia;
  const barras: string[] = [];
  for (let i = 0; ; i += 1) {
    const barra = periodo === 'mes' ? crear(anio, mes + i, 1) : crear(anio, mes, inicio + i * (periodo === 'semana' ? 7 : 1));
    if (barra > hasta) return barras;
    barras.push(barra);
  }
}
/** Los días de una barra, sin salir de lo elegido. */
export function rangoDe(periodo: Periodo, barra: string, { desde, hasta }: Rango): Rango {
  const [anio, mes, dia] = partes(barra);
  const fin = periodo === 'mes' ? crear(anio, mes + 1, 0) : periodo === 'semana' ? crear(anio, mes, dia + 6) : barra;
  return { desde: barra < desde ? desde : barra, hasta: fin > hasta ? hasta : fin };
}
/** «Viernes» y «25 dic». */
export function tituloDia(dia: string): [string, string] {
  const nombre = SEMANA.format(fechaDe(dia));
  return [nombre.charAt(0).toUpperCase() + nombre.slice(1), tituloBarra('dia', dia)];
}
/** Los siete días desde un lunes. */
export function diasDe(lunes: string): string[] {
  const [anio, mes, dia] = partes(lunes);
  return Array.from({ length: 7 }, (_, i) => crear(anio, mes, dia + i));
}
export const tituloBarra = (periodo: Periodo, barra: string): string => (periodo === 'mes' ? MES : DIA).format(fechaDe(barra)).replace('.', '');
export function tituloRango({ desde, hasta }: Rango): string {
  if (desde !== hasta) return `Del ${(desde.slice(0, 4) === hasta.slice(0, 4) ? DIA : DIA_ANIO).format(fechaDe(desde))} al ${DIA_ANIO.format(fechaDe(hasta))}`;
  const texto = DIA_LARGO.format(fechaDe(desde));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
