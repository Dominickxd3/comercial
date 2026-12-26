import { Controller, Get, Header, Param, Query, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { TIPO_XLSX } from '../../../comun/excel/libro';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { parseId } from '../../../comun/validaciones/campos';
import { Origen, SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { AuditoriaService } from '../servicios/auditoria.service';
import { parseActividad } from '../validaciones/registro.validacion';

@ApiTags('auditoria')
@Controller()
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Get('clientes/:id/historial')
  @SoloRoles('SUPERVISOR', 'ADMIN')
  @ApiOperation({ summary: 'Cambios registrados en un cliente' })
  async historial(@Yo() yo: Persona, @Param('id') id: string) { return { cambios: await this.auditoria.historial(yo, parseId(id, 'El cliente')) }; }

  @Get('administracion/actividad')
  @SoloRoles('ADMIN')
  @ApiOperation({ summary: 'Ingresos, accesos y cambios de clientes, 25 por página' })
  actividad(@Query() query: Record<string, unknown>) { return this.auditoria.actividad(parseActividad(query)); }

  @Get('administracion/actividad/cambios/:cambio')
  @SoloRoles('ADMIN')
  @ApiOperation({ summary: 'Detalle de un cambio de un cliente' })
  cambio(@Param('cambio') cambio: string) { return this.auditoria.cambio(parseId(cambio, 'El cambio')); }

  @Get('administracion/actividad/excel')
  @SoloRoles('ADMIN')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('Content-Disposition', 'attachment; filename="auditoria.xlsx"')
  @ApiOperation({ summary: 'La auditoría filtrada en Excel, hasta 10 000 registros' })
  async excel(@Yo() yo: Persona, @Query() query: Record<string, unknown>, @Origen() origen: OrigenPeticion) {
    return new StreamableFile(await this.auditoria.exportar(yo, parseActividad(query), origen), { type: TIPO_XLSX });
  }

  @Get('administracion/actividad/resumen')
  @SoloRoles('ADMIN')
  @ApiOperation({ summary: 'Personas con acceso, sin acceso y eventos registrados' })
  resumen() { return this.auditoria.resumen(); }
}
