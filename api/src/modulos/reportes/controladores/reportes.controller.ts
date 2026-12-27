import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { type Columna, libroExcel, TIPO_XLSX } from '../../../comun/excel/libro';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { type Crudo, parseId } from '../../../comun/validaciones/campos';
import { Origen, Requiere, SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { EquipoSql } from '../repositorios/equipo.sql';
import { type FilaReporte, ReportesSql } from '../repositorios/reportes.sql';
import { mejores } from '../utilidades/mejores';
import { parseReporte } from '../validaciones/reporte.validacion';

/** Medianoche de Lima → «2026-12-26». */
const dia = (fecha: Date): string => fecha.toISOString().slice(0, 10);
const ultimoDia = (hasta: Date): string => dia(new Date(hasta.getTime() - 86_400_000));
const COLUMNAS: Columna<FilaReporte>[] = [
  ['Clientes trabajados', 18, (f) => f.clientes], ['Ubicaciones', 14, (f) => f.ubicaciones], ['Fotografías', 14, (f) => f.fotos], ['Contactos', 12, (f) => f.contactos],
  ['Clasificaciones', 15, (f) => f.clasificaciones], ['Aprobados', 12, (f) => f.aprobados], ['Observados', 12, (f) => f.observados],
];

/** Más que esto no se lee en una ventana: para eso está el Excel. */
const TOPE_DETALLE = 300;

@ApiTags('reportes')
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportes: ReportesSql, private readonly equipo: EquipoSql) {}

  @Get('equipo')
  @SoloRoles('SUPERVISOR', 'ADMIN')
  @ApiOperation({ summary: 'Los cinco vendedores con más cartera completada entre dos fechas, y el avance de todo el equipo' })
  async avanceEquipo(@Yo() yo: Persona, @Query() query: Crudo) {
    const { desde, hasta } = parseReporte(query);
    const { equipo, vendedores } = await this.equipo.avance(yo, desde, hasta);
    return { equipo, conAcceso: vendedores.length, vendedores: mejores(vendedores, 5) };
  }

  @Get('reciente')
  @ApiOperation({ summary: 'Los últimos cambios en los clientes que alcanza la persona; el vendedor y distribución, solo los propios' })
  async reciente(@Yo() yo: Persona) { return { movimientos: await this.equipo.reciente(yo, 100) }; }

  @Get('avance')
  @Requiere('REPORTES')
  @ApiOperation({ summary: 'Avance por persona entre dos fechas, de un supervisor o una cartera si se indican' })
  async avance(@Yo() yo: Persona, @Query() query: Crudo) {
    const consulta = parseReporte(query);
    return { desde: dia(consulta.desde), hasta: ultimoDia(consulta.hasta), periodo: consulta.periodo, ...await this.reportes.avance(yo, consulta) };
  }

  @Get('detalle')
  @Requiere('REPORTES')
  @ApiOperation({ summary: 'Qué hizo cada persona en cada cliente entre dos fechas; de una sola persona si se indica' })
  async detalle(@Yo() yo: Persona, @Query() query: Crudo) {
    const persona = query.persona ? parseId(query.persona, 'La persona') : null;
    return { tope: TOPE_DETALLE, trabajos: await this.reportes.detalle(yo, parseReporte(query), persona, TOPE_DETALLE) };
  }

  @Get('avance/excel')
  @Requiere('REPORTES', 'XLS_REPORTES')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('Content-Disposition', 'attachment; filename="avance.xlsx"')
  @ApiOperation({ summary: 'El mismo reporte en Excel. Queda en la auditoría' })
  async excel(@Yo() yo: Persona, @Query() query: Crudo, @Origen() origen: OrigenPeticion) {
    const consulta = parseReporte(query);
    const { filas } = await this.reportes.avance(yo, consulta);
    await this.reportes.anotarExportacion(yo, `Reporte de avance del ${dia(consulta.desde)} al ${ultimoDia(consulta.hasta)}: ${filas.length} filas`, origen);
    return new StreamableFile(await libroExcel('Avance', [['Persona', 40, (f) => f.nombre], ...COLUMNAS], filas), { type: TIPO_XLSX });
  }
}
