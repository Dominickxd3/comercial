import { type CanActivate, createParamDecorator, type ExecutionContext, ForbiddenException, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { clientIp } from '../../../comun/http/ip-cliente';
import type { OrigenPeticion, Permiso, Persona, Rol } from '../../../comun/tipos/persona';
import { puede, sinPermiso } from '../utilidades/permisos';
import { IngresoService } from '../servicios/ingreso.service';

export interface Peticion { method?: string; url?: string; headers: Record<string, string | string[] | undefined>; ip?: string; body?: unknown; persona?: Persona }
export const peticionDe = (context: ExecutionContext): Peticion => context.switchToHttp().getRequest<Peticion>();

const PUBLICO = 'publico';
const ROLES = 'roles';
const REQUIERE = 'requiere';
export const noExiste = ({ method, url }: Peticion): string => `Cannot ${method} ${url?.split('?')[0]}`;
/** Ruta que no pide sesión. */
export const Publico = () => SetMetadata(PUBLICO, true);
/** Solo estas personas; sin esto, cualquiera con sesión. */
export const SoloRoles = (...roles: Rol[]) => SetMetadata(ROLES, roles);

/** Solo quien tiene este permiso, sea por su rol o porque un administrador se lo dio. */
export const Requiere = (...permisos: Permiso[]) => SetMetadata(REQUIERE, permisos);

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
    }
    const faltan = (this.reflector.getAllAndOverride<Permiso[] | undefined>(REQUIERE, lugares) ?? []).filter((uno) => !puede(request.persona!, uno));
    if (faltan.length === 1 && faltan[0]!.startsWith('XLS_')) throw new ForbiddenException(sinPermiso(faltan[0]!));
    if (faltan.length > 0) throw new NotFoundException(noExiste(request));
    return true;
  }
}

export const origenDe = (request: Peticion): OrigenPeticion =>
  ({ ip: clientIp({ ip: request.ip, headers: request.headers }), navegador: String(request.headers['user-agent'] ?? '').slice(0, 300) || null });

export const Origen = createParamDecorator((_data: unknown, context: ExecutionContext) => origenDe(peticionDe(context)));
export const Yo = createParamDecorator((_data: unknown, context: ExecutionContext) => peticionDe(context).persona);
