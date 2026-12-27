import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { Requiere, Yo } from '../../acceso/guardias/sesion.guard';
import { NovedadesRepositorio } from '../tipos/novedad';
import { redactar } from '../utilidades/redactar';

@ApiTags('novedades')
@Controller('novedades')
export class NovedadesController {
  constructor(private readonly novedades: NovedadesRepositorio) {}

  @Get()
  @ApiOperation({ summary: 'Últimas 30 novedades que le tocan a la persona' })
  async recientes(@Yo() yo: Persona) {
    const [filas, incompletos] = await Promise.all([this.novedades.recientes(yo), this.novedades.incompletos(yo)]);
    return { novedades: filas.map((fila) => redactar(fila, yo.id, yo.rol)), incompletos };
  }

  @Get('espera')
  @Requiere('REVISION')
  @ApiOperation({ summary: 'Cuántos clientes esperan aprobación y desde cuándo' })
  espera(@Yo() yo: Persona) { return this.novedades.espera(yo); }
}
