import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import { origenDe, type Peticion, peticionDe } from '../../acceso/guardias/sesion.guard';
import type { Contexto } from '../tipos/registro';
import { parseEquipo, parseMotivoCambio } from '../validaciones/registro.validacion';

/** Quién guarda, desde dónde y por qué, para el historial. */
export const contextoDe = (request: Peticion, cuerpo: unknown): Contexto =>
  ({ yo: request.persona!, origen: origenDe(request), equipo: parseEquipo(cuerpo), motivo: parseMotivoCambio(cuerpo) });

export const Guardado = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const request = peticionDe(context);
  return contextoDe(request, request.body);
});
