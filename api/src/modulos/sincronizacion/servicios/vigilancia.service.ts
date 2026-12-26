import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';

import { TiempoRealService } from '../../tiempoReal/servicios/tiempo-real.service';
import { VigilanciaSql } from '../repositorios/vigilancia.sql';
import { Vigilante } from '../utilidades/vigilante';

const CADA_MS = 10_000;
/** Tras un fallo se espera más, para no insistir a un ERP caído. */
const TRAS_FALLO_MS = 60_000;

/** Mientras haya pantallas abiertas, un cambio en los clientes del ERP llega en segundos y no en 5 minutos. */
@Injectable()
export class VigilanciaService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger('Vigilancia');
  private readonly vigilante: Vigilante;
  private reloj?: NodeJS.Timeout;
  private cerrada = false;
  private fallando = false;

  constructor(private readonly erp: VigilanciaSql, tiempoReal: TiempoRealService) {
    this.vigilante = new Vigilante({ hayPantallas: () => tiempoReal.hayPantallas, huella: () => erp.huella(), copiar: () => erp.copiar(), avisar: () => tiempoReal.refrescar() });
  }

  onApplicationBootstrap(): void {
    if (this.erp.configurada) this.programar(CADA_MS);
    else this.log.log('Sin ERP_SERVIDOR_ENLAZADO: los clientes se actualizan solo con la tarea de cada 5 minutos.');
  }

  onApplicationShutdown(): void {
    this.cerrada = true;
    clearTimeout(this.reloj);
  }

  /** La siguiente vuelta se programa al terminar esta: nunca hay dos a la vez. */
  private programar(ms: number): void {
    if (!this.cerrada) this.reloj = setTimeout(() => { void this.vuelta(); }, ms);
  }

  private async vuelta(): Promise<void> {
    try {
      if (await this.vigilante.revisar()) this.log.log('Hubo cambios en los clientes del ERP: copiados y avisados.');
      this.fallando = false;
      this.programar(CADA_MS);
    } catch (error) {
      if (!this.fallando) this.log.warn(error instanceof Error ? error.message : String(error));
      this.fallando = true;
      this.programar(TRAS_FALLO_MS);
    }
  }
}
