import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';

import { leerSesion } from '../../modulos/acceso/utilidades/cookie-sesion';
import { clientIp } from './ip-cliente';

/**
 * Cuenta por persona cuando hay sesión: una oficina entera sale a internet con la misma IP y se bloquearían entre sí.
 * Sin sesión, por la IP real; detrás de IIS todas llegarían como la del propio servidor.
 */
@Injectable()
export class LimitePeticionesGuard extends ThrottlerGuard {
  @Inject(ConfigService) private readonly config!: ConfigService;

  protected override async getTracker(request: Parameters<typeof clientIp>[0]): Promise<string> {
    return leerSesion(request.headers.cookie, this.config.get<string>('auth.secret', '')) ?? clientIp(request) ?? 'sin-ip';
  }
}
