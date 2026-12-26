import { cuenta } from '../../../compartido/formato/fechas';
import type { Filtro } from '../../cartera/tipos/cliente';

/** Con dos decimales, para ver el avance cuando todavía es chico. Nunca redondea a favor. */
export function porcentajeExacto(parte: number, total: number): string {
  if (!total || !parte) return '0 %';
  const valor = Math.floor((parte / total) * 10_000) / 100;
  return valor < 0.01 ? '< 0.01 %' : `${valor.toLocaleString('es-PE', { maximumFractionDigits: 2 })} %`;
}

const COSA = { PUNTO: 'ubicación', FOTO: 'fotografía', CONTACTO: 'contacto', CLASIFICACION: 'clasificación' };
const HIZO: Record<string, string> = { CREAR: 'Registró', MODIFICAR: 'Actualizó', CONFIRMAR: 'Confirmó', RETIRAR: 'Retiró', RESTAURAR: 'Restauró' };
/** «Registró fotografía», «Aprobó el registro». */
export function describirMovimiento(operacion: string, sobre: keyof typeof COSA): string {
  if (operacion === 'VALIDAR') return 'Aprobó el registro';
  if (operacion === 'OBSERVAR') return 'Pidió una corrección';
  return `${HIZO[operacion] ?? 'Actualizó'} ${COSA[sobre]}`;
}

/** Los tramos de una dona de 100, con una separación entre ellos. Un grupo con pocos clientes se ve igual, aunque sea fino. */
export function arcos(valores: number[]): { inicio: number; largo: number }[] {
  const SEPARACION = 0.6;
  const MINIMO = 1.5;
  const conAlgo = valores.filter((valor) => valor > 0);
  const total = conAlgo.reduce((suma, valor) => suma + valor, 0);
  if (conAlgo.length < 2) return valores.map((valor) => ({ inicio: 0, largo: valor > 0 ? 100 : 0 }));
  const libre = 100 - conAlgo.length * SEPARACION;
  // Solo se agranda el que casi no se vería; los demás guardan su proporción
  const chicos = conAlgo.filter((valor) => (valor / total) * libre < MINIMO);
  const escala = (libre - chicos.length * MINIMO) / (total - chicos.reduce((suma, valor) => suma + valor, 0));
  let inicio = 0;
  return valores.map((valor) => {
    if (valor <= 0) return { inicio, largo: 0 };
    const tramo = { inicio, largo: chicos.includes(valor) ? MINIMO : valor * escala };
    inicio += tramo.largo + SEPARACION;
    return tramo;
  });
}

export function saludo(ahora = new Date()): string {
  const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', hour: '2-digit' }).format(ahora));
  return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export interface Prioridad { titulo: string; detalle: string; boton: string; a: string; filtros?: object }
type Conteos = Pick<Record<Filtro, number>, 'todos' | 'pendientes' | 'observados' | 'incompletos'>;
const clientes = (filtro: Filtro) => ({ a: '/clientes', filtros: { filtro } });

/** Lo primero que conviene hacer hoy: una sola cosa, con su botón. */
export function prioridadDe(vendedor: boolean, { pendientes, observados, incompletos }: Conteos, revision: Record<'PENDIENTE' | 'CORREGIDO', number> | undefined, siguiente: number | undefined): Prioridad {
  if (vendedor) {
    if (observados) return { titulo: `Corrige ${cuenta(observados, 'cliente', 'clientes')}`, detalle: 'Quien revisa encontró algo por cambiar.', boton: 'Ver qué corregir', ...clientes('observados') };
    if (incompletos) return { titulo: `Termina ${cuenta(incompletos, 'cliente', 'clientes')}`, detalle: 'Ya los empezaste y les falta algún dato.', boton: 'Continuar', ...clientes('incompletos') };
  } else if (revision?.CORREGIDO) {
    return { titulo: `Revisa ${cuenta(revision.CORREGIDO, 'corrección', 'correcciones')}`, detalle: 'El vendedor ya cambió lo que le pediste.', boton: 'Revisar ahora', a: '/revision', filtros: { situacion: 'CORREGIDO' } };
  } else if (revision?.PENDIENTE) {
    return { titulo: `Revisa ${cuenta(revision.PENDIENTE, 'dirección', 'direcciones')}`, detalle: revision.PENDIENTE === 1 ? 'Ya está registrada y espera tu aprobación.' : 'Ya están registradas y esperan tu aprobación.', boton: 'Revisar ahora', a: '/revision', filtros: { situacion: 'PENDIENTE' } };
  }
  if (!pendientes) return { titulo: 'Todos los clientes están completos', detalle: 'No queda nada por registrar.', boton: 'Ver clientes', ...clientes('todos') };
  return vendedor
    ? { titulo: `Registra ${pendientes === 1 ? 'el cliente que falta' : `los ${pendientes.toLocaleString('es-PE')} clientes que faltan`}`, detalle: 'Ubicación, foto y contacto de cada uno.', boton: 'Empezar con el siguiente', ...(siguiente ? { a: `/clientes/${siguiente}` } : clientes('pendientes')) }
    : { titulo: 'No tienes nada por revisar', detalle: `${pendientes === 1 ? 'Falta' : 'Faltan'} ${cuenta(pendientes, 'cliente', 'clientes')} por completar.`, boton: 'Ver los pendientes', ...clientes('pendientes') };
}
