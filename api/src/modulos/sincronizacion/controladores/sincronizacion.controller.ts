import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { SoloRoles } from '../../acceso/guardias/sesion.guard';
import { SincronizacionSql } from '../repositorios/sincronizacion.sql';

const TIPOS = ['NUEVO', 'CARTERA', 'RETIRADO', 'REACTIVADO'];

@ApiTags('sincronizacion')
@SoloRoles('ADMIN')
@Controller('administracion/sincronizacion')
export class SincronizacionController {
  constructor(private readonly sincronizacion: SincronizacionSql) {}

  @Get()
  @ApiOperation({ summary: 'Última copia del ERP, cambios de la semana y errores' })
  estado() { return this.sincronizacion.estado(); }

  @Get('cambios')
  @ApiOperation({ summary: 'Últimos 100 clientes nuevos, reasignados, inactivados o reactivados' })
  cambios(@Query('tipo') tipo: unknown) { return this.sincronizacion.cambios(TIPOS.find((valor) => valor === tipo) ?? null); }
}
