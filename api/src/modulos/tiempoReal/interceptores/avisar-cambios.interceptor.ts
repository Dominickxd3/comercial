import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { finalize, type Observable } from 'rxjs';

import { TiempoRealService } from '../servicios/tiempo-real.service';

/** Tras cualquier orden que escribe (también un ingreso rechazado), se reparte lo que quedó en la auditoría. */
@Injectable()
export class AvisarCambiosInterceptor implements NestInterceptor {
  constructor(private readonly tiempoReal: TiempoRealService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { method } = context.switchToHttp().getRequest<{ method: string }>();
    return method === 'GET' ? next.handle() : next.handle().pipe(finalize(() => this.tiempoReal.avisar()));
  }
}
