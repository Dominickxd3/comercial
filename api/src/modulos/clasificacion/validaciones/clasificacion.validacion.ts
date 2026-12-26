import { BadRequestException } from '@nestjs/common';

import { objeto, parseId } from '../../../comun/validaciones/campos';
import { type TipoCliente, TIPOS } from '../../cartera/tipos/cartera';
import type { Cambio } from '../tipos/clasificacion';

export function parseClasificacion(value: unknown): Cambio {
  const { tipo, principalId } = objeto(value);
  if (!TIPOS.includes(tipo as TipoCliente)) throw new BadRequestException('Elige si el cliente es directo, tercero o principal.');
  return { tipo: tipo as TipoCliente, principalId: principalId === undefined || principalId === null ? null : parseId(principalId, 'El principal') };
}
