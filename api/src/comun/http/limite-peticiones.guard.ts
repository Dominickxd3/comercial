import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

import { clientIp } from './ip-cliente';

/** Cuenta por la IP real de la persona; detrás de IIS todas llegarían como la del propio servidor. */
@Injectable()
export class LimitePeticionesGuard extends ThrottlerGuard {
  protected override async getTracker(request: Parameters<typeof clientIp>[0]): Promise<string> {
    return clientIp(request) ?? 'sin-ip';
  }
}
