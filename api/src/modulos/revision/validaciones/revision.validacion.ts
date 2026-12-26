import { BadRequestException } from '@nestjs/common';

import { type Crudo, parseId, texto } from '../../../comun/validaciones/campos';
import { parseCodigoCartera } from '../../cartera/validaciones/cartera.validacion';

const SITUACIONES = ['PENDIENTE', 'CORREGIDO', 'OBSERVADO', 'APROBADO'] as const;
export interface ConsultaRevision { situacion: typeof SITUACIONES[number]; buscar: string | null; cartera: string | null; pagina: number }
export interface ConsultaMapa { cartera: string | null; tipo: string | null }

export function parseBandeja({ situacion, buscar, cartera, pagina }: Crudo): ConsultaRevision {
  return { situacion: SITUACIONES.find((valor) => valor === situacion) ?? 'PENDIENTE', buscar: texto(buscar, 'Búsqueda', 60),
    cartera: parseCodigoCartera(cartera), pagina: parseId(pagina ?? 1, 'La página') };
}
export function parseMapa({ cartera, tipo }: Crudo): ConsultaMapa {
  if (tipo !== undefined && tipo !== '' && !['DIRECTO', 'TERCERO', 'PRINCIPAL', 'SIN_CLASIFICAR'].includes(String(tipo))) throw new BadRequestException('La clasificación no es válida.');
  return { cartera: parseCodigoCartera(cartera), tipo: tipo ? String(tipo) : null };
}
