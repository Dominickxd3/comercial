import { type Crudo, diaSiguiente, parseDia } from '../../../comun/validaciones/campos';

export const PERIODOS = { dia: 14, semana: 12, mes: 12 } as const;
export type Periodo = keyof typeof PERIODOS;
export type Agrupado = 'vendedor' | 'cartera' | 'supervisor';
/** `desde` y `hasta` limitan la tabla; `inicio` es el primer período del gráfico. Todo en medianoches de Lima. */
export interface ConsultaReporte { periodo: Periodo; por: Agrupado; inicio: Date; desde: Date; hasta: Date }

/** Primer día del período que contiene esa fecha. La semana empieza el lunes. */
export function inicioDe(periodo: Periodo, fecha: Date): Date {
  const [anio, mes, dia] = [fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()];
  if (periodo === 'mes') return new Date(Date.UTC(anio, mes, 1, 5));
  return new Date(Date.UTC(anio, mes, periodo === 'semana' ? dia - (fecha.getUTCDay() + 6) % 7 : dia, 5));
}
export function sumar(periodo: Periodo, fecha: Date, cuantos: number): Date {
  const [anio, mes, dia] = [fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()];
  return new Date(periodo === 'mes' ? Date.UTC(anio, mes + cuantos, 1, 5) : Date.UTC(anio, mes, dia + cuantos * (periodo === 'semana' ? 7 : 1), 5));
}

export function parseReporte({ periodo: pedido, por, fecha }: Crudo, ahora = new Date()): ConsultaReporte {
  const periodo = (['dia', 'semana', 'mes'] as const).find((valor) => valor === pedido) ?? 'semana';
  // Restar cinco horas da el día de Lima
  const hoy = new Date(ahora.getTime() - 5 * 3_600_000);
  const actual = inicioDe(periodo, hoy);
  const desde = inicioDe(periodo, parseDia(fecha, 'El período') ?? actual);
  return { periodo, por: (['cartera', 'supervisor'] as const).find((valor) => valor === por) ?? 'vendedor',
    inicio: sumar(periodo, actual, 1 - PERIODOS[periodo]), desde, hasta: periodo === 'dia' ? diaSiguiente(desde) : sumar(periodo, desde, 1) };
}
