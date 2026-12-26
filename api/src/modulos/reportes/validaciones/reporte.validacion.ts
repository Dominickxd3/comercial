import { BadRequestException } from '@nestjs/common';

import { type Crudo, diaSiguiente, parseDia } from '../../../comun/validaciones/campos';
import { parseAcotado } from '../../cartera/validaciones/cartera.validacion';

export type Periodo = 'dia' | 'semana' | 'mes';
/** `hasta` no se incluye. Todo en medianoches de Lima. `vendedor` y `cartera` en null son todos. */
export interface ConsultaReporte { periodo: Periodo; desde: Date; hasta: Date; vendedor: string | null; cartera: string | null }

const DIA_MS = 86_400_000;
const MAX_DIAS = 731;

/** Cada barra del gráfico es un día, una semana o un mes, según lo largo que sea lo elegido. */
export const periodoPara = (dias: number): Periodo => (dias <= 31 ? 'dia' : dias <= 182 ? 'semana' : 'mes');

/** Sin fechas, lo que va del mes. Con una sola, ese día. */
export function parseReporte({ desde: primero, hasta: ultimo, vendedor, cartera }: Crudo, ahora = new Date()): ConsultaReporte {
  // Restar cinco horas da el día de Lima
  const hoy = new Date(ahora.getTime() - 5 * 3_600_000);
  const pedido = parseDia(primero, 'La fecha inicial');
  const fin = parseDia(ultimo, 'La fecha final');
  const desde = pedido ?? fin ?? new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 1, 5));
  const hasta = diaSiguiente(fin ?? pedido ?? new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate(), 5)));
  const dias = (hasta.getTime() - desde.getTime()) / DIA_MS;
  if (dias < 1) throw new BadRequestException('La fecha final no puede ser anterior a la inicial.');
  if (dias > MAX_DIAS) throw new BadRequestException('Elige un período de hasta dos años.');
  const acotado = parseAcotado({ vendedor, cartera });
  return { periodo: periodoPara(dias), desde, hasta, vendedor: acotado.vendedor, cartera: acotado.cartera };
}
