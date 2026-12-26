import { BadRequestException } from '@nestjs/common';

import { type Crudo, parseId } from '../../../comun/validaciones/campos';
import { type Acotado, type ConsultaCartera, FILTROS, type FiltroCartera, type TipoCliente, TIPOS } from '../tipos/cartera';

/** Vacío = todas. La base decide después si la persona llega a esa cartera. */
export function parseCodigoCartera(valor: unknown): string | null {
  if (valor === undefined || valor === '') return null;
  if (typeof valor !== 'string' || !/^[A-Za-z0-9]{1,3}$/.test(valor)) throw new BadRequestException('La cartera no es válida.');
  return valor;
}

export function parseAcotado({ cartera, tipo, supervisor, vendedor, principal }: Crudo): Acotado {
  if (tipo !== undefined && tipo !== '' && tipo !== 'OTRO' && !TIPOS.includes(tipo as TipoCliente)) throw new BadRequestException('La clasificación no es válida.');
  if (vendedor !== undefined && (typeof vendedor !== 'string' || vendedor.length > 150)) throw new BadRequestException('El vendedor no es válido.');
  return {
    cartera: parseCodigoCartera(cartera), tipo: (tipo as TipoCliente) || null, supervisor: parseCodigoCartera(supervisor),
    vendedor: vendedor?.toLowerCase() || null, principal: principal === undefined || principal === '' ? null : parseId(principal, 'El principal'),
  };
}

export function parseCartera(query: Crudo): ConsultaCartera {
  const filtro = String(query.filtro ?? 'todos') as FiltroCartera;
  if (!FILTROS.includes(filtro)) throw new BadRequestException('El filtro no es válido.');
  return { ...parseAcotado(query), texto: String(query.q ?? '').slice(0, 100), filtro, pagina: parseId(query.pagina ?? 1, 'La página') };
}
