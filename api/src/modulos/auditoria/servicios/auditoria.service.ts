import { Injectable } from '@nestjs/common';

import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { AuditoriaRepositorio, type FilaActividad, type FiltroActividad } from '../tipos/registro';
import { diferenciasDe } from '../utilidades/diferencias';
import { excelDeAuditoria } from '../utilidades/excel';

@Injectable()
export class AuditoriaService {
  constructor(private readonly auditoria: AuditoriaRepositorio, private readonly cartera: CarteraService) {}

  async historial(yo: Persona, clienteId: number) {
    await this.cartera.exigir(yo, clienteId);
    return (await this.auditoria.historial(clienteId)).map((fila) => ({
      id: fila.id, fecha: fila.fecha, operacion: fila.operacion, usuario: fila.usuario, motivo: fila.motivo, sobre: fila.sobre, nombre: fila.nombre,
      diferencias: diferenciasDe(fila),
    }));
  }

  async actividad(filtro: FiltroActividad) {
    const { total, filas } = await this.auditoria.actividad(filtro);
    return { total, filas: filas.map(({ anteriores, nuevos, latAntes, lonAntes, ...fila }) => ({ ...fila, diferencias: this.cambios({ ...fila, anteriores, nuevos, latAntes, lonAntes }) })) };
  }
  async exportar(yo: Persona, filtro: FiltroActividad, origen: OrigenPeticion): Promise<Buffer> {
    return excelDeAuditoria((await this.auditoria.exportar(yo, filtro, origen)).map((fila) => ({ ...fila, diferencias: this.cambios(fila) })));
  }
  private cambios(fila: FilaActividad) {
    return diferenciasDe({ operacion: fila.evento, anteriores: fila.anteriores, nuevos: fila.nuevos, latAntes: fila.latAntes, lonAntes: fila.lonAntes,
      latNueva: fila.puntoLatitude, lonNueva: fila.puntoLongitude }, true);
  }
  resumen() { return this.auditoria.resumen(); }
}
