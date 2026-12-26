import { type CanActivate, createParamDecorator, type ExecutionContext, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { clientIp } from '../../../comun/http/ip-cliente';
import type { OrigenPeticion, Persona, Rol } from '../../../comun/tipos/persona';
import { IngresoService } from '../servicios/ingreso.service';

export interface Peticion { method?: string; url?: string; headers: Record<string, string | string[] | undefined>; ip?: string; body?: unknown; persona?: Persona }
export const peticionDe = (context: ExecutionContext): Peticion => context.switchToHttp().getRequest<Peticion>();

const PUBLICO = 'publico';
const ROLES = 'roles';
export const noExiste = ({ method, url }: Peticion): string => `Cannot ${method} ${url?.split('?')[0]}`;
/** Ruta que no pide sesión. */
export const Publico = () => SetMetadata(PUBLICO, true);
/** Solo estas personas; sin esto, cualquiera con sesión. */
export const SoloRoles = (...roles: Rol[]) => SetMetadata(ROLES, roles);

/** Guardia global: toda ruta exige sesión salvo que se marque pública. */
@Injectable()
export class SesionGuard implements CanActivate {
  constructor(private readonly ingreso: IngresoService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const lugares = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLICO, lugares)) return true;
    const request = peticionDe(context);
    request.persona = await this.ingreso.exigir(request.headers.cookie, request.headers['x-automatica'] === undefined);
    const roles = this.reflector.getAllAndOverride<Rol[] | undefined>(ROLES, lugares);
    if (roles && !roles.includes(request.persona.rol)) {
      // Igual que una ruta que no existe: no se confirma qué hay para otros roles
      throw new NotFoundException(noExiste(request));
    };
    return true;
  }
}

export const origenDe = (request: Peticion): OrigenPeticion =>
  ({ ip: clientIp({ ip: request.ip, headers: request.headers }), navegador: String(request.headers['user-agent'] ?? '').slice(0, 300) || null });

export const Origen = createParamDecorator((_data: unknown, context: ExecutionContext) => origenDe(peticionDe(context)));
export const Yo = createParamDecorator((_data: unknown, context: ExecutionContext) => peticionDe(context).persona);
