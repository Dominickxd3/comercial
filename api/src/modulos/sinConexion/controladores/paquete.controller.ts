import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { PaqueteSql } from '../repositorios/paquete.sql';

@ApiTags('sin conexión')
@Controller('sin-conexion')
export class PaqueteController {
  constructor(private readonly paquete: PaqueteSql) {}

  @Get()
  @SoloRoles('VENDEDOR', 'SUPERVISOR')
  @ApiOperation({ summary: 'Mi cartera completa, para seguir trabajando sin internet' })
  descargar(@Yo() yo: Persona) { return this.paquete.de(yo); }
}
