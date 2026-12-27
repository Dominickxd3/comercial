import { BadRequestException } from '@nestjs/common';

import { type Permiso, PERMISOS } from '../../../comun/tipos/persona';
import { objeto } from '../../../comun/validaciones/campos';

/** La lista completa de lo que la persona va a poder ver y hacer. */
export function parsePermisos(body: unknown): Permiso[] {
  const { permisos } = objeto(body);
  if (!Array.isArray(permisos) || permisos.some((uno) => !(PERMISOS as readonly unknown[]).includes(uno))) throw new BadRequestException('Los permisos no son válidos.');
  return [...new Set(permisos as Permiso[])];
}
