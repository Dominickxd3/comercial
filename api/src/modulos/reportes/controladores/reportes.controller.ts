import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { type Columna, libroExcel, TIPO_XLSX } from '../../../comun/excel/libro';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import type { Crudo } from '../../../comun/validaciones/campos';
import { Origen, SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { type FilaReporte, ReportesSql } from '../repositorios/reportes.sql';
import { parseReporte } from '../validaciones/reporte.validacion';

const TITULO = { vendedor: 'Persona', cartera: 'Cartera', supervisor: 'Supervisor' };
const COLUMNAS: Columna<FilaReporte>[] = [
  ['Clientes trabajados', 18, (f) => f.clientes], ['Ubicaciones', 14, (f) => f.ubicaciones], ['Fotografías', 14, (f) => f.fotos], ['Contactos', 12, (f) => f.contactos],
  ['Clasificaciones', 15, (f) => f.clasificaciones], ['Aprobados', 12, (f) => f.aprobados], ['Observados', 12, (f) => f.observados],
];

@ApiTags('reportes')
@SoloRoles('SUPERVISOR', 'ADMIN')
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportes: ReportesSql) {}

  @Get('avance')
  @ApiOperation({ summary: 'Avance por día, semana o mes, por vendedor, cartera o supervisor' })
  async avance(@Yo() yo: Persona, @Query() query: Crudo) {
    const consulta = parseReporte(query);
    return { desde: consulta.desde, hasta: consulta.hasta, inicio: consulta.inicio, ...await this.reportes.avance(yo, consulta) };
  }

  @Get('avance/excel')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('Content-Disposition', 'attachment; filename="avance.xlsx"')
  @ApiOperation({ summary: 'El mismo reporte en Excel. Queda en la auditoría' })
  async excel(@Yo() yo: Persona, @Query() query: Crudo, @Origen() origen: OrigenPeticion) {
    const consulta = parseReporte(query);
    const { filas } = await this.reportes.avance(yo, consulta);
    await this.reportes.anotarExportacion(yo, `Reporte de avance por ${consulta.por}: ${filas.length} filas`, origen);
    return new StreamableFile(await libroExcel('Avance', [[TITULO[consulta.por], 40, (f) => f.nombre], ...COLUMNAS], filas), { type: TIPO_XLSX });
  }
}
