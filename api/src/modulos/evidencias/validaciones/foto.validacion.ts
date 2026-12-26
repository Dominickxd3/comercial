import { BadRequestException } from '@nestjs/common';

import type { Crudo } from '../../../comun/validaciones/campos';
import type { DatosFoto } from '../tipos/foto';

export function parseFoto(campos: Crudo): DatosFoto {
  const tipo = String(campos.tipo ?? '');
  const origen = String(campos.origen ?? '');
  if (!['CLIENTE', 'FACHADA', 'ACCESO', 'REFERENCIA', 'INTERIOR', 'OTRA'].includes(tipo) || !['CAMARA', 'GALERIA'].includes(origen)) {
    throw new BadRequestException('Indica qué muestra la foto.');
  }
  return { tipo, origen };
}
