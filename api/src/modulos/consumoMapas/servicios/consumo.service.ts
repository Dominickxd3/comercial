import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ConsumoSql } from '../repositorios/consumo.sql';
import type { Servicio } from '../tipos/consumo';
import { diaGoogle, renuevaEn } from '../utilidades/dia-google';
import { avisoDe, type AvisoConsumo } from '../utilidades/aviso';
import { resumir } from '../utilidades/resumir';

const DIAS = 31;

@Injectable()
export class ConsumoService {
  constructor(private readonly consumo: ConsumoSql, private readonly config: ConfigService) {}

  /** Sin el script 014 no se guarda nada: contar nunca debe estorbar a quien usa el mapa. */
  async sumar({ servicio, rechazada }: { servicio: Servicio; rechazada: boolean }): Promise<{ guardado: boolean }> {
    if (!(await this.consumo.listo())) return { guardado: false };
    await this.consumo.sumar(diaGoogle(new Date()), servicio, rechazada);
    return { guardado: true };
  }

  /** Solo lo que hay que avisar hoy, para la campana. */
  async aviso(): Promise<{ aviso: AvisoConsumo | null; dia: string; renueva: string }> {
    const ahora = new Date();
    const dia = diaGoogle(ahora);
    const registros = await this.consumo.listo() ? await this.consumo.desde(`${dia.slice(0, 7)}-01`) : [];
    return { aviso: avisoDe(resumir(registros, dia).servicios, this.config.get<number>('mapas.limiteDiario', 100)), dia, renueva: renuevaEn(ahora).toISOString() };
  }

  async resumen(): Promise<object> {
    if (!(await this.consumo.listo())) return { listo: false };
    const ahora = new Date();
    const registros = await this.consumo.desde(diaGoogle(new Date(ahora.getTime() - (DIAS - 1) * 86_400_000)));
    return { listo: true, renueva: renuevaEn(ahora).toISOString(), limiteDiario: this.config.get<number>('mapas.limiteDiario', 100), ...resumir(registros, diaGoogle(ahora)) };
  }
}
