import { GRATIS_AL_MES, type Registro, type Servicio, SERVICIOS } from '../tipos/consumo';

export interface Fila { servicio: Servicio; hoy: number; rechazadas: number; mes: number; gratisMes: number }
export interface Dia { dia: string; consultas: number; rechazadas: number; servicios: Partial<Record<Servicio, number>> }

const suma = (lista: Registro[], campo: 'consultas' | 'rechazadas'): number => lista.reduce((total, uno) => total + uno[campo], 0);

/** Lo gastado hoy y en el mes por servicio, y el total de cada día. Los registros llegan del más nuevo al más antiguo. */
export function resumir(registros: Registro[], hoy: string): { servicios: Fila[]; dias: Dia[] } {
  const servicios = SERVICIOS.map((servicio): Fila => {
    const suyos = registros.filter((uno) => uno.servicio === servicio);
    const deHoy = suyos.filter(({ dia }) => dia === hoy);
    return { servicio, hoy: suma(deHoy, 'consultas'), rechazadas: suma(deHoy, 'rechazadas'), mes: suma(suyos.filter(({ dia }) => dia.slice(0, 7) === hoy.slice(0, 7)), 'consultas'), gratisMes: GRATIS_AL_MES[servicio] };
  });
  const dias = [...new Set(registros.map(({ dia }) => dia))].map((dia): Dia => {
    const suyos = registros.filter((uno) => uno.dia === dia);
    return { dia, consultas: suma(suyos, 'consultas'), rechazadas: suma(suyos, 'rechazadas'), servicios: Object.fromEntries(suyos.map(({ servicio, consultas }) => [servicio, consultas])) };
  });
  return { servicios, dias };
}
