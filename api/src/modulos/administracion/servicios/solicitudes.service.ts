import { ConflictException, Injectable } from '@nestjs/common';

import type { Persona } from '../../../comun/tipos/persona';
import { SolicitudesSql } from '../repositorios/solicitudes.sql';
import type { Solicitud } from '../tipos/usuario';
import { solicitudesDe } from '../utilidades/solicitudes';
import { AdministracionService } from './administracion.service';

/** Solicitudes de acceso. Aceptar una es dar acceso como siempre (`POST usuarios`): deja de estar pendiente sola. */
@Injectable()
export class SolicitudesService {
  constructor(private readonly datos: SolicitudesSql, private readonly administracion: AdministracionService) {}

  async pendientes(): Promise<Solicitud[]> {
    const filas = await this.datos.pendientes();
    return filas.length === 0 ? [] : solicitudesDe(filas, (await this.administracion.directorio()).cuentas);
  }

  async negar(yo: Persona, cuenta: string): Promise<void> {
    if (!await this.datos.negar(cuenta, yo.cuenta)) throw new ConflictException('Esa solicitud ya fue atendida.');
  }
}
